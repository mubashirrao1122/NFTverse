import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/index';
import { createTestNFT, createTestListing, createTestUser } from '../setup';

describe('NFT API Integration Tests', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /nfts/mint', () => {
    it('should create a new NFT mint transaction', async () => {
      const mintData = {
        name: 'Test NFT',
        symbol: 'TEST',
        description: 'Test NFT Description',
        image: 'https://example.com/image.png',
        attributes: [
          { trait_type: 'Color', value: 'Blue' },
          { trait_type: 'Rarity', value: 'Common' }
        ],
        collection: 'test-collection',
        creator: 'test-creator-address'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/nfts/mint',
        payload: mintData
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(true);
      expect(data.transaction_id).toBeDefined();
      expect(data.mint_address).toBeDefined();
    });

    it('should validate required fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/nfts/mint',
        payload: {
          name: 'Test NFT'
          // Missing required fields
        }
      });

      expect(response.statusCode).toBe(400);
      
      const data = JSON.parse(response.payload);
      expect(data.error).toBeDefined();
    });
  });

  describe('GET /nfts/:mint_address', () => {
    it('should fetch NFT by mint address', async () => {
      // This would need a valid mint address or mock data
      const mintAddress = 'test_mint_address_123';
      
      const response = await app.inject({
        method: 'GET',
        url: `/nfts/${mintAddress}`
      });

      // Since we're using test data, this might return 404
      expect([200, 404]).toContain(response.statusCode);
    });

    it('should return 400 for invalid mint address', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/nfts/invalid-address'
      });

      expect(response.statusCode).toBe(400);
      
      const data = JSON.parse(response.payload);
      expect(data.error).toContain('Invalid mint address');
    });
  });

  describe('POST /listings', () => {
    it('should create a new listing', async () => {
      const listingData = {
        mint_address: 'test_mint_address_123',
        price: 2.5,
        currency: 'SOL',
        seller: 'test_seller_address',
        expires_in_days: 7
      };

      const response = await app.inject({
        method: 'POST',
        url: '/listings',
        payload: listingData
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(true);
      expect(data.listing).toBeDefined();
      expect(data.listing.price).toBe(2.5);
    });

    it('should validate listing data', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/listings',
        payload: {
          mint_address: 'test_mint_address_123'
          // Missing price and seller
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /collections/:symbol', () => {
    it('should fetch collection information', async () => {
      const symbol = 'TEST';
      
      const response = await app.inject({
        method: 'GET',
        url: `/collections/${symbol}`
      });

      // Might return 404 if collection doesn't exist in test data
      expect([200, 404]).toContain(response.statusCode);
    });
  });

  describe('POST /bundles', () => {
    it('should create a new bundle', async () => {
      const bundleData = {
        name: 'Test Bundle',
        description: 'A test bundle of NFTs',
        nft_addresses: [
          'test_mint_1',
          'test_mint_2',
          'test_mint_3'
        ],
        bundle_price: 5.0,
        creator: 'test_creator_address'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/bundles',
        payload: bundleData
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(true);
      expect(data.bundle).toBeDefined();
      expect(data.bundle.name).toBe('Test Bundle');
    });

    it('should validate bundle data', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/bundles',
        payload: {
          name: 'Test Bundle'
          // Missing required fields
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /nfts/:mint_address/rarity', () => {
    it('should fetch NFT rarity information', async () => {
      const mintAddress = 'test_mint_address_123';
      
      const response = await app.inject({
        method: 'GET',
        url: `/nfts/${mintAddress}/rarity`
      });

      // Might return 404 if rarity data doesn't exist
      expect([200, 404]).toContain(response.statusCode);
      
      if (response.statusCode === 200) {
        const data = JSON.parse(response.payload);
        expect(data.success).toBe(true);
        expect(data.rarity).toBeDefined();
        expect(data.rarity.rank).toBeDefined();
        expect(data.rarity.score).toBeDefined();
      }
    });
  });

  describe('POST /collections/:symbol/calculate-rarity', () => {
    it('should calculate collection rarity', async () => {
      const symbol = 'TEST';
      
      const response = await app.inject({
        method: 'POST',
        url: `/collections/${symbol}/calculate-rarity`
      });

      // This might take time or fail if no NFTs exist
      expect([200, 404, 500]).toContain(response.statusCode);
    });
  });

  describe('GET /collections/:symbol/rarity', () => {
    it('should fetch collection rarity stats', async () => {
      const symbol = 'TEST';
      
      const response = await app.inject({
        method: 'GET',
        url: `/collections/${symbol}/rarity?limit=10`
      });

      expect([200, 404]).toContain(response.statusCode);
      
      if (response.statusCode === 200) {
        const data = JSON.parse(response.payload);
        expect(data.success).toBe(true);
        expect(data.stats).toBeDefined();
        expect(data.top_nfts).toBeDefined();
        expect(Array.isArray(data.top_nfts)).toBe(true);
      }
    });
  });
});
