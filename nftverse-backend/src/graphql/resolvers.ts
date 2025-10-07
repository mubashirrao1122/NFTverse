import { PublicKey } from '@solana/web3.js';
import { GraphQLScalarType, Kind } from 'graphql';
import { GraphQLContext } from './context';
import { createModuleLogger } from '../utils/logger';

const logger = createModuleLogger('graphql-resolvers');

// Custom scalar resolvers
const DateType = new GraphQLScalarType({
  name: 'Date',
  description: 'Date custom scalar type',
  serialize(value: any) {
    return value instanceof Date ? value.toISOString() : null;
  },
  parseValue(value: any) {
    return new Date(value);
  },
  parseLiteral(ast) {
    return ast.kind === Kind.STRING ? new Date(ast.value) : null;
  },
});

const JSONType = new GraphQLScalarType({
  name: 'JSON',
  description: 'JSON custom scalar type',
  serialize(value: any) {
    return value;
  },
  parseValue(value: any) {
    return value;
  },
  parseLiteral(ast) {
    return ast.kind === Kind.STRING ? JSON.parse(ast.value) : null;
  },
});

// Helper functions
function validatePublicKey(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

async function buildPaginationInfo(
  page: number,
  limit: number,
  totalCount: number
) {
  const totalPages = Math.ceil(totalCount / limit);
  return {
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    startCursor: ((page - 1) * limit).toString(),
    endCursor: (page * limit - 1).toString(),
    page,
    totalPages,
  };
}

export const resolvers = {
  // Custom Scalars
  Date: DateType,
  JSON: JSONType,

  // Query Resolvers
  Query: {
    // NFT Queries
    nft: async (
      parent: any,
      args: { mintAddress: string },
      context: GraphQLContext
    ) => {
      try {
        const { mintAddress } = args;
        
        if (!validatePublicKey(mintAddress)) {
          throw new Error('Invalid mint address');
        }

        logger.info(`Fetching NFT: ${mintAddress}`);

        // First check database
        const dbNFT = await context.db?.collection('nfts').findOne({
          mintAddress,
        });

        if (dbNFT) {
          return {
            id: dbNFT._id.toString(),
            mintAddress: dbNFT.mintAddress,
            name: dbNFT.name,
            symbol: dbNFT.symbol,
            description: dbNFT.description,
            image: dbNFT.image,
            metadataUri: dbNFT.metadataUri,
            attributes: dbNFT.attributes || [],
            creators: dbNFT.creators || [],
            royalty: dbNFT.royalty || 0,
            supply: '1',
            owner: dbNFT.owner,
            updateAuthority: dbNFT.updateAuthority,
            listed: dbNFT.listed || false,
            listedAt: dbNFT.listedAt,
            createdAt: dbNFT.createdAt,
            updatedAt: dbNFT.updatedAt,
          };
        }

        // Fallback to Metaplex
        const { metaplex } = context.solana;
        const nft = await metaplex.nfts().findByMint({
          mintAddress: new PublicKey(mintAddress),
        });

        return {
          id: nft.address.toString(),
          mintAddress: nft.address.toString(),
          name: nft.name,
          symbol: nft.symbol,
          description: nft.json?.description || '',
          image: nft.json?.image || '',
          metadataUri: nft.uri,
          attributes: nft.json?.attributes || [],
          creators: nft.creators || [],
          royalty: nft.sellerFeeBasisPoints,
          supply: nft.mint.supply.basisPoints.toString(),
          owner: nft.mint.mintAuthorityAddress?.toString(),
          updateAuthority: nft.updateAuthorityAddress.toString(),
          listed: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

      } catch (error) {
        logger.error(`Failed to fetch NFT ${args.mintAddress}:`, error);
        throw new Error(`Failed to fetch NFT: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    nfts: async (
      parent: any,
      args: {
        filter?: any;
        pagination?: { page?: number; limit?: number };
        sort?: { field?: string; order?: string };
      },
      context: GraphQLContext
    ) => {
      try {
        const page = args.pagination?.page || 1;
        const limit = Math.min(args.pagination?.limit || 20, 100);
        const sortField = args.sort?.field || 'createdAt';
        const sortOrder = args.sort?.order === 'ASC' ? 1 : -1;

        // Build query
        const query: any = {};
        
        if (args.filter) {
          if (args.filter.collection) {
            query.symbol = args.filter.collection;
          }
          if (args.filter.owner) {
            query.owner = args.filter.owner;
          }
          if (args.filter.creator) {
            query['creators.address'] = args.filter.creator;
          }
          if (args.filter.priceMin || args.filter.priceMax) {
            query.price = {};
            if (args.filter.priceMin) query.price.$gte = args.filter.priceMin;
            if (args.filter.priceMax) query.price.$lte = args.filter.priceMax;
          }
          if (args.filter.listed !== undefined) {
            query.listed = args.filter.listed;
          }
        }

        const skip = (page - 1) * limit;
        const sort: any = {};
        sort[sortField] = sortOrder;

        const [nfts, totalCount] = await Promise.all([
          context.db?.collection('nfts')
            .find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .toArray(),
          context.db?.collection('nfts').countDocuments(query),
        ]);

        const pageInfo = await buildPaginationInfo(page, limit, totalCount || 0);

        return {
          nodes: (nfts || []).map((nft: any) => ({
            id: nft._id.toString(),
            mintAddress: nft.mintAddress,
            name: nft.name,
            symbol: nft.symbol,
            description: nft.description,
            image: nft.image,
            metadataUri: nft.metadataUri,
            attributes: nft.attributes || [],
            creators: nft.creators || [],
            royalty: nft.royalty || 0,
            supply: '1',
            owner: nft.owner,
            updateAuthority: nft.updateAuthority,
            listed: nft.listed || false,
            listedAt: nft.listedAt,
            createdAt: nft.createdAt,
            updatedAt: nft.updatedAt,
          })),
          pageInfo,
          totalCount: totalCount || 0,
        };

      } catch (error) {
        logger.error('Failed to fetch NFTs:', error);
        throw new Error(`Failed to fetch NFTs: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    // Collection Queries
    collection: async (
      parent: any,
      args: { symbol: string },
      context: GraphQLContext
    ) => {
      try {
        const { symbol } = args;
        
        const collection = await context.db?.collection('collections').findOne({
          symbol,
        });

        if (!collection) {
          throw new Error('Collection not found');
        }

        return {
          id: collection._id.toString(),
          name: collection.name,
          symbol: collection.symbol,
          description: collection.description,
          image: collection.image,
          family: collection.family,
          verified: collection.verified || false,
          floorPrice: collection.floorPrice,
          totalVolume: collection.totalVolume,
          itemCount: collection.itemCount || 0,
          createdAt: collection.createdAt,
          updatedAt: collection.updatedAt,
        };

      } catch (error) {
        logger.error(`Failed to fetch collection ${args.symbol}:`, error);
        throw new Error(`Failed to fetch collection: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    collections: async (
      parent: any,
      args: {
        pagination?: { page?: number; limit?: number };
        featured?: boolean;
      },
      context: GraphQLContext
    ) => {
      try {
        const page = args.pagination?.page || 1;
        const limit = Math.min(args.pagination?.limit || 20, 100);
        
        const query: any = {};
        if (args.featured !== undefined) {
          query.featured = args.featured;
        }

        const skip = (page - 1) * limit;

        const [collections, totalCount] = await Promise.all([
          context.db?.collection('collections')
            .find(query)
            .sort({ totalVolume: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
          context.db?.collection('collections').countDocuments(query),
        ]);

        const pageInfo = await buildPaginationInfo(page, limit, totalCount || 0);

        return {
          nodes: (collections || []).map((collection: any) => ({
            id: collection._id.toString(),
            name: collection.name,
            symbol: collection.symbol,
            description: collection.description,
            image: collection.image,
            family: collection.family,
            verified: collection.verified || false,
            floorPrice: collection.floorPrice,
            totalVolume: collection.totalVolume,
            itemCount: collection.itemCount || 0,
            createdAt: collection.createdAt,
            updatedAt: collection.updatedAt,
          })),
          pageInfo,
          totalCount: totalCount || 0,
        };

      } catch (error) {
        logger.error('Failed to fetch collections:', error);
        throw new Error(`Failed to fetch collections: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    // User Queries
    user: async (
      parent: any,
      args: { walletAddress: string },
      context: GraphQLContext
    ) => {
      try {
        const { walletAddress } = args;
        
        if (!validatePublicKey(walletAddress)) {
          throw new Error('Invalid wallet address');
        }

        let user = await context.db?.collection('users').findOne({
          walletAddress,
        });

        if (!user) {
          // Create user if doesn't exist
          user = {
            walletAddress,
            verified: false,
            totalVolume: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          
          await context.db?.collection('users').insertOne(user);
        }

        return {
          id: user._id.toString(),
          walletAddress: user.walletAddress,
          username: user.username,
          email: user.email,
          avatar: user.avatar,
          verified: user.verified || false,
          totalVolume: user.totalVolume || 0,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        };

      } catch (error) {
        logger.error(`Failed to fetch user ${args.walletAddress}:`, error);
        throw new Error(`Failed to fetch user: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    // Marketplace Queries
    listings: async (
      parent: any,
      args: {
        filter?: any;
        pagination?: { page?: number; limit?: number };
        sort?: { field?: string; order?: string };
      },
      context: GraphQLContext
    ) => {
      try {
        const page = args.pagination?.page || 1;
        const limit = Math.min(args.pagination?.limit || 20, 100);
        
        const query: any = { status: 'active' };
        
        if (args.filter?.collection) {
          // Join with NFTs to filter by collection
          const nfts = await context.db?.collection('nfts')
            .find({ symbol: args.filter.collection })
            .project({ mintAddress: 1 })
            .toArray();
          
          const mintAddresses = nfts?.map((nft: any) => nft.mintAddress) || [];
          query.mintAddress = { $in: mintAddresses };
        }

        const skip = (page - 1) * limit;

        const [listings, totalCount] = await Promise.all([
          context.db?.collection('listings')
            .find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
          context.db?.collection('listings').countDocuments(query),
        ]);

        const pageInfo = await buildPaginationInfo(page, limit, totalCount || 0);

        return {
          nodes: (listings || []).map((listing: any) => ({
            id: listing._id.toString(),
            price: listing.price,
            currency: listing.currency || 'SOL',
            status: listing.status.toUpperCase(),
            duration: listing.duration,
            createdAt: listing.createdAt,
            expiresAt: listing.expiresAt,
            soldAt: listing.soldAt,
          })),
          pageInfo,
          totalCount: totalCount || 0,
        };

      } catch (error) {
        logger.error('Failed to fetch listings:', error);
        throw new Error(`Failed to fetch listings: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    // Analytics Queries
    marketStats: async (
      parent: any,
      args: { collection?: string; timeframe?: string },
      context: GraphQLContext
    ) => {
      try {
        const { collection, timeframe = '24h' } = args;
        
        // Calculate timeframe
        const now = new Date();
        const timeframeMs = {
          '1h': 60 * 60 * 1000,
          '24h': 24 * 60 * 60 * 1000,
          '7d': 7 * 24 * 60 * 60 * 1000,
          '30d': 30 * 24 * 60 * 60 * 1000,
        }[timeframe] || 24 * 60 * 60 * 1000;
        
        const since = new Date(now.getTime() - timeframeMs);

        const pipeline = [
          {
            $match: {
              createdAt: { $gte: since },
              ...(collection && { collection }),
            },
          },
          {
            $group: {
              _id: null,
              totalVolume: { $sum: '$price' },
              totalSales: { $sum: 1 },
              averagePrice: { $avg: '$price' },
              uniqueHolders: { $addToSet: '$buyer' },
            },
          },
        ];

        const [stats] = await context.db?.collection('transactions')
          .aggregate(pipeline)
          .toArray() || [{}];

        // Get floor price and listed count
        const [floorPriceListing] = await context.db?.collection('listings')
          .find({ status: 'active', ...(collection && { collection }) })
          .sort({ price: 1 })
          .limit(1)
          .toArray() || [{}];

        const listedCount = await context.db?.collection('listings')
          .countDocuments({ status: 'active', ...(collection && { collection }) });

        return {
          totalVolume: stats.totalVolume || 0,
          totalSales: stats.totalSales || 0,
          averagePrice: stats.averagePrice || 0,
          floorPrice: floorPriceListing.price || 0,
          uniqueHolders: stats.uniqueHolders?.length || 0,
          listedCount: listedCount || 0,
        };

      } catch (error) {
        logger.error('Failed to fetch market stats:', error);
        throw new Error(`Failed to fetch market stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },

    // Search
    search: async (
      parent: any,
      args: {
        query: string;
        type?: string;
        pagination?: { page?: number; limit?: number };
      },
      context: GraphQLContext
    ) => {
      try {
        const { query, type, pagination } = args;
        const page = pagination?.page || 1;
        const limit = Math.min(pagination?.limit || 20, 100);
        
        const searchRegex = new RegExp(query, 'i');
        const results: any = {
          nfts: [],
          collections: [],
          users: [],
        };

        if (!type || type === 'nfts') {
          const nfts = await context.db?.collection('nfts')
            .find({
              $or: [
                { name: searchRegex },
                { description: searchRegex },
                { 'attributes.value': searchRegex },
              ],
            })
            .limit(limit)
            .toArray();
          
          results.nfts = nfts || [];
        }

        if (!type || type === 'collections') {
          const collections = await context.db?.collection('collections')
            .find({
              $or: [
                { name: searchRegex },
                { description: searchRegex },
                { symbol: searchRegex },
              ],
            })
            .limit(limit)
            .toArray();
          
          results.collections = collections || [];
        }

        if (!type || type === 'users') {
          const users = await context.db?.collection('users')
            .find({
              $or: [
                { username: searchRegex },
                { walletAddress: query },
              ],
            })
            .limit(limit)
            .toArray();
          
          results.users = users || [];
        }

        return results;

      } catch (error) {
        logger.error('Search failed:', error);
        throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
  },

  // Mutation Resolvers
  Mutation: {
    mintNFT: async (
      parent: any,
      args: { input: any },
      context: GraphQLContext
    ) => {
      try {
        const { input } = args;
        
        logger.info(`Minting NFT: ${input.name}`);

        // This would integrate with the REST API mint endpoint
        // or directly call the minting service
        
        return {
          success: false,
          error: 'Minting via GraphQL not yet implemented. Use REST API /api/v1/nfts/mint',
        };

      } catch (error) {
        logger.error('Mint NFT mutation failed:', error);
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Minting failed',
        };
      }
    },

    createListing: async (
      parent: any,
      args: { input: any },
      context: GraphQLContext
    ) => {
      try {
        const { input } = args;
        
        logger.info(`Creating listing for NFT: ${input.mintAddress}`);

        // This would integrate with the listing service
        
        return {
          success: false,
          error: 'Listing creation via GraphQL not yet implemented. Use REST API /api/v1/nfts/listings',
        };

      } catch (error) {
        logger.error('Create listing mutation failed:', error);
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Listing creation failed',
        };
      }
    },
  },

  // Field Resolvers
  NFT: {
    collection: async (parent: any, args: any, context: GraphQLContext) => {
      if (!parent.collection) return null;
      
      const collection = await context.db?.collection('collections').findOne({
        symbol: parent.symbol,
      });
      
      return collection ? {
        id: collection._id.toString(),
        name: collection.name,
        symbol: collection.symbol,
        family: collection.family,
        verified: collection.verified || false,
      } : null;
    },
  },

  User: {
    nftsOwned: async (parent: any, args: any, context: GraphQLContext) => {
      const nfts = await context.db?.collection('nfts')
        .find({ owner: parent.walletAddress })
        .toArray();
      
      return (nfts || []).map((nft: any) => ({
        id: nft._id.toString(),
        mintAddress: nft.mintAddress,
        name: nft.name,
        symbol: nft.symbol,
        image: nft.image,
      }));
    },

    nftsCreated: async (parent: any, args: any, context: GraphQLContext) => {
      const nfts = await context.db?.collection('nfts')
        .find({ 'creators.address': parent.walletAddress })
        .toArray();
      
      return (nfts || []).map((nft: any) => ({
        id: nft._id.toString(),
        mintAddress: nft.mintAddress,
        name: nft.name,
        symbol: nft.symbol,
        image: nft.image,
      }));
    },
  },

  Listing: {
    nft: async (parent: any, args: any, context: GraphQLContext) => {
      const nft = await context.db?.collection('nfts').findOne({
        mintAddress: parent.mintAddress,
      });
      
      return nft ? {
        id: nft._id.toString(),
        mintAddress: nft.mintAddress,
        name: nft.name,
        symbol: nft.symbol,
        image: nft.image,
      } : null;
    },

    seller: async (parent: any, args: any, context: GraphQLContext) => {
      const user = await context.db?.collection('users').findOne({
        walletAddress: parent.seller,
      });
      
      return user ? {
        id: user._id.toString(),
        walletAddress: user.walletAddress,
        username: user.username,
      } : null;
    },
  },
};

export default resolvers;
