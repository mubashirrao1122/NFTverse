import { createNFTVerseServices, defaultConfig } from './services';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Example configuration for NFTVerse services
 * Copy this file and customize for your environment
 */
const config = {
  ...defaultConfig,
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
    commitment: 'confirmed' as const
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
  },
  backup: {
    mongodb: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/nftverse',
      databases: ['nftverse'],
      collections: ['nfts', 'listings', 'transactions', 'users', 'collections']
    },
    s3: {
      bucketName: process.env.S3_BACKUP_BUCKET || 'nftverse-backups',
      region: process.env.AWS_REGION || 'us-east-1',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30')
    },
    arweave: {
      bundlrNode: process.env.BUNDLR_NODE || 'https://node1.bundlr.network',
      privateKey: process.env.ARWEAVE_PRIVATE_KEY || '',
      currency: (process.env.BUNDLR_CURRENCY as 'solana' | 'ethereum' | 'matic') || 'solana',
      pinMetadata: process.env.ENABLE_ARWEAVE_PINNING === 'true'
    },
    replicas: {
      enabled: process.env.ENABLE_REPLICAS === 'true',
      readReplicas: [
        {
          uri: process.env.REPLICA_1_URI || '',
          priority: 1,
          region: process.env.REPLICA_1_REGION || 'us-west-2'
        },
        {
          uri: process.env.REPLICA_2_URI || '',
          priority: 2,
          region: process.env.REPLICA_2_REGION || 'eu-west-1'
        }
      ].filter(replica => replica.uri !== '') // Only include configured replicas
    },
    schedule: {
      fullBackup: process.env.FULL_BACKUP_SCHEDULE || '0 2 * * 0', // Weekly at 2 AM Sunday
      incrementalBackup: process.env.INCREMENTAL_BACKUP_SCHEDULE || '0 */6 * * *', // Every 6 hours
      metadataPin: process.env.METADATA_PIN_SCHEDULE || '0 4 * * *', // Daily at 4 AM
      healthCheck: process.env.HEALTH_CHECK_SCHEDULE || '*/5 * * * *' // Every 5 minutes
    }
  }
};

/**
 * Main function to start all NFTVerse services
 */
async function main() {
  console.log('🚀 Starting NFTVerse Backend Services...');
  console.log('📋 Configuration loaded from environment variables');

  try {
    // Create and initialize services
    const services = createNFTVerseServices(config);
    
    // Setup graceful shutdown
    const shutdown = async () => {
      console.log('\n🛑 Graceful shutdown initiated...');
      await services.shutdown();
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
    process.on('SIGHUP', shutdown);

    // Setup error handling
    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      shutdown();
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      shutdown();
    });

    // Initialize all services
    await services.initialize();

    // Log system status
    const health = services.getSystemHealth();
    console.log(`\n📊 System Status: ${health.overall.toUpperCase()}`);
    console.log(`📈 Services: ${health.summary.running}/${health.summary.total} running`);
    
    health.services.forEach(service => {
      const statusIcon = service.status === 'running' ? '✅' : 
                        service.status === 'error' ? '❌' : 
                        service.status === 'initializing' ? '⏳' : '⏹️';
      console.log(`   ${statusIcon} ${service.name}: ${service.status}`);
    });

    // Setup periodic status logging
    setInterval(() => {
      const currentHealth = services.getSystemHealth();
      if (currentHealth.overall !== 'healthy') {
        console.warn(`⚠️ System status changed to: ${currentHealth.overall}`);
        currentHealth.services
          .filter(s => s.status === 'error')
          .forEach(s => console.error(`❌ ${s.name}: ${s.lastError}`));
      }
    }, 60000); // Check every minute

    console.log('\n🎉 NFTVerse Backend is ready!');
    console.log('🌐 WebSocket server running on port:', config.websocket.port);
    console.log('🔍 Search service ready for queries');
    console.log('⚡ Solana sync service monitoring blockchain');
    console.log('💾 Backup service scheduled and ready');
    console.log('\n📘 Use the API endpoints to interact with the system');
    console.log('📘 Monitor logs for real-time activity updates');

  } catch (error) {
    console.error('❌ Failed to start NFTVerse services:', error);
    process.exit(1);
  }
}

// Start the application
if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Startup error:', error);
    process.exit(1);
  });
}

export { config };
export default main;
