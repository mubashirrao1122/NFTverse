import mongoose from 'mongoose';
import { EventEmitter } from 'events';
import { createSyncService, getSyncService } from './sync';
import { createWebSocketService, getWebSocketService } from './websocket';
import { createSearchService, getSearchService } from './search';
import { createBackupService, getBackupService } from './backup';

interface ServiceConfig {
  mongodb: {
    uri: string;
    options?: mongoose.ConnectOptions;
  };
  solana: {
    rpcUrl: string;
    wsUrl: string;
    programId: string;
    commitment?: 'confirmed' | 'finalized';
  };
  websocket: {
    port: number;
  };
  elasticsearch: {
    node: string;
    auth?: {
      username: string;
      password: string;
    };
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db?: number;
  };
  backup: {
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
      fullBackup: string;
      incrementalBackup: string;
      metadataPin: string;
      healthCheck: string;
    };
  };
}

interface ServiceStatus {
  name: string;
  status: 'running' | 'stopped' | 'error' | 'initializing';
  uptime?: number;
  lastError?: string;
  metadata?: any;
}

export class NFTVerseServices extends EventEmitter {
  private config: ServiceConfig;
  private mongoConnection: mongoose.Connection | null = null;
  private services: Map<string, any> = new Map();
  private serviceStatuses: Map<string, ServiceStatus> = new Map();
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private readonly HEALTH_CHECK_INTERVAL = 30000; // 30 seconds

  constructor(config: ServiceConfig) {
    super();
    this.config = config;
    this.initializeServiceStatuses();
  }

  /**
   * Initialize all services
   */
  async initialize(): Promise<void> {
    console.log('🚀 Initializing NFTVerse services...');

    try {
      // 1. Connect to MongoDB
      await this.connectToMongoDB();
      
      // 2. Initialize Sync Service
      await this.initializeSyncService();
      
      // 3. Initialize Search Service
      await this.initializeSearchService();
      
      // 4. Initialize WebSocket Service
      await this.initializeWebSocketService();
      
      // 5. Initialize Backup Service
      await this.initializeBackupService();
      
      // 6. Setup service integrations
      await this.setupServiceIntegrations();
      
      // 7. Start health monitoring
      this.startHealthMonitoring();

      console.log('✅ All NFTVerse services initialized successfully!');
      this.emit('services_ready');
      
    } catch (error) {
      console.error('❌ Failed to initialize services:', error);
      await this.shutdown();
      throw error;
    }
  }

  /**
   * Connect to MongoDB
   */
  private async connectToMongoDB(): Promise<void> {
    this.updateServiceStatus('mongodb', 'initializing');
    
    try {
      console.log('📦 Connecting to MongoDB...');
      
      this.mongoConnection = await mongoose.createConnection(
        this.config.mongodb.uri,
        {
          ...this.config.mongodb.options,
          bufferCommands: false,
          autoIndex: true,
          maxPoolSize: 50,
          minPoolSize: 5,
          maxIdleTimeMS: 30000,
          serverSelectionTimeoutMS: 5000,
          socketTimeoutMS: 45000,
        }
      );

      this.mongoConnection.on('connected', () => {
        this.updateServiceStatus('mongodb', 'running');
        console.log('✅ MongoDB connected');
      });

      this.mongoConnection.on('error', (error) => {
        this.updateServiceStatus('mongodb', 'error', error.message);
        console.error('❌ MongoDB error:', error);
        this.emit('service_error', { service: 'mongodb', error });
      });

      this.mongoConnection.on('disconnected', () => {
        this.updateServiceStatus('mongodb', 'stopped');
        console.warn('⚠️ MongoDB disconnected');
      });

      // Use this connection for models
      console.log('✅ MongoDB connected successfully');
      
    } catch (error) {
      this.updateServiceStatus('mongodb', 'error', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  /**
   * Initialize Sync Service
   */
  private async initializeSyncService(): Promise<void> {
    this.updateServiceStatus('sync', 'initializing');
    
    try {
      console.log('⚡ Initializing Solana Sync Service...');
      
      const syncService = createSyncService(
        this.config.solana.rpcUrl,
        [this.config.solana.wsUrl]
      );

      await syncService.start();
      this.services.set('sync', syncService);
      this.updateServiceStatus('sync', 'running');
      
      console.log('✅ Sync Service initialized');
    } catch (error) {
      this.updateServiceStatus('sync', 'error', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  /**
   * Initialize Search Service
   */
  private async initializeSearchService(): Promise<void> {
    this.updateServiceStatus('search', 'initializing');
    
    try {
      console.log('🔍 Initializing Search Service...');
      
      const searchService = createSearchService(
        this.config.elasticsearch,
        this.config.redis
      );

      await searchService.initialize();
      this.services.set('search', searchService);
      this.updateServiceStatus('search', 'running');
      
      console.log('✅ Search Service initialized');
    } catch (error) {
      this.updateServiceStatus('search', 'error', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  /**
   * Initialize WebSocket Service
   */
  private async initializeWebSocketService(): Promise<void> {
    this.updateServiceStatus('websocket', 'initializing');
    
    try {
      console.log('🌐 Initializing WebSocket Service...');
      
      const wsService = createWebSocketService(this.config.websocket.port);
      this.services.set('websocket', wsService);
      this.updateServiceStatus('websocket', 'running');
      
      console.log('✅ WebSocket Service initialized');
    } catch (error) {
      this.updateServiceStatus('websocket', 'error', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  /**
   * Initialize Backup Service
   */
  private async initializeBackupService(): Promise<void> {
    this.updateServiceStatus('backup', 'initializing');
    
    try {
      console.log('💾 Initializing Backup Service...');
      
      const backupService = createBackupService(this.config.backup);
      await backupService.initialize();
      backupService.startScheduledJobs();
      
      this.services.set('backup', backupService);
      this.updateServiceStatus('backup', 'running');
      
      console.log('✅ Backup Service initialized');
    } catch (error) {
      this.updateServiceStatus('backup', 'error', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  /**
   * Setup service integrations
   */
  private async setupServiceIntegrations(): Promise<void> {
    console.log('🔗 Setting up service integrations...');

    const syncService = getSyncService();
    const wsService = getWebSocketService();
    const searchService = getSearchService();
    const backupService = getBackupService();

    if (syncService && wsService) {
      // Connect sync service to WebSocket for real-time updates
      wsService.setupSyncIntegration();
      console.log('✅ Sync ↔ WebSocket integration setup');
    }

    if (syncService && searchService) {
      // Listen to sync events and update search indices
      syncService.on('nft_minted', async (nft) => {
        try {
          await searchService.indexDocument('nft', nft._id, {
            mint_address: nft.mint_address,
            name: nft.name,
            description: nft.description,
            image: nft.image,
            collection: nft.collection,
            owner: nft.owner,
            creator: nft.creator,
            attributes: nft.attributes || [],
            created_at: nft.created_at,
            is_verified: nft.is_verified || false
          });
        } catch (error) {
          console.error('Failed to index new NFT:', error);
        }
      });

      syncService.on('listing_created', async (listing) => {
        try {
          // Update NFT index with listing information
          await searchService.indexDocument('nft', listing.nft_id, {
            is_listed: true,
            price: listing.price
          });
        } catch (error) {
          console.error('Failed to update NFT listing in search:', error);
        }
      });

      console.log('✅ Sync ↔ Search integration setup');
    }

    if (syncService && backupService) {
      // Trigger incremental backup on significant data changes
      let changeCount = 0;
      const BACKUP_THRESHOLD = 1000; // Trigger backup after 1000 changes

      const triggerIncrementalBackup = async () => {
        changeCount++;
        if (changeCount >= BACKUP_THRESHOLD) {
          try {
            await backupService.triggerBackup('incremental');
            changeCount = 0;
          } catch (error) {
            console.error('Auto incremental backup failed:', error);
          }
        }
      };

      syncService.on('nft_minted', triggerIncrementalBackup);
      syncService.on('nft_listed', triggerIncrementalBackup);
      syncService.on('nft_sold', triggerIncrementalBackup);

      console.log('✅ Sync ↔ Backup integration setup');
    }

    console.log('✅ All service integrations setup complete');
  }

  /**
   * Start health monitoring
   */
  private startHealthMonitoring(): void {
    this.healthCheckInterval = setInterval(async () => {
      await this.performHealthCheck();
    }, this.HEALTH_CHECK_INTERVAL);

    console.log('💓 Health monitoring started');
  }

  /**
   * Perform health check on all services
   */
  private async performHealthCheck(): Promise<void> {
    try {
      // Check MongoDB
      if (this.mongoConnection) {
        const isConnected = this.mongoConnection.readyState === 1;
        this.updateServiceStatus('mongodb', isConnected ? 'running' : 'error');
      }

      // Check other services
      const serviceEntries = Array.from(this.services.entries());
      for (const [serviceName, service] of serviceEntries) {
        try {
          if (service.getStats) {
            const stats = await service.getStats();
            this.updateServiceStatus(serviceName, 'running', undefined, stats);
          } else {
            this.updateServiceStatus(serviceName, 'running');
          }
        } catch (error) {
          this.updateServiceStatus(serviceName, 'error', error instanceof Error ? error.message : String(error));
        }
      }

    } catch (error) {
      console.error('Health check error:', error);
    }
  }

  /**
   * Update service status
   */
  private updateServiceStatus(
    serviceName: string, 
    status: ServiceStatus['status'], 
    error?: string, 
    metadata?: any
  ): void {
    const existingStatus = this.serviceStatuses.get(serviceName);
    const now = Date.now();
    
    this.serviceStatuses.set(serviceName, {
      name: serviceName,
      status,
      uptime: existingStatus?.status === 'running' && status === 'running' 
        ? (existingStatus.uptime || 0) + this.HEALTH_CHECK_INTERVAL 
        : status === 'running' ? 0 : undefined,
      lastError: error,
      metadata
    });

    if (status === 'error') {
      this.emit('service_error', { service: serviceName, error });
    }
  }

  /**
   * Initialize service statuses
   */
  private initializeServiceStatuses(): void {
    const services = ['mongodb', 'sync', 'search', 'websocket', 'backup'];
    
    for (const service of services) {
      this.serviceStatuses.set(service, {
        name: service,
        status: 'stopped'
      });
    }
  }

  /**
   * Get all service statuses
   */
  public getServiceStatuses(): ServiceStatus[] {
    return Array.from(this.serviceStatuses.values());
  }

  /**
   * Get specific service status
   */
  public getServiceStatus(serviceName: string): ServiceStatus | undefined {
    return this.serviceStatuses.get(serviceName);
  }

  /**
   * Get overall system health
   */
  public getSystemHealth(): {
    overall: 'healthy' | 'degraded' | 'critical';
    services: ServiceStatus[];
    summary: {
      total: number;
      running: number;
      error: number;
      stopped: number;
    };
  } {
    const statuses = this.getServiceStatuses();
    const running = statuses.filter(s => s.status === 'running').length;
    const error = statuses.filter(s => s.status === 'error').length;
    const stopped = statuses.filter(s => s.status === 'stopped').length;
    
    let overall: 'healthy' | 'degraded' | 'critical';
    
    if (error === 0 && stopped === 0) {
      overall = 'healthy';
    } else if (error > 0 && running > error) {
      overall = 'degraded';
    } else {
      overall = 'critical';
    }

    return {
      overall,
      services: statuses,
      summary: {
        total: statuses.length,
        running,
        error,
        stopped
      }
    };
  }

  /**
   * Restart a specific service
   */
  public async restartService(serviceName: string): Promise<void> {
    console.log(`🔄 Restarting service: ${serviceName}`);
    
    const service = this.services.get(serviceName);
    if (!service) {
      throw new Error(`Service not found: ${serviceName}`);
    }

    try {
      // Shutdown service if it has a shutdown method
      if (service.shutdown) {
        await service.shutdown();
      }

      // Reinitialize based on service type
      switch (serviceName) {
        case 'sync':
          await this.initializeSyncService();
          break;
        case 'search':
          await this.initializeSearchService();
          break;
        case 'websocket':
          await this.initializeWebSocketService();
          break;
        case 'backup':
          await this.initializeBackupService();
          break;
        default:
          throw new Error(`Unknown service: ${serviceName}`);
      }

      console.log(`✅ Service restarted: ${serviceName}`);
    } catch (error) {
      console.error(`❌ Failed to restart service ${serviceName}:`, error);
      throw error;
    }
  }

  /**
   * Get service instance
   */
  public getService(serviceName: string): any {
    return this.services.get(serviceName);
  }

  /**
   * Graceful shutdown of all services
   */
  public async shutdown(): Promise<void> {
    console.log('🛑 Shutting down NFTVerse services...');

    // Stop health monitoring
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }

    // Shutdown services in reverse order
    const shutdownOrder = ['backup', 'websocket', 'search', 'sync'];
    
    for (const serviceName of shutdownOrder) {
      const service = this.services.get(serviceName);
      if (service && service.shutdown) {
        try {
          console.log(`Shutting down ${serviceName}...`);
          await service.shutdown();
          this.updateServiceStatus(serviceName, 'stopped');
          console.log(`✅ ${serviceName} shutdown complete`);
        } catch (error) {
          console.error(`❌ Error shutting down ${serviceName}:`, error);
        }
      }
    }

    // Close MongoDB connection
    if (this.mongoConnection) {
      try {
        await this.mongoConnection.close();
        this.updateServiceStatus('mongodb', 'stopped');
        console.log('✅ MongoDB connection closed');
      } catch (error) {
        console.error('❌ Error closing MongoDB connection:', error);
      }
    }

    console.log('✅ All services shutdown complete');
    this.emit('shutdown_complete');
  }
}

// Export singleton instance
let nftverseServices: NFTVerseServices | null = null;

export const createNFTVerseServices = (config: ServiceConfig): NFTVerseServices => {
  if (!nftverseServices) {
    nftverseServices = new NFTVerseServices(config);
  }
  return nftverseServices;
};

export const getNFTVerseServices = (): NFTVerseServices | null => {
  return nftverseServices;
};

// Default configuration template
export const defaultConfig: Partial<ServiceConfig> = {
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/nftverse',
    options: {
      retryWrites: true,
      retryReads: true,
    }
  },
  solana: {
    rpcUrl: process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    wsUrl: process.env.SOLANA_WS_URL || 'wss://api.mainnet-beta.solana.com',
    programId: process.env.SOLANA_PROGRAM_ID || 'nftverseProgram',
    commitment: 'confirmed'
  },
  websocket: {
    port: parseInt(process.env.WS_PORT || '8081')
  },
  elasticsearch: {
    node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    auth: process.env.ELASTICSEARCH_USERNAME ? {
      username: process.env.ELASTICSEARCH_USERNAME,
      password: process.env.ELASTICSEARCH_PASSWORD || ''
    } : undefined
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0')
  }
};
