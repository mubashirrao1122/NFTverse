import { beforeAll, afterAll, beforeEach } from '@jest/globals';
import { MongoClient } from 'mongodb';
import { createClient } from 'redis';

// Test setup for each test file
beforeAll(async () => {
  // Additional setup if needed
});

afterAll(async () => {
  // Additional cleanup if needed
});

beforeEach(async () => {
  // Clean up collections before each test
  const client = new MongoClient(process.env.MONGODB_URI!);
  await client.connect();
  const db = client.db();
  
  const collections = await db.listCollections().toArray();
  for (const collection of collections) {
    await db.collection(collection.name).deleteMany({});
  }
  
  await client.close();

  // Clean Redis cache
  const redis = createClient({ url: process.env.REDIS_URL });
  await redis.connect();
  await redis.flushDb();
  await redis.disconnect();
});

// Global test utilities
export const createTestUser = () => ({
  public_key: 'test_public_key_123',
  username: 'testuser',
  twitter_handle: '@testuser',
  created_at: new Date(),
  updated_at: new Date()
});

export const createTestNFT = () => ({
  mint_address: 'test_mint_address_123',
  name: 'Test NFT',
  symbol: 'TEST',
  description: 'Test NFT Description',
  image: 'https://example.com/test.png',
  collection: 'test_collection',
  owner: 'test_owner_123',
  price: 1.5,
  listed: false,
  verified: true,
  metadata_uri: 'https://arweave.net/test',
  attributes: [
    { trait_type: 'Background', value: 'Blue' },
    { trait_type: 'Eyes', value: 'Green' }
  ],
  rarity_rank: 100,
  rarity_score: 85.5,
  created_at: new Date(),
  updated_at: new Date()
});

export const createTestCollection = () => ({
  symbol: 'TEST',
  name: 'Test Collection',
  description: 'Test Collection Description',
  image: 'https://example.com/collection.png',
  creator: 'test_creator_123',
  total_supply: 1000,
  floor_price: 0.5,
  volume_24h: 100.0,
  verified: true,
  created_at: new Date(),
  updated_at: new Date()
});

export const createTestListing = () => ({
  mint_address: 'test_mint_address_123',
  seller: 'test_seller_123',
  price: 2.0,
  currency: 'SOL',
  marketplace: 'nftverse',
  active: true,
  created_at: new Date(),
  expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
});

export const createTestTransaction = () => ({
  signature: 'test_signature_123',
  type: 'mint' as const,
  mint_address: 'test_mint_address_123',
  from_address: 'test_from_123',
  to_address: 'test_to_123',
  amount: 1.0,
  currency: 'SOL',
  status: 'confirmed' as const,
  block_time: Date.now(),
  created_at: new Date()
});
