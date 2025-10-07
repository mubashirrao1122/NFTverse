import { MongoClient } from 'mongodb';
import { createClient } from 'redis';

// Global test teardown
export default async () => {
  // Clean up test database
  const client = new MongoClient(process.env.MONGODB_URI!);
  await client.connect();
  await client.db().dropDatabase();
  await client.close();

  // Clean up test Redis
  const redis = createClient({ url: process.env.REDIS_URL });
  await redis.connect();
  await redis.flushDb();
  await redis.disconnect();

  console.log('Global test teardown completed');
};
