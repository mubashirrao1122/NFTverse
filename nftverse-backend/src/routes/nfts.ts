import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PublicKey } from '@solana/web3.js';
import { getSolanaService } from '../services/solana';
import { logger } from '../utils/logger';
import { InputValidator, NFTValidationRules } from '../utils/validation';

type MintNFTBody = z.infer<typeof MintNFTSchema>;

// Validation schemas using Zod
const MintNFTSchema = z.object({
  name: z.string().min(1).max(32),
  symbol: z.string().min(1).max(10),
  description: z.string().max(500).optional(),
  image: z.string().url(),
  attributes: z.array(z.object({
    trait_type: z.string(),
    value: z.union([z.string(), z.number()]),
  })),
  collection: z.object({
    name: z.string(),
    family: z.string(),
  }),
  properties: z.object({
    files: z.array(z.any()).optional(),
    category: z.string().optional(),
  }).optional(),
  creators: z.array(z.object({
    address: z.string(),
    verified: z.boolean(),
    share: z.number().min(0).max(100),
  })).optional(),
  royalty: z.number().min(0).max(10000).optional(),
  recipient: z.string(),
});

export const nftRoutes = async (fastify: FastifyInstance) => {
  
  /**
   * POST /nfts/mint
   * Mint a new NFT with metadata upload to Arweave
   */
  fastify.post<{ Body: MintNFTBody }>(
    '/mint',
    {
      schema: {
        body: MintNFTSchema,
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              mintAddress: { type: 'string' },
              signature: { type: 'string' },
              metadataUri: { type: 'string' },
              timestamp: { type: 'string' },
            },
          },
          400: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' },
              validation_errors: { type: 'array' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Body: MintNFTBody }>, reply: FastifyReply) => {
      const startTime = Date.now();
      
      try {
        // Validate and sanitize input
        const validationErrors = InputValidator.validateBody(request.body, NFTValidationRules.mintNFT);
        if (validationErrors.length > 0) {
          return reply.status(400).send({
            error: 'Validation Error',
            message: 'Invalid input data',
            validation_errors: validationErrors,
          });
        }

        const {
          name,
          symbol,
          description,
          image,
          attributes,
          collection,
          properties,
          creators,
          royalty,
          recipient,
        } = request.body;

        logger.info(`Minting NFT: ${name} for ${recipient}`);

        const { metaplex } = getSolanaService();
        
        // Validate recipient address
        const recipientPubkey = new PublicKey(recipient);
        
        // Prepare metadata with proper attribute formatting
        const metadata = {
          collection: {
            name: collection.name,
            family: collection.family,
          },
          name,
          symbol,
          description,
          image,
          attributes: attributes.map(attr => ({
            trait_type: attr.trait_type,
            value: attr.value.toString(),
          })),
          properties: {
            files: [
              {
                uri: image,
                type: image.split('.').pop() || 'png',
              },
            ],
            category: 'image',
          },
        };

        logger.info('Uploading metadata to Arweave...');
        
        const { uri: metadataUri } = await metaplex.nfts().uploadMetadata(metadata);
        
        logger.info(`Metadata uploaded: ${metadataUri}`);

        const nftCreators = creators?.map(creator => ({
          address: new PublicKey(creator.address),
          verified: creator.verified,
          share: creator.share,
        })) || [];

        logger.info('Creating NFT on-chain...');

        const { nft, response } = await metaplex.nfts().create({
          uri: metadataUri,
          name,
          symbol,
          sellerFeeBasisPoints: royalty || 500,
          creators: nftCreators,
          collection: collection ? new PublicKey(collection.family) : undefined,
          uses: undefined,
          isMutable: true,
          maxSupply: 1,
          tokenOwner: recipientPubkey,
        });

        const duration = Date.now() - startTime;
        logger.info(`NFT minted successfully in ${duration}ms: ${nft.address}`);

        return reply.send({
          success: true,
          mintAddress: nft.address.toString(),
          signature: response.signature,
          metadataUri,
          timestamp: new Date().toISOString(),
        });

      } catch (error: any) {
        const duration = Date.now() - startTime;
        logger.error({ error: error.message, stack: error.stack, duration }, 'Error minting NFT');
        
        return reply.status(500).send({
          error: 'Minting Error',
          message: error.message,
        });
      }
    }
  );

  /**
   * GET /nfts/:mintAddress
   * Get NFT details by mint address
   */
  fastify.get<{ Params: { mintAddress: string } }>(
    '/:mintAddress',
    {
      schema: {
        params: {
          type: 'object',
          properties: {
            mintAddress: { type: 'string' },
          },
          required: ['mintAddress'],
        },
      },
    },
    async (request: FastifyRequest<{ Params: { mintAddress: string } }>, reply: FastifyReply) => {
      try {
        const { mintAddress } = request.params;
        
        try {
          new PublicKey(mintAddress);
        } catch (error) {
          return reply.status(400).send({
            error: 'Invalid mint address',
            message: 'The provided mint address is not a valid Solana address',
          });
        }

        logger.info(`Fetching NFT details for: ${mintAddress}`);

        const { metaplex } = getSolanaService();
        
        const mintPubkey = new PublicKey(mintAddress);
        const nft = await metaplex.nfts().findByMint({ mintAddress: mintPubkey });

        if (!nft) {
          return reply.status(404).send({
            error: 'NFT not found',
            message: 'No NFT found with the provided mint address',
          });
        }

        let metadata = null;
        if (nft.uri) {
          try {
            const response = await fetch(nft.uri);
            metadata = await response.json();
          } catch (metadataError) {
            logger.warn(`Failed to fetch metadata from ${nft.uri}:`, metadataError);
          }
        }

        return reply.send({
          mintAddress: nft.address.toString(),
          name: nft.name,
          symbol: nft.symbol,
          description: metadata?.description || '',
          image: metadata?.image || '',
          attributes: metadata?.attributes || [],
          collection: metadata?.collection || null,
          creators: nft.creators?.map(creator => ({
            address: creator.address.toString(),
            verified: creator.verified,
            share: creator.share,
          })) || [],
          owner: '',
          metadata: metadata || {},
          uri: nft.uri,
          royalty: nft.sellerFeeBasisPoints || 0,
        });

      } catch (error: any) {
        logger.error({ error: error.message, stack: error.stack }, 'Error fetching NFT details');
        
        return reply.status(500).send({
          error: 'Fetch Error',
          message: error.message,
        });
      }
    }
  );
};
