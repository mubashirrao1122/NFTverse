# NFTVerse Database and Data Flow

This document covers Section 4 of the NFTVerse implementation: Database and Data Flow systems.

## 🏗️ Architecture Overview

The database and data flow system consists of five integrated services:

1. **MongoDB Database** - Primary data storage with comprehensive schemas
2. **Solana Sync Service** - Real-time blockchain data synchronization  
3. **WebSocket Service** - Live client updates via MongoDB change streams
4. **Search & Caching** - Elasticsearch indexing with Redis caching
5. **Backup & Resilience** - Automated backups to S3/Arweave with replica monitoring

## 📊 Database Schema Design

### Core Collections

#### NFTs Collection
```typescript
{
  mint_address: string;           // Unique Solana mint address
  name: string;                   // NFT name
  symbol: string;                 // Token symbol
  description?: string;           // NFT description
  image: string;                  // Image URL
  external_url?: string;          // External metadata URL
  animation_url?: string;         // Animation/video URL
  attributes: Attribute[];        // Trait attributes
  collection?: string;            // Collection identifier
  owner: string;                  // Current owner address
  creator: string;                // Original creator address
  royalty_percentage?: number;    // Creator royalty %
  is_verified: boolean;           // Platform verification
  is_mutable: boolean;           // Metadata mutability
  rarity_rank?: number;          // Rarity ranking
  rarity_score?: number;         // Rarity score
  price?: number;                // Current listing price
  last_sale_price?: number;      // Last sale amount
  created_at: Date;              // Creation timestamp
  updated_at: Date;              // Last update
}
```

#### Listings Collection
```typescript
{
  nft_id: ObjectId;              // Reference to NFT
  mint_address: string;          // NFT mint address
  seller: string;                // Seller wallet address
  price: number;                 // Listing price in SOL
  auction_type: 'fixed' | 'auction' | 'offer';
  start_time: Date;              // Auction start
  end_time?: Date;               // Auction end
  min_bid?: number;              // Minimum bid
  current_bid?: number;          // Current highest bid
  bidders: Bid[];                // Bid history
  status: 'active' | 'sold' | 'cancelled' | 'expired';
  transaction_signature?: string; // Listing transaction
  created_at: Date;
  updated_at: Date;
}
```

#### Users Collection
```typescript
{
  wallet_address: string;        // Primary Solana wallet
  username?: string;             // Unique username
  display_name?: string;         // Display name
  bio?: string;                  // User biography
  avatar?: string;               // Profile picture URL
  banner?: string;               // Profile banner URL
  email?: string;                // Email address
  is_verified: boolean;          // Platform verification
  is_creator: boolean;           // Creator status
  social_links: SocialLink[];    // Social media links
  followers: string[];           // Follower addresses
  following: string[];           // Following addresses
  created_at: Date;
  updated_at: Date;
}
```

#### Collections Collection
```typescript
{
  symbol: string;                // Unique collection symbol
  name: string;                  // Collection name
  description?: string;          // Collection description
  image: string;                 // Collection image
  external_url?: string;         // Collection website
  creator: string;               // Creator wallet address
  royalty_percentage?: number;   // Collection royalty
  is_verified: boolean;          // Platform verification
  floor_price?: number;          // Current floor price
  total_supply: number;          // Total NFTs in collection
  owners_count?: number;         // Unique owners count
  volume_24h?: number;           // 24h trading volume
  volume_7d?: number;            // 7d trading volume
  volume_30d?: number;           // 30d trading volume
  volume_all?: number;           // All-time volume
  created_at: Date;
  updated_at: Date;
}
```

#### Transactions Collection
```typescript
{
  signature: string;             // Solana transaction signature
  type: 'mint' | 'list' | 'buy' | 'transfer' | 'bid' | 'cancel';
  mint_address: string;          // NFT mint address
  from?: string;                 // Sender address
  to?: string;                   // Receiver address
  seller?: string;               // Seller address (for sales)
  buyer?: string;                // Buyer address (for sales)
  price?: number;                // Transaction amount
  fees?: Fee[];                  // Transaction fees
  marketplace_fee?: number;      // Platform fee
  royalty_fee?: number;          // Creator royalty
  block_time: Date;              // Blockchain timestamp
  slot: number;                  // Solana slot number
  status: 'pending' | 'confirmed' | 'failed';
  error?: string;                // Error message if failed
  created_at: Date;
}
```

### Database Indexes

#### Performance Indexes
```typescript
// NFT indexes
nfts.createIndex({ mint_address: 1 }, { unique: true });
nfts.createIndex({ owner: 1 });
nfts.createIndex({ collection: 1 });
nfts.createIndex({ created_at: -1 });
nfts.createIndex({ price: 1 });
nfts.createIndex({ rarity_rank: 1 });

// Listing indexes
listings.createIndex({ mint_address: 1 });
listings.createIndex({ seller: 1 });
listings.createIndex({ status: 1 });
listings.createIndex({ end_time: 1 });

// User indexes
users.createIndex({ wallet_address: 1 }, { unique: true });
users.createIndex({ username: 1 }, { unique: true, sparse: true });

// Transaction indexes
transactions.createIndex({ signature: 1 }, { unique: true });
transactions.createIndex({ mint_address: 1 });
transactions.createIndex({ block_time: -1 });
```

#### Text Search Indexes
```typescript
// Full-text search
nfts.createIndex({
  name: 'text',
  description: 'text',
  'attributes.value': 'text'
});

collections.createIndex({
  name: 'text',
  description: 'text'
});

users.createIndex({
  username: 'text',
  display_name: 'text',
  bio: 'text'
});
```

## ⚡ Solana Data Synchronization

### SolanaSyncService Features

#### Real-time Account Monitoring
```typescript
// Monitor program account changes
connection.onProgramAccountChange(
  programId,
  (accountInfo, context) => {
    this.processAccountChange(accountInfo, context);
  },
  'confirmed'
);

// Monitor specific NFT accounts
connection.onAccountChange(
  mintAddress,
  (accountInfo, context) => {
    this.processNFTUpdate(accountInfo, context);
  }
);
```

#### Event Processing Queue
```typescript
// Batch processing for efficiency
private async processBatch(events: SolanaEvent[]): Promise<void> {
  const operations = events.map(event => this.createDatabaseOperation(event));
  await mongoose.connection.db.collection('events').bulkWrite(operations);
}

// Event types processed
type EventType = 
  | 'nft_minted'
  | 'nft_listed' 
  | 'nft_sold'
  | 'nft_bid'
  | 'nft_transferred'
  | 'listing_cancelled';
```

#### Metadata Integration
```typescript
// Metaplex metadata parsing
private async extractMetadata(mintAddress: string): Promise<NFTMetadata> {
  const metadataAccount = await Metadata.fromAccountAddress(
    this.connection,
    metadataPDA
  );
  
  return {
    name: metadataAccount.data.name,
    symbol: metadataAccount.data.symbol,
    uri: metadataAccount.data.uri,
    creators: metadataAccount.data.creators,
    royalty: metadataAccount.data.sellerFeeBasisPoints
  };
}
```

## 🌐 Real-time WebSocket Service

### Client Connection Management
```typescript
// Subscription-based updates
interface SubscriptionFilter {
  type: 'nft' | 'listing' | 'transaction' | 'user' | 'collection';
  filters?: {
    mintAddress?: string;
    collection?: string;
    owner?: string;
    priceRange?: { min: number; max: number };
  };
}

// Example client subscription
websocket.send(JSON.stringify({
  type: 'subscribe',
  subscription: {
    type: 'nft',
    filters: {
      collection: 'degods',
      priceRange: { min: 10, max: 100 }
    }
  }
}));
```

### MongoDB Change Streams
```typescript
// Listen to database changes
const nftChangeStream = NFT.watch([], { fullDocument: 'updateLookup' });

nftChangeStream.on('change', (change) => {
  if (change.operationType === 'insert') {
    this.broadcastNFTMinted(change.fullDocument);
  } else if (change.operationType === 'update') {
    this.broadcastNFTUpdated(change.fullDocument);
  }
});
```

### Real-time Event Broadcasting
```typescript
// Event types broadcasted
interface WebSocketEvent {
  type: 'nft_minted' | 'nft_listed' | 'nft_sold' | 'price_updated';
  data: any;
  timestamp: Date;
}

// Filtered broadcasting to subscribed clients
private broadcastToSubscribers(event: WebSocketEvent, filter: SubscriptionFilter) {
  const matchingClients = this.getClientsWithSubscription(filter);
  matchingClients.forEach(client => {
    client.socket.send(JSON.stringify(event));
  });
}
```

## 🔍 Search and Caching System

### Elasticsearch Integration

#### Index Mappings
```typescript
// NFT search index
const nftMapping = {
  properties: {
    mint_address: { type: 'keyword' },
    name: { 
      type: 'text', 
      analyzer: 'standard',
      fields: { 
        keyword: { type: 'keyword' },
        suggest: { type: 'completion' }
      }
    },
    attributes: {
      type: 'nested',
      properties: {
        trait_type: { type: 'keyword' },
        value: { type: 'keyword' }
      }
    },
    price: { type: 'float' },
    rarity_rank: { type: 'integer' },
    created_at: { type: 'date' }
  }
};
```

#### Advanced Search Queries
```typescript
// Multi-field search with filters
const searchQuery = {
  query: {
    bool: {
      must: [
        {
          multi_match: {
            query: searchTerm,
            fields: ['name^3', 'description^2', 'collection'],
            fuzziness: 'AUTO'
          }
        }
      ],
      filter: [
        { terms: { collection: ['degods', 'y00ts'] } },
        { range: { price: { gte: 10, lte: 100 } } },
        {
          nested: {
            path: 'attributes',
            query: {
              bool: {
                must: [
                  { term: { 'attributes.trait_type': 'Background' } },
                  { term: { 'attributes.value': 'Red' } }
                ]
              }
            }
          }
        }
      ]
    }
  },
  aggs: {
    collections: { terms: { field: 'collection' } },
    price_ranges: {
      range: {
        field: 'price',
        ranges: [
          { to: 1 }, { from: 1, to: 10 }, 
          { from: 10, to: 100 }, { from: 100 }
        ]
      }
    }
  }
};
```

### Redis Caching Strategy

#### Cache Layers
```typescript
// Multi-level caching
interface CacheConfig {
  searchTTL: 180;        // 3 minutes for search results
  metadataTTL: 3600;     // 1 hour for NFT metadata
  listingTTL: 60;        // 1 minute for listing data
  userSessionTTL: 1800;  // 30 minutes for user sessions
}

// Cache key patterns
const cacheKeys = {
  nftMetadata: (mint: string) => `nft:${mint}`,
  searchResults: (query: string) => `search:${hashQuery(query)}`,
  collectionStats: (symbol: string) => `collection:${symbol}:stats`,
  userProfile: (address: string) => `user:${address}`
};
```

#### Cache Invalidation
```typescript
// Smart cache invalidation on data changes
async onNFTUpdated(nft: NFT) {
  await this.redis.del(`nft:${nft.mint_address}`);
  await this.redis.del(`collection:${nft.collection}:stats`);
  
  // Invalidate related search results
  const searchPatterns = [
    `search:*${nft.collection}*`,
    `search:*${nft.name}*`
  ];
  
  for (const pattern of searchPatterns) {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

## 💾 Backup and Resilience System

### Automated Backup Strategy

#### Full Database Backups
```typescript
// Weekly full backup to S3
async performFullBackup(): Promise<void> {
  // 1. Create MongoDB dump
  const dumpCommand = `mongodump --uri="${mongoUri}" --out="${tempDir}"`;
  execSync(dumpCommand);
  
  // 2. Compress backup
  const tarCommand = `tar -czf "${backupFile}" -C "${tempDir}" .`;
  execSync(tarCommand);
  
  // 3. Upload to S3 with encryption
  await this.s3Client.send(new PutObjectCommand({
    Bucket: this.bucketName,
    Key: `backups/full/${backupFile}`,
    Body: fs.createReadStream(backupPath),
    ServerSideEncryption: 'AES256'
  }));
  
  // 4. Update backup catalog
  await this.updateBackupCatalog({
    type: 'full',
    size: stats.size,
    location: s3Key,
    timestamp: new Date()
  });
}
```

#### Incremental Backups
```typescript
// Hourly incremental backups
async performIncrementalBackup(): Promise<void> {
  const lastBackupTime = await this.getLastBackupTime();
  
  // Export only changed documents
  const changedData = await this.exportChangedDocuments(lastBackupTime);
  
  // Upload changes to S3
  await this.uploadIncrementalData(changedData);
}

private async exportChangedDocuments(since: Date) {
  const query = { updated_at: { $gte: since } };
  
  return {
    nfts: await NFT.find(query).lean(),
    listings: await Listing.find(query).lean(),
    transactions: await Transaction.find(query).lean(),
    users: await User.find(query).lean(),
    collections: await Collection.find(query).lean()
  };
}
```

### Arweave Metadata Pinning
```typescript
// Permanent metadata storage on Arweave
async pinMetadataToArweave(): Promise<void> {
  const nftsWithoutArweave = await NFT.find({ 
    arweave_id: { $exists: false },
    metadata: { $exists: true }
  }).limit(100);

  for (const nft of nftsWithoutArweave) {
    const tx = this.bundlr.createTransaction(
      JSON.stringify(nft.metadata),
      {
        tags: [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'App-Name', value: 'NFTVerse' },
          { name: 'NFT-Mint', value: nft.mint_address }
        ]
      }
    );
    
    await tx.sign();
    await tx.upload();
    
    // Update NFT with Arweave reference
    await NFT.findByIdAndUpdate(nft._id, {
      arweave_id: tx.id,
      arweave_url: `https://arweave.net/${tx.id}`
    });
  }
}
```

### Database Replica Monitoring
```typescript
// Monitor read replica health
async monitorReplicas(): Promise<ReplicaStatus[]> {
  const replicaStatus = [];
  
  for (const replica of this.readReplicas) {
    try {
      const connection = await mongoose.createConnection(replica.uri);
      
      // Check replication lag
      const replSetStatus = await connection.db.admin().command({ 
        replSetGetStatus: 1 
      });
      
      const lag = this.calculateReplicationLag(replSetStatus);
      
      replicaStatus.push({
        region: replica.region,
        status: lag > 10000 ? 'degraded' : 'healthy',
        lag,
        lastCheck: new Date()
      });
      
      await connection.close();
    } catch (error) {
      replicaStatus.push({
        region: replica.region,
        status: 'failed',
        error: error.message,
        lastCheck: new Date()
      });
    }
  }
  
  return replicaStatus;
}
```

## 🚀 Service Orchestration

### Unified Service Management
```typescript
// Central service coordinator
class NFTVerseServices {
  async initialize() {
    // 1. Connect MongoDB
    await this.connectToMongoDB();
    
    // 2. Start Solana sync
    await this.initializeSyncService();
    
    // 3. Start search service
    await this.initializeSearchService();
    
    // 4. Start WebSocket service
    await this.initializeWebSocketService();
    
    // 5. Start backup service
    await this.initializeBackupService();
    
    // 6. Setup integrations
    await this.setupServiceIntegrations();
  }
}
```

### Service Health Monitoring
```typescript
// Continuous health monitoring
async performHealthCheck(): Promise<SystemHealth> {
  const services = ['mongodb', 'sync', 'search', 'websocket', 'backup'];
  const statuses = await Promise.all(
    services.map(service => this.checkServiceHealth(service))
  );
  
  return {
    overall: this.calculateOverallHealth(statuses),
    services: statuses,
    timestamp: new Date()
  };
}
```

## 📋 Environment Configuration

### Required Environment Variables
```bash
# Database
MONGODB_URI=mongodb://localhost:27017/nftverse

# Solana
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_WS_URL=wss://api.mainnet-beta.solana.com
SOLANA_PROGRAM_ID=your_program_id

# Search & Cache
ELASTICSEARCH_URL=http://localhost:9200
REDIS_HOST=localhost
REDIS_PORT=6379

# Backups
S3_BACKUP_BUCKET=nftverse-backups
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
ARWEAVE_PRIVATE_KEY=your_arweave_key

# Scheduling
FULL_BACKUP_SCHEDULE=0 2 * * 0      # Weekly
INCREMENTAL_BACKUP_SCHEDULE=0 */6 * * *  # Every 6 hours
METADATA_PIN_SCHEDULE=0 4 * * *      # Daily
```

## 🎯 Performance Optimizations

### Database Optimizations
- **Compound Indexes**: Optimized for common query patterns
- **Text Search**: Full-text search indexes for names/descriptions
- **TTL Indexes**: Automatic cleanup of expired listings
- **Read Replicas**: Distributed read operations across regions

### Caching Strategy
- **Multi-layer Cache**: Redis for hot data, Elasticsearch for search
- **Smart Invalidation**: Targeted cache clearing on data changes
- **Compression**: WebSocket message compression for bandwidth efficiency
- **Connection Pooling**: MongoDB connection pooling for scalability

### Real-time Efficiency
- **Change Streams**: MongoDB native change detection
- **Subscription Filtering**: Client-side filtering reduces bandwidth
- **Batch Processing**: Bulk operations for sync service efficiency
- **Event Queuing**: Asynchronous processing with queue management

## 🔧 Usage Examples

### Starting the Services
```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit configuration
nano .env

# Start all services
npm run start
```

### Client WebSocket Connection
```typescript
const ws = new WebSocket('ws://localhost:8081');

// Subscribe to NFT updates for a collection
ws.send(JSON.stringify({
  type: 'subscribe',
  subscription: {
    type: 'nft',
    filters: {
      collection: 'degods',
      priceRange: { min: 10, max: 100 }
    }
  }
}));

// Listen for real-time updates
ws.on('message', (data) => {
  const event = JSON.parse(data);
  console.log('Real-time update:', event);
});
```

### Search API Usage
```typescript
const searchService = getSearchService();

// Search NFTs with filters
const results = await searchService.searchNFTs({
  query: 'rare ape',
  filters: {
    collection: ['boredapeyachtclub'],
    priceRange: { min: 50, max: 200 },
    attributes: [
      { trait_type: 'Background', value: 'Blue' }
    ]
  },
  sort: { field: 'rarity_rank', order: 'asc' },
  pagination: { page: 1, limit: 20 }
});

console.log(`Found ${results.total} NFTs`);
console.log('Facets:', results.facets);
```

### Manual Backup Trigger
```typescript
const backupService = getBackupService();

// Trigger immediate backup
const jobId = await backupService.triggerBackup('full');
console.log(`Backup started: ${jobId}`);

// Check backup status
const job = backupService.getJob(jobId);
console.log(`Status: ${job.status}`);
```

This comprehensive database and data flow system provides the foundation for a scalable, real-time NFT marketplace with robust data management, search capabilities, and disaster recovery mechanisms.
