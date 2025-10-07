import { MongoClient } from 'mongodb';
import { createClient } from 'redis';
import { structuredConfig } from '../config';
import { logger } from '../utils/logger';
import { ArweaveService, RarityData } from './arweave';

export interface RarityCalculationResult {
  collection: string;
  total_supply: number;
  processed_count: number;
  calculation_time: number;
  top_traits: Array<{
    trait_type: string;
    rarest_value: string;
    rarity_percentage: number;
  }>;
}

export interface TraitRarity {
  trait_type: string;
  value: string | number;
  count: number;
  rarity_percentage: number;
  score: number;
}

export class RarityService {
  private mongoClient: MongoClient;
  private redis: any;
  private arweaveService: ArweaveService;

  constructor() {
    this.mongoClient = new MongoClient(structuredConfig.mongodb.uri);
    this.redis = createClient({ url: structuredConfig.redis.url });
    this.arweaveService = new ArweaveService();
    this.initialize();
  }

  private async initialize() {
    await this.mongoClient.connect();
    await this.redis.connect();
    logger.info('Rarity service initialized');
  }

  public async calculateCollectionRarity(collectionSymbol: string): Promise<RarityCalculationResult> {
    const startTime = Date.now();
    
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      // Get all NFTs in collection
      const nfts = await db.collection('nfts')
        .find({ collection: collectionSymbol })
        .toArray();

      if (nfts.length === 0) {
        throw new Error(`No NFTs found for collection: ${collectionSymbol}`);
      }

      const totalSupply = nfts.length;
      logger.info(`Calculating rarity for ${totalSupply} NFTs in collection: ${collectionSymbol}`);

      // Step 1: Calculate trait frequencies
      const traitFrequencies = this.calculateTraitFrequencies(nfts);
      
      // Step 2: Calculate rarity scores for each NFT
      const rarityScores = this.calculateRarityScores(nfts, traitFrequencies, totalSupply);
      
      // Step 3: Rank NFTs by rarity score
      const rankedNFTs = this.rankNFTsByRarity(rarityScores);
      
      // Step 4: Update database with rarity data
      await this.updateNFTRarityData(db, rankedNFTs);
      
      // Step 5: Cache results
      await this.cacheRarityData(collectionSymbol, {
        trait_frequencies: traitFrequencies,
        total_supply: totalSupply,
        calculated_at: new Date(),
        processing_time: Date.now() - startTime
      });

      // Step 6: Calculate top traits
      const topTraits = this.getTopRareTraits(traitFrequencies, totalSupply);

      const calculationTime = Date.now() - startTime;
      
      logger.info(`Rarity calculation completed for ${collectionSymbol} in ${calculationTime}ms`);

      return {
        collection: collectionSymbol,
        total_supply: totalSupply,
        processed_count: rankedNFTs.length,
        calculation_time: calculationTime,
        top_traits: topTraits
      };

    } catch (error) {
      logger.error('Error calculating collection rarity:', error);
      throw error;
    }
  }

  private calculateTraitFrequencies(nfts: any[]): Record<string, Record<string, number>> {
    const frequencies: Record<string, Record<string, number>> = {};

    for (const nft of nfts) {
      if (!nft.attributes || !Array.isArray(nft.attributes)) {
        continue;
      }

      for (const attribute of nft.attributes) {
        const traitType = String(attribute.trait_type || 'Unknown');
        const value = String(attribute.value);

        if (!frequencies[traitType]) {
          frequencies[traitType] = {};
        }

        frequencies[traitType][value] = (frequencies[traitType][value] || 0) + 1;
      }
    }

    return frequencies;
  }

  private calculateRarityScores(
    nfts: any[], 
    traitFrequencies: Record<string, Record<string, number>>, 
    totalSupply: number
  ): Array<{ mint_address: string; score: number; traits: TraitRarity[] }> {
    
    const scores: Array<{ mint_address: string; score: number; traits: TraitRarity[] }> = [];

    for (const nft of nfts) {
      let totalScore = 0;
      const traits: TraitRarity[] = [];

      if (nft.attributes && Array.isArray(nft.attributes)) {
        for (const attribute of nft.attributes) {
          const traitType = String(attribute.trait_type || 'Unknown');
          const value = String(attribute.value);
          
          const count = traitFrequencies[traitType]?.[value] || 0;
          const rarityPercentage = (count / totalSupply) * 100;
          
          // Calculate rarity score (1 / rarity = higher score for rarer traits)
          const score = count > 0 ? (1 / (count / totalSupply)) : 0;
          
          totalScore += score;

          traits.push({
            trait_type: traitType,
            value: attribute.value,
            count,
            rarity_percentage: Math.round(rarityPercentage * 100) / 100,
            score: Math.round(score * 100) / 100
          });
        }
      }

      scores.push({
        mint_address: nft.mint_address,
        score: Math.round(totalScore * 100) / 100,
        traits
      });
    }

    return scores;
  }

  private rankNFTsByRarity(scores: Array<{ mint_address: string; score: number; traits: TraitRarity[] }>) {
    // Sort by score (highest = rarest)
    return scores.sort((a, b) => b.score - a.score);
  }

  private async updateNFTRarityData(db: any, rankedNFTs: any[]) {
    const bulkOps = rankedNFTs.map((nft, index) => ({
      updateOne: {
        filter: { mint_address: nft.mint_address },
        update: {
          $set: {
            rarity_rank: index + 1,
            rarity_score: nft.score,
            rarity_traits: nft.traits,
            rarity_updated_at: new Date()
          }
        }
      }
    }));

    if (bulkOps.length > 0) {
      await db.collection('nfts').bulkWrite(bulkOps);
    }
  }

  private getTopRareTraits(
    traitFrequencies: Record<string, Record<string, number>>, 
    totalSupply: number,
    limit: number = 10
  ): Array<{ trait_type: string; rarest_value: string; rarity_percentage: number }> {
    
    const allTraits: Array<{
      trait_type: string;
      value: string;
      count: number;
      rarity_percentage: number;
    }> = [];

    // Collect all traits with their rarity
    for (const [traitType, values] of Object.entries(traitFrequencies)) {
      for (const [value, count] of Object.entries(values)) {
        allTraits.push({
          trait_type: traitType,
          value,
          count,
          rarity_percentage: (count / totalSupply) * 100
        });
      }
    }

    // Sort by rarity (lowest percentage = rarest)
    allTraits.sort((a, b) => a.rarity_percentage - b.rarity_percentage);

    // Get top rare traits
    return allTraits.slice(0, limit).map(trait => ({
      trait_type: trait.trait_type,
      rarest_value: trait.value,
      rarity_percentage: Math.round(trait.rarity_percentage * 100) / 100
    }));
  }

  private async cacheRarityData(collectionSymbol: string, data: any) {
    try {
      await this.redis.setEx(
        `rarity:collection:${collectionSymbol}`,
        structuredConfig.redis.ttl * 24, // Cache for 24x longer (24 hours if TTL is 1 hour)
        JSON.stringify(data)
      );
    } catch (error) {
      logger.error('Error caching rarity data:', error);
    }
  }

  public async getNFTRarity(mintAddress: string): Promise<RarityData | null> {
    try {
      // Try cache first
      const cached = await this.getCachedNFTRarity(mintAddress);
      if (cached) {
        return cached;
      }

      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      const nft = await db.collection('nfts').findOne({ mint_address: mintAddress });

      if (!nft) {
        return null;
      }

      // Get collection total supply
      const totalSupply = await db.collection('nfts')
        .countDocuments({ collection: nft.collection });

      const rarityData: RarityData = {
        rank: nft.rarity_rank || 0,
        score: nft.rarity_score || 0,
        total_supply: totalSupply,
        attributes: nft.rarity_traits || []
      };

      // Cache the result
      await this.cacheNFTRarity(mintAddress, rarityData);

      return rarityData;

    } catch (error) {
      logger.error('Error getting NFT rarity:', error);
      return null;
    }
  }

  private async getCachedNFTRarity(mintAddress: string): Promise<RarityData | null> {
    try {
      const cached = await this.redis.get(`rarity:nft:${mintAddress}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      logger.error('Error getting cached NFT rarity:', error);
      return null;
    }
  }

  private async cacheNFTRarity(mintAddress: string, rarityData: RarityData) {
    try {
      await this.redis.setEx(
        `rarity:nft:${mintAddress}`,
        structuredConfig.redis.ttl * 4, // Cache for 4x longer
        JSON.stringify(rarityData)
      );
    } catch (error) {
      logger.error('Error caching NFT rarity:', error);
    }
  }

  public async getCollectionStats(collectionSymbol: string): Promise<any> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      const stats = await db.collection('nfts').aggregate([
        { $match: { collection: collectionSymbol } },
        {
          $group: {
            _id: '$collection',
            total_supply: { $sum: 1 },
            avg_rarity_score: { $avg: '$rarity_score' },
            max_rarity_score: { $max: '$rarity_score' },
            min_rarity_score: { $min: '$rarity_score' },
            listed_count: { 
              $sum: { $cond: [{ $eq: ['$listed', true] }, 1, 0] } 
            },
            avg_price: { 
              $avg: { $cond: [{ $eq: ['$listed', true] }, '$price', null] } 
            },
            floor_price: { 
              $min: { $cond: [{ $eq: ['$listed', true] }, '$price', null] } 
            }
          }
        }
      ]).toArray();

      return stats[0] || null;

    } catch (error) {
      logger.error('Error getting collection stats:', error);
      return null;
    }
  }

  public async getTopNFTsByRarity(collectionSymbol: string, limit: number = 50): Promise<any[]> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      return await db.collection('nfts')
        .find({ collection: collectionSymbol })
        .sort({ rarity_rank: 1 })
        .limit(limit)
        .project({
          mint_address: 1,
          name: 1,
          image: 1,
          rarity_rank: 1,
          rarity_score: 1,
          price: 1,
          listed: 1,
          owner: 1
        })
        .toArray();

    } catch (error) {
      logger.error('Error getting top NFTs by rarity:', error);
      return [];
    }
  }

  public async searchNFTsByRarity(
    collectionSymbol: string, 
    minRank?: number, 
    maxRank?: number, 
    minScore?: number, 
    maxScore?: number,
    limit: number = 20,
    offset: number = 0
  ): Promise<any[]> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      const query: any = { collection: collectionSymbol };
      
      if (minRank || maxRank) {
        query.rarity_rank = {};
        if (minRank) query.rarity_rank.$gte = minRank;
        if (maxRank) query.rarity_rank.$lte = maxRank;
      }
      
      if (minScore || maxScore) {
        query.rarity_score = {};
        if (minScore) query.rarity_score.$gte = minScore;
        if (maxScore) query.rarity_score.$lte = maxScore;
      }

      return await db.collection('nfts')
        .find(query)
        .sort({ rarity_rank: 1 })
        .skip(offset)
        .limit(limit)
        .toArray();

    } catch (error) {
      logger.error('Error searching NFTs by rarity:', error);
      return [];
    }
  }

  public async getTraitAnalysis(collectionSymbol: string, traitType: string): Promise<any> {
    try {
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      const analysis = await db.collection('nfts').aggregate([
        { $match: { collection: collectionSymbol } },
        { $unwind: '$attributes' },
        { $match: { 'attributes.trait_type': traitType } },
        {
          $group: {
            _id: '$attributes.value',
            count: { $sum: 1 },
            avg_rarity_score: { $avg: '$rarity_score' },
            min_rank: { $min: '$rarity_rank' },
            max_rank: { $max: '$rarity_rank' },
            floor_price: { 
              $min: { $cond: [{ $eq: ['$listed', true] }, '$price', null] } 
            }
          }
        },
        { $sort: { count: 1 } } // Sort by rarity (lowest count first)
      ]).toArray();

      const totalSupply = await db.collection('nfts')
        .countDocuments({ collection: collectionSymbol });

      return analysis.map(item => ({
        value: item._id,
        count: item.count,
        rarity_percentage: Math.round((item.count / totalSupply) * 10000) / 100,
        avg_rarity_score: Math.round(item.avg_rarity_score * 100) / 100,
        min_rank: item.min_rank,
        max_rank: item.max_rank,
        floor_price: item.floor_price
      }));

    } catch (error) {
      logger.error('Error getting trait analysis:', error);
      return [];
    }
  }

  public async cleanup() {
    try {
      await this.redis.disconnect();
      await this.mongoClient.close();
      await this.arweaveService.cleanup();
      logger.info('Rarity service cleanup completed');
    } catch (error) {
      logger.error('Error during cleanup:', error);
    }
  }
}

export default RarityService;
