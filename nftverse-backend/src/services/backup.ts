import { S3Client, PutObjectCommand, CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import Bundlr from '@bundlr-network/client';
import Arweave from 'arweave';
import * as cron from 'node-cron';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
import { EventEmitter } from 'events';
import mongoose from 'mongoose';
import { NFT, Listing, Transaction, User, Collection } from '../models/db';

interface BackupConfig {
  mongodb: {
    uri: string;
    databases: string[];
    collections: string[];
  };
  s3: {
    bucketName: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    retentionDays: number;
  };
  arweave: {
    bundlrNode: string;
    privateKey: string;
    currency: 'solana' | 'ethereum' | 'matic';
    pinMetadata: boolean;
  };
  replicas: {
    enabled: boolean;
    readReplicas: Array<{
      uri: string;
      priority: number;
      region: string;
    }>;
  };
  schedule: {
    fullBackup: string; // cron expression
    incrementalBackup: string;
    metadataPin: string;
    healthCheck: string;
  };
}

interface BackupJob {
  id: string;
  type: 'full' | 'incremental' | 'metadata' | 'replica_sync';
  status: 'pending' | 'running' | 'completed' | 'failed';
  startTime: Date;
  endTime?: Date;
  size?: number;
  location?: string;
  error?: string;
  metadata?: any;
}

interface BackupStats {
  totalBackups: number;
  lastFullBackup: Date | null;
  lastIncrementalBackup: Date | null;
  storageUsed: number;
  successRate: number;
  avgBackupTime: number;
  replicaStatus: Array<{
    uri: string;
    status: 'healthy' | 'degraded' | 'failed';
    lag: number;
    lastSync: Date;
  }>;
}

export class BackupService extends EventEmitter {
  private s3Client: S3Client;
  private bundlr: Bundlr | null = null;
  private arweave: Arweave;
  private config: BackupConfig;
  private jobs: Map<string, BackupJob> = new Map();
  private cronJobs: Map<string, cron.ScheduledTask> = new Map();
  private readonly TEMP_DIR = '/tmp/nftverse-backups';
  private readonly MAX_RETRY_ATTEMPTS = 3;
  private readonly BACKUP_TIMEOUT = 3600000; // 1 hour

  constructor(config: BackupConfig) {
    super();
    this.config = config;
    
    // Initialize S3 client
    this.s3Client = new S3Client({
      region: config.s3.region,
      credentials: {
        accessKeyId: config.s3.accessKeyId,
        secretAccessKey: config.s3.secretAccessKey,
      },
    });

    // Initialize Arweave
    this.arweave = Arweave.init({
      host: 'arweave.net',
      port: 443,
      protocol: 'https'
    });

    this.ensureTempDirectory();
    this.setupCronJobs();
  }

  /**
   * Initialize the backup service
   */
  async initialize(): Promise<void> {
    console.log('Initializing backup service...');

    try {
      // Verify S3 bucket exists or create it
      await this.ensureS3Bucket();

      // Initialize Bundlr if Arweave is enabled
      if (this.config.arweave.pinMetadata) {
        await this.initializeBundlr();
      }

      // Test replica connections
      if (this.config.replicas.enabled) {
        await this.testReplicaConnections();
      }

      console.log('Backup service initialized successfully');
      this.emit('initialized');
    } catch (error) {
      console.error('Failed to initialize backup service:', error);
      throw error;
    }
  }

  /**
   * Ensure S3 bucket exists
   */
  private async ensureS3Bucket(): Promise<void> {
    try {
      await this.s3Client.send(new HeadBucketCommand({ Bucket: this.config.s3.bucketName }));
      console.log(`S3 bucket ${this.config.s3.bucketName} exists`);
    } catch (error: any) {
      if (error.name === 'NotFound') {
        console.log(`Creating S3 bucket: ${this.config.s3.bucketName}`);
        await this.s3Client.send(new CreateBucketCommand({ 
          Bucket: this.config.s3.bucketName,
          CreateBucketConfiguration: {
            LocationConstraint: this.config.s3.region
          }
        }));
        console.log(`S3 bucket created: ${this.config.s3.bucketName}`);
      } else {
        throw error;
      }
    }
  }

  /**
   * Initialize Bundlr for Arweave storage
   */
  private async initializeBundlr(): Promise<void> {
    try {
      this.bundlr = new Bundlr(
        this.config.arweave.bundlrNode,
        this.config.arweave.currency,
        this.config.arweave.privateKey
      );

      await this.bundlr.ready();
      const balance = await this.bundlr.getLoadedBalance();
      
      console.log(`Bundlr initialized. Balance: ${balance} ${this.config.arweave.currency}`);
    } catch (error) {
      console.error('Failed to initialize Bundlr:', error);
      throw error;
    }
  }

  /**
   * Test replica connections
   */
  private async testReplicaConnections(): Promise<void> {
    console.log('Testing replica connections...');
    
    for (const replica of this.config.replicas.readReplicas) {
      try {
        const connection = await mongoose.createConnection(replica.uri);
        await connection.db.admin().ping();
        await connection.close();
        console.log(`Replica ${replica.region} is healthy`);
      } catch (error) {
        console.error(`Replica ${replica.region} connection failed:`, error);
      }
    }
  }

  /**
   * Setup cron jobs
   */
  private setupCronJobs(): void {
    // Full backup
    if (this.config.schedule.fullBackup) {
      const fullBackupJob = cron.schedule(this.config.schedule.fullBackup, async () => {
        await this.performFullBackup();
      }, { scheduled: false });
      
      this.cronJobs.set('fullBackup', fullBackupJob);
    }

    // Incremental backup
    if (this.config.schedule.incrementalBackup) {
      const incrementalJob = cron.schedule(this.config.schedule.incrementalBackup, async () => {
        await this.performIncrementalBackup();
      }, { scheduled: false });
      
      this.cronJobs.set('incrementalBackup', incrementalJob);
    }

    // Metadata pinning
    if (this.config.schedule.metadataPin && this.config.arweave.pinMetadata) {
      const metadataJob = cron.schedule(this.config.schedule.metadataPin, async () => {
        await this.pinMetadataToArweave();
      }, { scheduled: false });
      
      this.cronJobs.set('metadataPin', metadataJob);
    }

    // Health check
    if (this.config.schedule.healthCheck) {
      const healthJob = cron.schedule(this.config.schedule.healthCheck, async () => {
        await this.performHealthCheck();
      }, { scheduled: false });
      
      this.cronJobs.set('healthCheck', healthJob);
    }

    console.log('Backup cron jobs configured');
  }

  /**
   * Start all scheduled jobs
   */
  public startScheduledJobs(): void {
    for (const [name, job] of this.cronJobs) {
      job.start();
      console.log(`Started scheduled job: ${name}`);
    }
  }

  /**
   * Stop all scheduled jobs
   */
  public stopScheduledJobs(): void {
    for (const [name, job] of this.cronJobs) {
      job.stop();
      console.log(`Stopped scheduled job: ${name}`);
    }
  }

  /**
   * Perform full database backup
   */
  async performFullBackup(): Promise<string> {
    const jobId = this.generateJobId('full');
    const job: BackupJob = {
      id: jobId,
      type: 'full',
      status: 'running',
      startTime: new Date()
    };

    this.jobs.set(jobId, job);
    console.log(`Starting full backup: ${jobId}`);

    try {
      const backupFileName = `full-backup-${Date.now()}.tar.gz`;
      const backupPath = path.join(this.TEMP_DIR, backupFileName);

      // Create MongoDB dump
      const dumpDir = path.join(this.TEMP_DIR, `dump-${Date.now()}`);
      await this.createMongoDBDump(dumpDir);

      // Compress backup
      await this.compressDirectory(dumpDir, backupPath);

      // Upload to S3
      const s3Key = `backups/full/${backupFileName}`;
      await this.uploadToS3(backupPath, s3Key);

      // Update job status
      const stats = fs.statSync(backupPath);
      job.status = 'completed';
      job.endTime = new Date();
      job.size = stats.size;
      job.location = `s3://${this.config.s3.bucketName}/${s3Key}`;

      // Cleanup temp files
      await this.cleanupTempFiles([backupPath, dumpDir]);

      console.log(`Full backup completed: ${jobId} (${this.formatBytes(stats.size)})`);
      this.emit('backup_completed', job);

      return jobId;
    } catch (error) {
      job.status = 'failed';
      job.endTime = new Date();
      job.error = error instanceof Error ? error.message : String(error);

      console.error(`Full backup failed: ${jobId}`, error);
      this.emit('backup_failed', job);

      throw error;
    } finally {
      this.jobs.set(jobId, job);
    }
  }

  /**
   * Perform incremental backup
   */
  async performIncrementalBackup(): Promise<string> {
    const jobId = this.generateJobId('incremental');
    const job: BackupJob = {
      id: jobId,
      type: 'incremental',
      status: 'running',
      startTime: new Date()
    };

    this.jobs.set(jobId, job);
    console.log(`Starting incremental backup: ${jobId}`);

    try {
      const lastBackupTime = await this.getLastBackupTime();
      const backupFileName = `incremental-backup-${Date.now()}.tar.gz`;
      const backupPath = path.join(this.TEMP_DIR, backupFileName);

      // Export changed documents
      const changedData = await this.exportChangedDocuments(lastBackupTime);
      const dataPath = path.join(this.TEMP_DIR, `incremental-${Date.now()}.json`);
      
      fs.writeFileSync(dataPath, JSON.stringify(changedData, null, 2));

      // Compress backup
      await this.compressFile(dataPath, backupPath);

      // Upload to S3
      const s3Key = `backups/incremental/${backupFileName}`;
      await this.uploadToS3(backupPath, s3Key);

      // Update job status
      const stats = fs.statSync(backupPath);
      job.status = 'completed';
      job.endTime = new Date();
      job.size = stats.size;
      job.location = `s3://${this.config.s3.bucketName}/${s3Key}`;
      job.metadata = { documentsCount: changedData.totalDocuments };

      // Cleanup temp files
      await this.cleanupTempFiles([backupPath, dataPath]);

      console.log(`Incremental backup completed: ${jobId} (${changedData.totalDocuments} docs, ${this.formatBytes(stats.size)})`);
      this.emit('backup_completed', job);

      return jobId;
    } catch (error) {
      job.status = 'failed';
      job.endTime = new Date();
      job.error = error instanceof Error ? error.message : String(error);

      console.error(`Incremental backup failed: ${jobId}`, error);
      this.emit('backup_failed', job);

      throw error;
    } finally {
      this.jobs.set(jobId, job);
    }
  }

  /**
   * Pin NFT metadata to Arweave
   */
  async pinMetadataToArweave(): Promise<string> {
    if (!this.bundlr) {
      throw new Error('Bundlr not initialized');
    }

    const jobId = this.generateJobId('metadata');
    const job: BackupJob = {
      id: jobId,
      type: 'metadata',
      status: 'running',
      startTime: new Date()
    };

    this.jobs.set(jobId, job);
    console.log(`Starting metadata pinning: ${jobId}`);

    try {
      // Get NFTs without Arweave backup
      const nfts = await NFT.find({ 
        arweave_id: { $exists: false },
        metadata: { $exists: true }
      }).limit(100); // Process in batches

      let pinnedCount = 0;
      const pinnedIds: string[] = [];

      for (const nft of nfts) {
        try {
          const metadataStr = JSON.stringify(nft.metadata);
          const tags = [
            { name: 'Content-Type', value: 'application/json' },
            { name: 'App-Name', value: 'NFTVerse' },
            { name: 'NFT-Mint', value: nft.mint_address },
            { name: 'Collection', value: nft.collection || 'unknown' }
          ];

          const tx = this.bundlr.createTransaction(metadataStr, { tags });
          await tx.sign();
          await tx.upload();

          // Update NFT with Arweave ID
          await NFT.findByIdAndUpdate(nft._id, {
            arweave_id: tx.id,
            arweave_url: `https://arweave.net/${tx.id}`
          });

          pinnedIds.push(tx.id);
          pinnedCount++;

          console.log(`Pinned metadata for NFT ${nft.mint_address}: ${tx.id}`);
        } catch (error) {
          console.error(`Failed to pin metadata for NFT ${nft.mint_address}:`, error);
        }
      }

      // Update job status
      job.status = 'completed';
      job.endTime = new Date();
      job.metadata = { 
        pinnedCount,
        pinnedIds,
        totalProcessed: nfts.length
      };

      console.log(`Metadata pinning completed: ${jobId} (${pinnedCount}/${nfts.length} successful)`);
      this.emit('metadata_pinned', job);

      return jobId;
    } catch (error) {
      job.status = 'failed';
      job.endTime = new Date();
      job.error = error instanceof Error ? error.message : String(error);

      console.error(`Metadata pinning failed: ${jobId}`, error);
      this.emit('metadata_pin_failed', job);

      throw error;
    } finally {
      this.jobs.set(jobId, job);
    }
  }

  /**
   * Perform health check on replicas
   */
  async performHealthCheck(): Promise<void> {
    console.log('Performing health check...');

    if (!this.config.replicas.enabled) {
      return;
    }

    const replicaStats = [];

    for (const replica of this.config.replicas.readReplicas) {
      try {
        const connection = await mongoose.createConnection(replica.uri);
        const startTime = Date.now();
        
        await connection.db.admin().ping();
        const responseTime = Date.now() - startTime;

        // Check replication lag
        const replStatus = await connection.db.admin().command({ replSetGetStatus: 1 });
        const lag = this.calculateReplicationLag(replStatus);

        await connection.close();

        replicaStats.push({
          uri: replica.uri,
          region: replica.region,
          status: lag > 10000 ? 'degraded' : 'healthy', // 10 second threshold
          lag,
          responseTime,
          lastSync: new Date()
        });

        console.log(`Replica ${replica.region}: healthy (lag: ${lag}ms)`);
      } catch (error) {
        replicaStats.push({
          uri: replica.uri,
          region: replica.region,
          status: 'failed',
          lag: -1,
          responseTime: -1,
          lastSync: new Date(),
          error: error instanceof Error ? error.message : String(error)
        });

        console.error(`Replica ${replica.region}: failed`, error);
      }
    }

    this.emit('health_check_completed', { replicaStats });
  }

  /**
   * Create MongoDB dump
   */
  private async createMongoDBDump(outputDir: string): Promise<void> {
    const uri = this.config.mongodb.uri;
    const dbName = this.extractDbNameFromUri(uri);

    fs.mkdirSync(outputDir, { recursive: true });

    try {
      const command = `mongodump --uri="${uri}" --db="${dbName}" --out="${outputDir}"`;
      execSync(command, { stdio: 'inherit' });
    } catch (error) {
      throw new Error(`MongoDB dump failed: ${error}`);
    }
  }

  /**
   * Export changed documents since last backup
   */
  private async exportChangedDocuments(since: Date): Promise<any> {
    const query = { updated_at: { $gte: since } };
    
    const [nfts, listings, transactions, users, collections] = await Promise.all([
      NFT.find(query).lean(),
      Listing.find(query).lean(),
      Transaction.find(query).lean(),
      User.find(query).lean(),
      Collection.find(query).lean()
    ]);

    return {
      timestamp: new Date(),
      since,
      totalDocuments: nfts.length + listings.length + transactions.length + users.length + collections.length,
      data: {
        nfts,
        listings,
        transactions,
        users,
        collections
      }
    };
  }

  /**
   * Upload file to S3
   */
  private async uploadToS3(filePath: string, key: string): Promise<void> {
    const fileStream = fs.createReadStream(filePath);
    const upload = new Upload({
      client: this.s3Client,
      params: {
        Bucket: this.config.s3.bucketName,
        Key: key,
        Body: fileStream,
        ServerSideEncryption: 'AES256'
      },
    });

    upload.on('httpUploadProgress', (progress) => {
      if (progress.total) {
        const percent = Math.round((progress.loaded / progress.total) * 100);
        console.log(`Upload progress: ${percent}%`);
      }
    });

    await upload.done();
    console.log(`File uploaded to S3: ${key}`);
  }

  /**
   * Compress directory to tar.gz
   */
  private async compressDirectory(sourceDir: string, outputPath: string): Promise<void> {
    try {
      const command = `tar -czf "${outputPath}" -C "${path.dirname(sourceDir)}" "${path.basename(sourceDir)}"`;
      execSync(command);
    } catch (error) {
      throw new Error(`Compression failed: ${error}`);
    }
  }

  /**
   * Compress single file to tar.gz
   */
  private async compressFile(filePath: string, outputPath: string): Promise<void> {
    try {
      const command = `tar -czf "${outputPath}" -C "${path.dirname(filePath)}" "${path.basename(filePath)}"`;
      execSync(command);
    } catch (error) {
      throw new Error(`File compression failed: ${error}`);
    }
  }

  /**
   * Cleanup temporary files
   */
  private async cleanupTempFiles(paths: string[]): Promise<void> {
    for (const filePath of paths) {
      try {
        if (fs.existsSync(filePath)) {
          if (fs.statSync(filePath).isDirectory()) {
            fs.rmSync(filePath, { recursive: true, force: true });
          } else {
            fs.unlinkSync(filePath);
          }
        }
      } catch (error) {
        console.error(`Failed to cleanup ${filePath}:`, error);
      }
    }
  }

  /**
   * Get last backup time
   */
  private async getLastBackupTime(): Promise<Date> {
    const jobs = Array.from(this.jobs.values())
      .filter(job => job.type === 'incremental' && job.status === 'completed')
      .sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

    return jobs.length > 0 ? jobs[0].startTime : new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
  }

  /**
   * Calculate replication lag from replSetGetStatus
   */
  private calculateReplicationLag(replStatus: any): number {
    if (!replStatus.members) return -1;

    const primary = replStatus.members.find((member: any) => member.stateStr === 'PRIMARY');
    const secondary = replStatus.members.find((member: any) => member.stateStr === 'SECONDARY');

    if (!primary || !secondary) return -1;

    return Math.abs(new Date(primary.optimeDate).getTime() - new Date(secondary.optimeDate).getTime());
  }

  /**
   * Extract database name from URI
   */
  private extractDbNameFromUri(uri: string): string {
    const match = uri.match(/\/([^/?]+)(\?|$)/);
    return match ? match[1] : 'nftverse';
  }

  /**
   * Generate unique job ID
   */
  private generateJobId(type: string): string {
    return `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Format bytes to human readable
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Ensure temp directory exists
   */
  private ensureTempDirectory(): void {
    if (!fs.existsSync(this.TEMP_DIR)) {
      fs.mkdirSync(this.TEMP_DIR, { recursive: true });
    }
  }

  /**
   * Get backup statistics
   */
  public getStats(): BackupStats {
    const jobs = Array.from(this.jobs.values());
    const completedJobs = jobs.filter(job => job.status === 'completed');
    const failedJobs = jobs.filter(job => job.status === 'failed');

    const lastFullBackup = jobs
      .filter(job => job.type === 'full' && job.status === 'completed')
      .sort((a, b) => b.startTime.getTime() - a.startTime.getTime())[0]?.startTime || null;

    const lastIncrementalBackup = jobs
      .filter(job => job.type === 'incremental' && job.status === 'completed')
      .sort((a, b) => b.startTime.getTime() - a.startTime.getTime())[0]?.startTime || null;

    const totalSize = completedJobs.reduce((sum, job) => sum + (job.size || 0), 0);
    const avgBackupTime = completedJobs.length > 0 
      ? completedJobs.reduce((sum, job) => {
          return sum + (job.endTime!.getTime() - job.startTime.getTime());
        }, 0) / completedJobs.length
      : 0;

    return {
      totalBackups: jobs.length,
      lastFullBackup,
      lastIncrementalBackup,
      storageUsed: totalSize,
      successRate: jobs.length > 0 ? (completedJobs.length / jobs.length) * 100 : 0,
      avgBackupTime,
      replicaStatus: [] // Would be populated from health checks
    };
  }

  /**
   * Get job status
   */
  public getJob(jobId: string): BackupJob | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * Get all jobs
   */
  public getAllJobs(): BackupJob[] {
    return Array.from(this.jobs.values());
  }

  /**
   * Cleanup old backups based on retention policy
   */
  public async cleanupOldBackups(): Promise<void> {
    console.log('Cleaning up old backups...');

    try {
      // This would involve listing S3 objects and deleting old ones
      // Implementation depends on specific retention policy
      const retentionDate = new Date(Date.now() - this.config.s3.retentionDays * 24 * 60 * 60 * 1000);
      
      // Remove old job records
      for (const [jobId, job] of this.jobs) {
        if (job.startTime < retentionDate && job.status !== 'running') {
          this.jobs.delete(jobId);
        }
      }

      console.log('Backup cleanup completed');
    } catch (error) {
      console.error('Backup cleanup failed:', error);
    }
  }

  /**
   * Manual backup trigger
   */
  public async triggerBackup(type: 'full' | 'incremental' | 'metadata'): Promise<string> {
    switch (type) {
      case 'full':
        return await this.performFullBackup();
      case 'incremental':
        return await this.performIncrementalBackup();
      case 'metadata':
        return await this.pinMetadataToArweave();
      default:
        throw new Error(`Unknown backup type: ${type}`);
    }
  }

  /**
   * Graceful shutdown
   */
  public async shutdown(): Promise<void> {
    console.log('Shutting down backup service...');

    // Stop all cron jobs
    this.stopScheduledJobs();

    // Wait for running jobs to complete (with timeout)
    const runningJobs = Array.from(this.jobs.values()).filter(job => job.status === 'running');
    
    if (runningJobs.length > 0) {
      console.log(`Waiting for ${runningJobs.length} running jobs to complete...`);
      
      const timeout = setTimeout(() => {
        console.warn('Backup shutdown timeout reached, forcing shutdown');
      }, 30000); // 30 seconds

      // Poll for completion
      while (Array.from(this.jobs.values()).some(job => job.status === 'running')) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      clearTimeout(timeout);
    }

    // Cleanup temp directory
    try {
      if (fs.existsSync(this.TEMP_DIR)) {
        fs.rmSync(this.TEMP_DIR, { recursive: true, force: true });
      }
    } catch (error) {
      console.error('Failed to cleanup temp directory:', error);
    }

    console.log('Backup service shutdown complete');
    this.emit('shutdown');
  }
}

// Export singleton instance
let backupService: BackupService | null = null;

export const createBackupService = (config: BackupConfig): BackupService => {
  if (!backupService) {
    backupService = new BackupService(config);
  }
  return backupService;
};

export const getBackupService = (): BackupService | null => {
  return backupService;
};
