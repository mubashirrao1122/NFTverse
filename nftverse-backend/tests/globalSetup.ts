import { MongoClient } from 'mongodb';
import { createClient } from 'redis';

// Global test setup
export default async () => {
  process.env.NODE_ENV = 'test';
  process.env.PORT = '0';
  process.env.MONGODB_URI = 'mongodb://localhost:27017/nftverse_test';
  process.env.REDIS_URL = 'redis://localhost:6379/1';
  process.env.JWT_SECRET = 'test-jwt-secret';
  process.env.SOLANA_RPC_URL = 'https://api.devnet.solana.com';
  process.env.LOG_LEVEL = 'silent';

  // Setup test database
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db();
  
  // Create test collections
  await db.createCollection('nfts');
  await db.createCollection('collections');
  await db.createCollection('users');
  await db.createCollection('listings');
  await db.createCollection('transactions');
  
  // Create indexes
  await db.collection('nfts').createIndex({ mint_address: 1 }, { unique: true });
  await db.collection('users').createIndex({ public_key: 1 }, { unique: true });
  await db.collection('listings').createIndex({ mint_address: 1 });
  await db.collection('transactions').createIndex({ signature: 1 }, { unique: true });
  
  await client.close();

  // Setup test Redis
  const redis = createClient({ url: process.env.REDIS_URL });
  await redis.connect();
  await redis.flushDb();
  await redis.disconnect();

  console.log('Global test setup completed');
};
