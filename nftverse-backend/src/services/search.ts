import { Client as ElasticsearchClient } from '@elastic/elasticsearch';
import Redis from 'ioredis';
import { NFT, Listing, Collection, User, Transaction } from '../models/db';
import { EventEmitter } from 'events';

interface SearchQuery {
  query?: string;
  filters?: {
    collection?: string[];
    priceRange?: { min: number; max: number };
    attributes?: Array<{ trait_type: string; value: string }>;
    rarity?: string[];
    owner?: string;
    creator?: string;
    category?: string[];
    verified?: boolean;
  };
  sort?: {
    field: 'price' | 'created_at' | 'rarity_rank' | 'last_sale_price' | 'views';
    order: 'asc' | 'desc';
  };
  pagination?: {
    page: number;
    limit: number;
  };
}

interface SearchResult {
  items: any[];
  total: number;
  page: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  facets?: {
    collections: Array<{ name: string; count: number }>;
    attributes: Array<{ trait_type: string; values: Array<{ value: string; count: number }> }>;
    priceRanges: Array<{ range: string; count: number }>;
  };
}

interface CacheConfig {
  defaultTTL: number;
  searchTTL: number;
  metadataTTL: number;
  userSessionTTL: number;
  listingTTL: number;
}

export class SearchService extends EventEmitter {
  private elasticsearch: ElasticsearchClient;
  private redis: Redis;
  private cacheConfig: CacheConfig;
  private readonly ES_INDEX_PREFIX = 'nftverse';
  private readonly CACHE_PREFIX = 'nftverse:cache';

  constructor(
    esConfig: { node: string; auth?: { username: string; password: string } },
    redisConfig: { host: string; port: number; password?: string; db?: number },
    cacheConfig?: Partial<CacheConfig>
  ) {
    super();

    // Initialize Elasticsearch
    this.elasticsearch = new ElasticsearchClient({
      node: esConfig.node,
      auth: esConfig.auth,
      requestTimeout: 30000,
      sniffOnStart: true,
      sniffInterval: 300000, // 5 minutes
      maxRetries: 3,
      resurrectStrategy: 'ping'
    });

    // Initialize Redis
    this.redis = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password,
      db: redisConfig.db || 0,
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      keepAlive: 30000
    });

    // Cache configuration
    this.cacheConfig = {
      defaultTTL: 300, // 5 minutes
      searchTTL: 180, // 3 minutes
      metadataTTL: 3600, // 1 hour
      userSessionTTL: 1800, // 30 minutes
      listingTTL: 60, // 1 minute
      ...cacheConfig
    };

    this.setupRedisEventHandlers();
    this.setupElasticsearchHealthCheck();
  }

  /**
   * Initialize search indices
   */
  async initialize(): Promise<void> {
    console.log('Initializing search service...');

    try {
      // Connect to Redis
      await this.redis.connect();
      console.log('Redis connected successfully');

      // Setup Elasticsearch indices
      await this.setupElasticsearchIndices();
      console.log('Elasticsearch indices setup complete');

      // Index existing data
      await this.indexExistingData();
      console.log('Existing data indexed');

      this.emit('initialized');
    } catch (error) {
      console.error('Failed to initialize search service:', error);
      throw error;
    }
  }

  /**
   * Setup Elasticsearch indices with mappings
   */
  private async setupElasticsearchIndices(): Promise<void> {
    const indices = [
      {
        index: `${this.ES_INDEX_PREFIX}-nfts`,
        mapping: {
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
            description: { type: 'text', analyzer: 'standard' },
            symbol: { type: 'keyword' },
            image: { type: 'keyword' },
            external_url: { type: 'keyword' },
            collection: { type: 'keyword' },
            owner: { type: 'keyword' },
            creator: { type: 'keyword' },
            attributes: {
              type: 'nested',
              properties: {
                trait_type: { type: 'keyword' },
                value: { type: 'keyword' },
                display_type: { type: 'keyword' },
                max_value: { type: 'float' }
              }
            },
            price: { type: 'float' },
            last_sale_price: { type: 'float' },
            rarity_rank: { type: 'integer' },
            rarity_score: { type: 'float' },
            is_verified: { type: 'boolean' },
            is_listed: { type: 'boolean' },
            created_at: { type: 'date' },
            updated_at: { type: 'date' },
            views: { type: 'integer' },
            likes: { type: 'integer' },
            category: { type: 'keyword' },
            tags: { type: 'keyword' }
          }
        }
      },
      {
        index: `${this.ES_INDEX_PREFIX}-collections`,
        mapping: {
          properties: {
            symbol: { type: 'keyword' },
            name: {
              type: 'text',
              analyzer: 'standard',
              fields: {
                keyword: { type: 'keyword' },
                suggest: { type: 'completion' }
              }
            },
            description: { type: 'text', analyzer: 'standard' },
            image: { type: 'keyword' },
            external_url: { type: 'keyword' },
            creator: { type: 'keyword' },
            is_verified: { type: 'boolean' },
            floor_price: { type: 'float' },
            total_supply: { type: 'integer' },
            owners_count: { type: 'integer' },
            volume_24h: { type: 'float' },
            volume_7d: { type: 'float' },
            volume_30d: { type: 'float' },
            volume_all: { type: 'float' },
            created_at: { type: 'date' },
            category: { type: 'keyword' },
            tags: { type: 'keyword' }
          }
        }
      },
      {
        index: `${this.ES_INDEX_PREFIX}-users`,
        mapping: {
          properties: {
            wallet_address: { type: 'keyword' },
            username: {
              type: 'text',
              fields: {
                keyword: { type: 'keyword' },
                suggest: { type: 'completion' }
              }
            },
            display_name: { type: 'text' },
            bio: { type: 'text' },
            avatar: { type: 'keyword' },
            is_verified: { type: 'boolean' },
            is_creator: { type: 'boolean' },
            created_at: { type: 'date' },
            followers_count: { type: 'integer' },
            following_count: { type: 'integer' },
            nfts_owned: { type: 'integer' },
            nfts_created: { type: 'integer' },
            volume_traded: { type: 'float' }
          }
        }
      }
    ];

    for (const { index, mapping } of indices) {
      try {
        const exists = await this.elasticsearch.indices.exists({ index });
        
        if (!exists) {
          await this.elasticsearch.indices.create({
            index,
            body: {
              settings: {
                number_of_shards: 2,
                number_of_replicas: 1,
                analysis: {
                  analyzer: {
                    nft_analyzer: {
                      type: 'custom',
                      tokenizer: 'standard',
                      filter: ['lowercase', 'stop', 'stemmer']
                    }
                  }
                }
              },
              mappings: mapping
            }
          });
          console.log(`Created Elasticsearch index: ${index}`);
        } else {
          console.log(`Elasticsearch index already exists: ${index}`);
        }
      } catch (error) {
        console.error(`Error setting up index ${index}:`, error);
        throw error;
      }
    }
  }

  /**
   * Index existing data from MongoDB
   */
  private async indexExistingData(): Promise<void> {
    console.log('Starting to index existing data...');

    try {
      // Index NFTs
      const nfts = await NFT.find({}).lean();
      if (nfts.length > 0) {
        await this.bulkIndexNFTs(nfts);
        console.log(`Indexed ${nfts.length} NFTs`);
      }

      // Index Collections
      const collections = await Collection.find({}).lean();
      if (collections.length > 0) {
        await this.bulkIndexCollections(collections);
        console.log(`Indexed ${collections.length} collections`);
      }

      // Index Users
      const users = await User.find({}).lean();
      if (users.length > 0) {
        await this.bulkIndexUsers(users);
        console.log(`Indexed ${users.length} users`);
      }

    } catch (error) {
      console.error('Error indexing existing data:', error);
      throw error;
    }
  }

  /**
   * Bulk index NFTs
   */
  private async bulkIndexNFTs(nfts: any[]): Promise<void> {
    const body = [];
    
    for (const nft of nfts) {
      body.push({
        index: {
          _index: `${this.ES_INDEX_PREFIX}-nfts`,
          _id: nft._id.toString()
        }
      });
      
      body.push({
        mint_address: nft.mint_address,
        name: nft.name,
        description: nft.description,
        symbol: nft.symbol,
        image: nft.image,
        external_url: nft.external_url,
        collection: nft.collection,
        owner: nft.owner,
        creator: nft.creator,
        attributes: nft.attributes || [],
        price: nft.price,
        last_sale_price: nft.last_sale_price,
        rarity_rank: nft.rarity_rank,
        rarity_score: nft.rarity_score,
        is_verified: nft.is_verified || false,
        is_listed: nft.is_listed || false,
        created_at: nft.created_at,
        updated_at: nft.updated_at,
        views: nft.views || 0,
        likes: nft.likes || 0,
        category: nft.category,
        tags: nft.tags || []
      });
    }

    if (body.length > 0) {
      await this.elasticsearch.bulk({ body });
    }
  }

  /**
   * Bulk index Collections
   */
  private async bulkIndexCollections(collections: any[]): Promise<void> {
    const body = [];
    
    for (const collection of collections) {
      body.push({
        index: {
          _index: `${this.ES_INDEX_PREFIX}-collections`,
          _id: collection._id.toString()
        }
      });
      
      body.push({
        symbol: collection.symbol,
        name: collection.name,
        description: collection.description,
        image: collection.image,
        external_url: collection.external_url,
        creator: collection.creator,
        is_verified: collection.is_verified || false,
        floor_price: collection.floor_price,
        total_supply: collection.total_supply,
        owners_count: collection.owners_count,
        volume_24h: collection.volume_24h || 0,
        volume_7d: collection.volume_7d || 0,
        volume_30d: collection.volume_30d || 0,
        volume_all: collection.volume_all || 0,
        created_at: collection.created_at,
        category: collection.category,
        tags: collection.tags || []
      });
    }

    if (body.length > 0) {
      await this.elasticsearch.bulk({ body });
    }
  }

  /**
   * Bulk index Users
   */
  private async bulkIndexUsers(users: any[]): Promise<void> {
    const body = [];
    
    for (const user of users) {
      body.push({
        index: {
          _index: `${this.ES_INDEX_PREFIX}-users`,
          _id: user._id.toString()
        }
      });
      
      body.push({
        wallet_address: user.wallet_address,
        username: user.username,
        display_name: user.display_name,
        bio: user.bio,
        avatar: user.avatar,
        is_verified: user.is_verified || false,
        is_creator: user.is_creator || false,
        created_at: user.created_at,
        followers_count: user.followers?.length || 0,
        following_count: user.following?.length || 0,
        nfts_owned: user.nfts_owned || 0,
        nfts_created: user.nfts_created || 0,
        volume_traded: user.volume_traded || 0
      });
    }

    if (body.length > 0) {
      await this.elasticsearch.bulk({ body });
    }
  }

  /**
   * Search NFTs
   */
  async searchNFTs(searchQuery: SearchQuery): Promise<SearchResult> {
    const cacheKey = `${this.CACHE_PREFIX}:nft_search:${JSON.stringify(searchQuery)}`;
    
    try {
      // Check cache first
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const query = this.buildNFTSearchQuery(searchQuery);
      const response = await this.elasticsearch.search({
        index: `${this.ES_INDEX_PREFIX}-nfts`,
        body: query
      });

      const result = this.formatSearchResult(response, searchQuery.pagination);
      
      // Cache result
      await this.redis.setex(cacheKey, this.cacheConfig.searchTTL, JSON.stringify(result));
      
      return result;
    } catch (error) {
      console.error('NFT search error:', error);
      throw error;
    }
  }

  /**
   * Search Collections
   */
  async searchCollections(searchQuery: SearchQuery): Promise<SearchResult> {
    const cacheKey = `${this.CACHE_PREFIX}:collection_search:${JSON.stringify(searchQuery)}`;
    
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const query = this.buildCollectionSearchQuery(searchQuery);
      const response = await this.elasticsearch.search({
        index: `${this.ES_INDEX_PREFIX}-collections`,
        body: query
      });

      const result = this.formatSearchResult(response, searchQuery.pagination);
      
      await this.redis.setex(cacheKey, this.cacheConfig.searchTTL, JSON.stringify(result));
      
      return result;
    } catch (error) {
      console.error('Collection search error:', error);
      throw error;
    }
  }

  /**
   * Search Users
   */
  async searchUsers(searchQuery: SearchQuery): Promise<SearchResult> {
    const cacheKey = `${this.CACHE_PREFIX}:user_search:${JSON.stringify(searchQuery)}`;
    
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const query = this.buildUserSearchQuery(searchQuery);
      const response = await this.elasticsearch.search({
        index: `${this.ES_INDEX_PREFIX}-users`,
        body: query
      });

      const result = this.formatSearchResult(response, searchQuery.pagination);
      
      await this.redis.setex(cacheKey, this.cacheConfig.searchTTL, JSON.stringify(result));
      
      return result;
    } catch (error) {
      console.error('User search error:', error);
      throw error;
    }
  }

  /**
   * Build NFT search query
   */
  private buildNFTSearchQuery(searchQuery: SearchQuery): any {
    const { query, filters, sort, pagination } = searchQuery;
    const page = pagination?.page || 1;
    const limit = Math.min(pagination?.limit || 20, 100);
    const from = (page - 1) * limit;

    const esQuery: any = {
      query: {
        bool: {
          must: [],
          filter: []
        }
      },
      sort: [],
      from,
      size: limit,
      aggs: this.buildNFTAggregations()
    };

    // Text search
    if (query) {
      esQuery.query.bool.must.push({
        multi_match: {
          query,
          fields: ['name^3', 'description^2', 'symbol', 'collection'],
          type: 'best_fields',
          fuzziness: 'AUTO'
        }
      });
    } else {
      esQuery.query.bool.must.push({ match_all: {} });
    }

    // Filters
    if (filters) {
      if (filters.collection?.length) {
        esQuery.query.bool.filter.push({
          terms: { collection: filters.collection }
        });
      }

      if (filters.priceRange) {
        esQuery.query.bool.filter.push({
          range: {
            price: {
              gte: filters.priceRange.min,
              lte: filters.priceRange.max
            }
          }
        });
      }

      if (filters.attributes?.length) {
        const attributeFilters = filters.attributes.map(attr => ({
          nested: {
            path: 'attributes',
            query: {
              bool: {
                must: [
                  { term: { 'attributes.trait_type': attr.trait_type } },
                  { term: { 'attributes.value': attr.value } }
                ]
              }
            }
          }
        }));
        esQuery.query.bool.filter.push(...attributeFilters);
      }

      if (filters.owner) {
        esQuery.query.bool.filter.push({
          term: { owner: filters.owner }
        });
      }

      if (filters.creator) {
        esQuery.query.bool.filter.push({
          term: { creator: filters.creator }
        });
      }

      if (filters.verified !== undefined) {
        esQuery.query.bool.filter.push({
          term: { is_verified: filters.verified }
        });
      }

      if (filters.category?.length) {
        esQuery.query.bool.filter.push({
          terms: { category: filters.category }
        });
      }
    }

    // Sorting
    if (sort) {
      const sortOrder = sort.order === 'desc' ? 'desc' : 'asc';
      switch (sort.field) {
        case 'price':
          esQuery.sort.push({ price: { order: sortOrder } });
          break;
        case 'created_at':
          esQuery.sort.push({ created_at: { order: sortOrder } });
          break;
        case 'rarity_rank':
          esQuery.sort.push({ rarity_rank: { order: sortOrder } });
          break;
        case 'last_sale_price':
          esQuery.sort.push({ last_sale_price: { order: sortOrder } });
          break;
        case 'views':
          esQuery.sort.push({ views: { order: sortOrder } });
          break;
        default:
          esQuery.sort.push({ _score: { order: 'desc' } });
      }
    } else {
      esQuery.sort.push({ _score: { order: 'desc' } });
    }

    return esQuery;
  }

  /**
   * Build Collection search query
   */
  private buildCollectionSearchQuery(searchQuery: SearchQuery): any {
    const { query, filters, sort, pagination } = searchQuery;
    const page = pagination?.page || 1;
    const limit = Math.min(pagination?.limit || 20, 100);
    const from = (page - 1) * limit;

    const esQuery: any = {
      query: {
        bool: {
          must: [],
          filter: []
        }
      },
      sort: [],
      from,
      size: limit
    };

    if (query) {
      esQuery.query.bool.must.push({
        multi_match: {
          query,
          fields: ['name^3', 'description^2', 'symbol'],
          type: 'best_fields',
          fuzziness: 'AUTO'
        }
      });
    } else {
      esQuery.query.bool.must.push({ match_all: {} });
    }

    if (filters?.verified !== undefined) {
      esQuery.query.bool.filter.push({
        term: { is_verified: filters.verified }
      });
    }

    if (sort) {
      const sortOrder = sort.order === 'desc' ? 'desc' : 'asc';
      switch (sort.field) {
        case 'price':
          esQuery.sort.push({ floor_price: { order: sortOrder } });
          break;
        case 'created_at':
          esQuery.sort.push({ created_at: { order: sortOrder } });
          break;
        default:
          esQuery.sort.push({ _score: { order: 'desc' } });
      }
    }

    return esQuery;
  }

  /**
   * Build User search query
   */
  private buildUserSearchQuery(searchQuery: SearchQuery): any {
    const { query, pagination } = searchQuery;
    const page = pagination?.page || 1;
    const limit = Math.min(pagination?.limit || 20, 100);
    const from = (page - 1) * limit;

    const esQuery: any = {
      query: {
        bool: {
          must: []
        }
      },
      sort: [{ _score: { order: 'desc' } }],
      from,
      size: limit
    };

    if (query) {
      esQuery.query.bool.must.push({
        multi_match: {
          query,
          fields: ['username^3', 'display_name^2', 'bio'],
          type: 'best_fields',
          fuzziness: 'AUTO'
        }
      });
    } else {
      esQuery.query.bool.must.push({ match_all: {} });
    }

    return esQuery;
  }

  /**
   * Build NFT aggregations for faceted search
   */
  private buildNFTAggregations(): any {
    return {
      collections: {
        terms: {
          field: 'collection',
          size: 20
        }
      },
      attributes: {
        nested: {
          path: 'attributes'
        },
        aggs: {
          trait_types: {
            terms: {
              field: 'attributes.trait_type',
              size: 20
            },
            aggs: {
              values: {
                terms: {
                  field: 'attributes.value',
                  size: 20
                }
              }
            }
          }
        }
      },
      price_ranges: {
        range: {
          field: 'price',
          ranges: [
            { to: 1 },
            { from: 1, to: 10 },
            { from: 10, to: 100 },
            { from: 100, to: 1000 },
            { from: 1000 }
          ]
        }
      }
    };
  }

  /**
   * Format search result
   */
  private formatSearchResult(response: any, pagination?: { page: number; limit: number }): SearchResult {
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 20;
    const total = response.hits.total.value;
    const totalPages = Math.ceil(total / limit);

    const result: SearchResult = {
      items: response.hits.hits.map((hit: any) => ({
        id: hit._id,
        score: hit._score,
        ...hit._source
      })),
      total,
      page,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };

    // Add facets if available
    if (response.aggregations) {
      result.facets = this.formatFacets(response.aggregations);
    }

    return result;
  }

  /**
   * Format aggregations as facets
   */
  private formatFacets(aggs: any): any {
    const facets: any = {};

    if (aggs.collections) {
      facets.collections = aggs.collections.buckets.map((bucket: any) => ({
        name: bucket.key,
        count: bucket.doc_count
      }));
    }

    if (aggs.attributes) {
      facets.attributes = aggs.attributes.trait_types.buckets.map((bucket: any) => ({
        trait_type: bucket.key,
        values: bucket.values.buckets.map((valueBucket: any) => ({
          value: valueBucket.key,
          count: valueBucket.doc_count
        }))
      }));
    }

    if (aggs.price_ranges) {
      facets.priceRanges = aggs.price_ranges.buckets.map((bucket: any) => ({
        range: `${bucket.from || 0}-${bucket.to || '∞'}`,
        count: bucket.doc_count
      }));
    }

    return facets;
  }

  /**
   * Get autocomplete suggestions
   */
  async getAutocompleteSuggestions(query: string, type: 'nft' | 'collection' | 'user'): Promise<string[]> {
    const cacheKey = `${this.CACHE_PREFIX}:autocomplete:${type}:${query}`;
    
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const esQuery = {
        suggest: {
          autocomplete: {
            prefix: query,
            completion: {
              field: 'name.suggest',
              size: 10
            }
          }
        }
      };

      const response = await this.elasticsearch.search({
        index: `${this.ES_INDEX_PREFIX}-${type}s`,
        body: esQuery
      });

      const suggestions = response.suggest.autocomplete[0].options.map((option: any) => option.text);
      
      await this.redis.setex(cacheKey, this.cacheConfig.searchTTL, JSON.stringify(suggestions));
      
      return suggestions;
    } catch (error) {
      console.error('Autocomplete error:', error);
      return [];
    }
  }

  /**
   * Cache management methods
   */
  async cacheSet(key: string, value: any, ttl?: number): Promise<void> {
    const cacheKey = `${this.CACHE_PREFIX}:${key}`;
    const ttlToUse = ttl || this.cacheConfig.defaultTTL;
    
    await this.redis.setex(cacheKey, ttlToUse, JSON.stringify(value));
  }

  async cacheGet<T>(key: string): Promise<T | null> {
    const cacheKey = `${this.CACHE_PREFIX}:${key}`;
    const cached = await this.redis.get(cacheKey);
    
    return cached ? JSON.parse(cached) : null;
  }

  async cacheDelete(key: string): Promise<void> {
    const cacheKey = `${this.CACHE_PREFIX}:${key}`;
    await this.redis.del(cacheKey);
  }

  async cacheClear(pattern?: string): Promise<void> {
    const searchPattern = pattern ? `${this.CACHE_PREFIX}:${pattern}*` : `${this.CACHE_PREFIX}:*`;
    const keys = await this.redis.keys(searchPattern);
    
    if (keys.length > 0) {
      await this.redis.del(...keys);
      console.log(`Cleared ${keys.length} cache entries`);
    }
  }

  /**
   * Index single document
   */
  async indexDocument(type: 'nft' | 'collection' | 'user', id: string, document: any): Promise<void> {
    try {
      await this.elasticsearch.index({
        index: `${this.ES_INDEX_PREFIX}-${type}s`,
        id,
        body: document
      });
      
      console.log(`Indexed ${type} document: ${id}`);
    } catch (error) {
      console.error(`Error indexing ${type} document ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete document from index
   */
  async deleteDocument(type: 'nft' | 'collection' | 'user', id: string): Promise<void> {
    try {
      await this.elasticsearch.delete({
        index: `${this.ES_INDEX_PREFIX}-${type}s`,
        id
      });
      
      console.log(`Deleted ${type} document: ${id}`);
    } catch (error) {
      console.error(`Error deleting ${type} document ${id}:`, error);
      throw error;
    }
  }

  /**
   * Setup Redis event handlers
   */
  private setupRedisEventHandlers(): void {
    this.redis.on('connect', () => {
      console.log('Redis connected');
    });

    this.redis.on('error', (error) => {
      console.error('Redis error:', error);
      this.emit('redis_error', error);
    });

    this.redis.on('close', () => {
      console.log('Redis connection closed');
    });
  }

  /**
   * Setup Elasticsearch health check
   */
  private setupElasticsearchHealthCheck(): void {
    setInterval(async () => {
      try {
        await this.elasticsearch.ping();
      } catch (error) {
        console.error('Elasticsearch health check failed:', error);
        this.emit('elasticsearch_error', error);
      }
    }, 60000); // Check every minute
  }

  /**
   * Get service statistics
   */
  async getStats(): Promise<any> {
    try {
      const [esStats, redisInfo] = await Promise.all([
        this.elasticsearch.indices.stats({ index: `${this.ES_INDEX_PREFIX}-*` }),
        this.redis.info()
      ]);

      return {
        elasticsearch: {
          indices: esStats._all?.total?.docs?.count || 0,
          indexSizes: esStats.indices
        },
        redis: {
          connectedClients: this.redis.status,
          memoryUsage: redisInfo
        },
        cache: {
          prefix: this.CACHE_PREFIX,
          config: this.cacheConfig
        }
      };
    } catch (error) {
      console.error('Error getting search service stats:', error);
      return null;
    }
  }

  /**
   * Graceful shutdown
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down search service...');

    try {
      await this.redis.quit();
      await this.elasticsearch.close();
      console.log('Search service shutdown complete');
    } catch (error) {
      console.error('Error during search service shutdown:', error);
    }

    this.emit('shutdown');
  }
}

// Export singleton instance
let searchService: SearchService | null = null;

export const createSearchService = (
  esConfig: { node: string; auth?: { username: string; password: string } },
  redisConfig: { host: string; port: number; password?: string; db?: number },
  cacheConfig?: Partial<CacheConfig>
): SearchService => {
  if (!searchService) {
    searchService = new SearchService(esConfig, redisConfig, cacheConfig);
  }
  return searchService;
};

export const getSearchService = (): SearchService | null => {
  return searchService;
};
