import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { FastifyInstance } from 'fastify';
import app from '../../src/index';

describe('GraphQL API Integration Tests', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = app;
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  describe('NFT Queries', () => {
    it('should fetch NFT by mint address', async () => {
      const query = `
        query GetNFT($mintAddress: String!) {
          nft(mintAddress: $mintAddress) {
            mintAddress
            name
            symbol
            description
            image
            collection
            owner
            listed
            price
            attributes {
              traitType
              value
            }
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            mintAddress: 'test_mint_address_123'
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
    });

    it('should fetch NFTs by collection', async () => {
      const query = `
        query GetNFTsByCollection($collection: String!, $limit: Int) {
          nftsByCollection(collection: $collection, limit: $limit) {
            mintAddress
            name
            image
            price
            listed
            rarityRank
            rarityScore
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            collection: 'test-collection',
            limit: 10
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
      expect(data.data.nftsByCollection).toBeDefined();
    });
  });

  describe('Collection Queries', () => {
    it('should fetch collection information', async () => {
      const query = `
        query GetCollection($symbol: String!) {
          collection(symbol: $symbol) {
            symbol
            name
            description
            image
            creator
            totalSupply
            floorPrice
            volume24h
            verified
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            symbol: 'TEST'
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
    });

    it('should fetch collections with pagination', async () => {
      const query = `
        query GetCollections($limit: Int, $offset: Int) {
          collections(limit: $limit, offset: $offset) {
            symbol
            name
            floorPrice
            volume24h
            totalSupply
            verified
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            limit: 10,
            offset: 0
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
      expect(data.data.collections).toBeDefined();
      expect(Array.isArray(data.data.collections)).toBe(true);
    });
  });

  describe('Listing Queries', () => {
    it('should fetch active listings', async () => {
      const query = `
        query GetActiveListings($limit: Int, $offset: Int) {
          activeListings(limit: $limit, offset: $offset) {
            id
            mintAddress
            seller
            price
            currency
            active
            createdAt
            expiresAt
            nft {
              name
              image
              collection
            }
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            limit: 20,
            offset: 0
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
      expect(data.data.activeListings).toBeDefined();
    });
  });

  describe('Transaction Queries', () => {
    it('should fetch recent transactions', async () => {
      const query = `
        query GetRecentTransactions($limit: Int) {
          recentTransactions(limit: $limit) {
            signature
            type
            mintAddress
            fromAddress
            toAddress
            amount
            currency
            status
            blockTime
            nft {
              name
              image
            }
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            limit: 10
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
      expect(data.data.recentTransactions).toBeDefined();
    });
  });

  describe('User Queries', () => {
    it('should fetch user profile', async () => {
      const query = `
        query GetUser($publicKey: String!) {
          user(publicKey: $publicKey) {
            publicKey
            username
            twitterHandle
            verified
            createdAt
            nfts {
              mintAddress
              name
              image
              collection
            }
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query,
          variables: {
            publicKey: 'test_public_key_123'
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
    });
  });

  describe('Mutations', () => {
    it('should create a listing', async () => {
      const mutation = `
        mutation CreateListing($input: CreateListingInput!) {
          createListing(input: $input) {
            id
            mintAddress
            price
            active
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query: mutation,
          variables: {
            input: {
              mintAddress: 'test_mint_address_123',
              price: 2.5,
              currency: 'SOL',
              seller: 'test_seller_address',
              expiresInDays: 7
            }
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.data).toBeDefined();
    });

    it('should handle validation errors', async () => {
      const mutation = `
        mutation CreateListing($input: CreateListingInput!) {
          createListing(input: $input) {
            id
            mintAddress
            price
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: {
          query: mutation,
          variables: {
            input: {
              mintAddress: 'invalid',
              // Missing required fields
            }
          }
        }
      });

      expect(response.statusCode).toBe(200);
      
      const data = JSON.parse(response.payload);
      expect(data.errors).toBeDefined();
    });
  });

  describe('Introspection', () => {
    it('should support schema introspection in development', async () => {
      const query = `
        query IntrospectionQuery {
          __schema {
            types {
              name
              kind
            }
          }
        }
      `;

      const response = await server.inject({
        method: 'POST',
        url: '/graphql',
        payload: { query }
      });

      // Introspection might be disabled in test environment
      expect([200, 400]).toContain(response.statusCode);
    });
  });
});
