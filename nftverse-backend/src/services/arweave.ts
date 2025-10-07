import { WebBundlr } from '@bundlr-network/client';
import { createClient } from 'redis';
import { MongoClient } from 'mongodb';
import { structuredConfig } from '../config';
import { logger } from '../utils/logger';

export interface NFTMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
  external_url?: string;
  attributes: Array<{
    trait_type: string;
    value: string | number;
    display_type?: string;
  }>;
  properties?: {
    files: Array<{
      uri: string;
      type: string;
    }>;
    category: string;
    creators: Array<{
      address: string;
      share: number;
    }>;
  };
}

export interface RarityData {
  rank: number;
  score: number;
  total_supply: number;
  attributes: Array<{
    trait_type: string;
    value: string | number;
    rarity_percentage: number;
    count: number;
  }>;
}

export class ArweaveService {
  private bundlr: WebBundlr | null = null;
  private redis: any;
  private mongoClient: MongoClient;

  constructor() {
    this.redis = createClient({ url: structuredConfig.redis.url });
    this.mongoClient = new MongoClient(structuredConfig.mongodb.uri);
    this.initialize();
  }

  private async initialize() {
    try {
      // Initialize Bundlr client
      this.bundlr = new WebBundlr('https://node1.bundlr.network', 'solana', '');
      
      // Connect to Redis
      await this.redis.connect();
      
      // Connect to MongoDB
      await this.mongoClient.connect();
      
      logger.info('Arweave service initialized');
    } catch (error) {
      logger.error('Failed to initialize Arweave service:', error);
    }
  }

  public async uploadMetadata(metadata: NFTMetadata): Promise<string> {
    if (!this.bundlr) {
      throw new Error('Bundlr client not initialized');
    }

    try {
      const metadataString = JSON.stringify(metadata, null, 2);
      const metadataBuffer = Buffer.from(metadataString);

      // Upload to Arweave via Bundlr
      const transaction = this.bundlr.createTransaction(metadataBuffer, {
        tags: [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'App-Name', value: 'NFTVerse' },
          { name: 'App-Version', value: '1.0.0' },
          { name: 'Type', value: 'metadata' },
          { name: 'Name', value: metadata.name },
          { name: 'Symbol', value: metadata.symbol }
        ]
      });

      await transaction.sign();
      const response = await transaction.upload();

      const arweaveUrl = `https://arweave.net/${transaction.id}`;
      
      // Cache metadata in Redis with 1-hour TTL
      await this.cacheMetadata(transaction.id, metadata);
      
      logger.info(`Metadata uploaded to Arweave: ${arweaveUrl}`);
      return arweaveUrl;

    } catch (error) {
      logger.error('Error uploading metadata to Arweave:', error);
      throw error;
    }
  }

  public async uploadFile(fileBuffer: Buffer, fileName: string, contentType: string): Promise<string> {
    if (!this.bundlr) {
      throw new Error('Bundlr client not initialized');
    }

    try {
      const transaction = this.bundlr.createTransaction(fileBuffer, {
        tags: [
          { name: 'Content-Type', value: contentType },
          { name: 'App-Name', value: 'NFTVerse' },
          { name: 'App-Version', value: '1.0.0' },
          { name: 'Type', value: 'file' },
          { name: 'File-Name', value: fileName }
        ]
      });

      await transaction.sign();
      await transaction.upload();

      const arweaveUrl = `https://arweave.net/${transaction.id}`;
      
      logger.info(`File uploaded to Arweave: ${arweaveUrl}`);
      return arweaveUrl;

    } catch (error) {
      logger.error('Error uploading file to Arweave:', error);
      throw error;
    }
  }

  public async getMetadata(mintAddress: string): Promise<NFTMetadata | null> {
    try {
      // Try to get from Redis cache first
      const cached = await this.getCachedMetadata(mintAddress);
      if (cached) {
        return cached;
      }

      // Get from MongoDB
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      const nft = await db.collection('nfts').findOne({ mint_address: mintAddress });

      if (!nft || !nft.metadata_uri) {
        return null;
      }

      // Fetch from Arweave
      const response = await fetch(nft.metadata_uri);
      if (!response.ok) {
        throw new Error(`Failed to fetch metadata: ${response.statusText}`);
      }

      const metadata = await response.json();
      
      // Cache in Redis
      await this.cacheMetadata(mintAddress, metadata);
      
      return metadata;

    } catch (error) {
      logger.error('Error getting metadata:', error);
      return null;
    }
  }

  private async cacheMetadata(key: string, metadata: NFTMetadata): Promise<void> {
    try {
      const cacheKey = `nft:${key}`;
      await this.redis.setEx(
        cacheKey, 
        structuredConfig.redis.ttl, 
        JSON.stringify(metadata)
      );
    } catch (error) {
      logger.error('Error caching metadata:', error);
    }
  }

  private async getCachedMetadata(key: string): Promise<NFTMetadata | null> {
    try {
      const cacheKey = `nft:${key}`;
      const cached = await this.redis.get(cacheKey);
      
      if (cached) {
        return JSON.parse(cached);
      }
      
      return null;
    } catch (error) {
      logger.error('Error getting cached metadata:', error);
      return null;
    }
  }

  public async calculateRarity(collectionSymbol: string): Promise<void> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      // Get all NFTs in the collection
      const nfts = await db.collection('nfts')
        .find({ collection: collectionSymbol })
        .toArray();

      if (nfts.length === 0) {
        logger.warn(`No NFTs found for collection: ${collectionSymbol}`);
        return;
      }

      // Calculate attribute frequencies
      const attributeFrequencies: Record<string, Record<string, number>> = {};
      const totalSupply = nfts.length;

      // Count attribute occurrences
      for (const nft of nfts) {
        if (nft.attributes && Array.isArray(nft.attributes)) {
          for (const attr of nft.attributes) {
            const traitType = attr.trait_type;
            const value = String(attr.value);

            if (!attributeFrequencies[traitType]) {
              attributeFrequencies[traitType] = {};
            }

            if (!attributeFrequencies[traitType][value]) {
              attributeFrequencies[traitType][value] = 0;
            }

            attributeFrequencies[traitType][value]++;
          }
        }
      }

      // Calculate rarity scores for each NFT
      const rarityScores: Array<{ mint_address: string; score: number; attributes: any[] }> = [];

      for (const nft of nfts) {
        let rarityScore = 0;
        const rarityAttributes: any[] = [];

        if (nft.attributes && Array.isArray(nft.attributes)) {
          for (const attr of nft.attributes) {
            const traitType = attr.trait_type;
            const value = String(attr.value);
            const count = attributeFrequencies[traitType]?.[value] || 0;
            const rarity = count / totalSupply;
            const score = 1 / rarity;

            rarityScore += score;

            rarityAttributes.push({
              trait_type: traitType,
              value: attr.value,
              rarity_percentage: (rarity * 100).toFixed(2),
              count
            });
          }
        }

        rarityScores.push({
          mint_address: nft.mint_address,
          score: rarityScore,
          attributes: rarityAttributes
        });
      }

      // Sort by rarity score (highest = rarest)
      rarityScores.sort((a, b) => b.score - a.score);

      // Update NFTs with rarity data
      const bulkOps = rarityScores.map((item, index) => ({
        updateOne: {
          filter: { mint_address: item.mint_address },
          update: {
            $set: {
              rarity_rank: index + 1,
              rarity_score: Math.round(item.score * 100) / 100,
              rarity_attributes: item.attributes,
              updated_at: new Date()
            }
          }
        }
      }));

      await db.collection('nfts').bulkWrite(bulkOps);

      // Cache collection rarity data
      const rarityData = {
        collection: collectionSymbol,
        total_supply: totalSupply,
        attribute_frequencies: attributeFrequencies,
        calculated_at: new Date()
      };

      await this.redis.setEx(
        `rarity:${collectionSymbol}`,
        structuredConfig.redis.ttl * 12, // Cache for 12x longer (1 hour default = 12 hours)
        JSON.stringify(rarityData)
      );

      logger.info(`Rarity calculated for ${totalSupply} NFTs in collection: ${collectionSymbol}`);

    } catch (error) {
      logger.error('Error calculating rarity:', error);
      throw error;
    }
  }

  public async getNFTRarity(mintAddress: string): Promise<RarityData | null> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      const nft = await db.collection('nfts').findOne({ mint_address: mintAddress });

      if (!nft) {
        return null;
      }

      // Get collection total supply
      const totalSupply = await db.collection('nfts')
        .countDocuments({ collection: nft.collection });

      return {
        rank: nft.rarity_rank || 0,
        score: nft.rarity_score || 0,
        total_supply: totalSupply,
        attributes: nft.rarity_attributes || []
      };

    } catch (error) {
      logger.error('Error getting NFT rarity:', error);
      return null;
    }
  }

  public async getCollectionRarity(collectionSymbol: string): Promise<any> {
    try {
      // Try cache first
      const cached = await this.redis.get(`rarity:${collectionSymbol}`);
      if (cached) {
        return JSON.parse(cached);
      }

      // Recalculate if not cached
      await this.calculateRarity(collectionSymbol);
      
      const recached = await this.redis.get(`rarity:${collectionSymbol}`);
      return recached ? JSON.parse(recached) : null;

    } catch (error) {
      logger.error('Error getting collection rarity:', error);
      return null;
    }
  }

  public async getTopRareNFTs(collectionSymbol: string, limit: number = 50): Promise<any[]> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      return await db.collection('nfts')
        .find({ collection: collectionSymbol })
        .sort({ rarity_rank: 1 })
        .limit(limit)
        .toArray();

    } catch (error) {
      logger.error('Error getting top rare NFTs:', error);
      return [];
    }
  }

  public async cleanup() {
    try {
      await this.redis.disconnect();
      await this.mongoClient.close();
      logger.info('Arweave service cleanup completed');
    } catch (error) {
      logger.error('Error during cleanup:', error);
    }
  }
}

export default ArweaveService;
