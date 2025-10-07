import { z } from 'zod';

// Base Schema for common fields
const BaseSchema = z.object({
  _id: z.string().optional(),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

// NFT Attribute Schema
export const AttributeSchema = z.object({
  trait_type: z.string(),
  value: z.union([z.string(), z.number()]),
  display_type: z.string().optional(),
  max_value: z.number().optional(),
});

// NFT Creator Schema
export const CreatorSchema = z.object({
  address: z.string(),
  verified: z.boolean().default(false),
  share: z.number().min(0).max(100),
});

// NFT Properties Schema
export const PropertiesSchema = z.object({
  files: z.array(z.object({
    uri: z.string().url(),
    type: z.string(),
    cdn: z.boolean().optional(),
  })),
  category: z.string().optional(),
});

// NFT Collection Info Schema
export const CollectionInfoSchema = z.object({
  name: z.string(),
  family: z.string(),
  verified: z.boolean().default(false),
});

// NFT Model Schema
export const NFTSchema = BaseSchema.extend({
  mintAddress: z.string(),
  name: z.string().min(1).max(32),
  symbol: z.string().min(1).max(10),
  description: z.string().max(500).optional(),
  image: z.string().url(),
  metadataUri: z.string().url(),
  attributes: z.array(AttributeSchema).default([]),
  collection: CollectionInfoSchema.optional(),
  creators: z.array(CreatorSchema).default([]),
  properties: PropertiesSchema.optional(),
  royalty: z.number().min(0).max(10000).default(500), // basis points
  supply: z.string().default('1'),
  owner: z.string().optional(),
  updateAuthority: z.string(),
  price: z.number().positive().optional(),
  listed: z.boolean().default(false),
  listedAt: z.date().optional(),
  lastSalePrice: z.number().positive().optional(),
  lastSaleAt: z.date().optional(),
  verified: z.boolean().default(false),
  frozen: z.boolean().default(false),
  burned: z.boolean().default(false),
  // Analytics
  views: z.number().default(0),
  favorites: z.number().default(0),
  // External metadata
  externalUrl: z.string().url().optional(),
  animationUrl: z.string().url().optional(),
  youtubeUrl: z.string().url().optional(),
});

// Collection Model Schema
export const CollectionSchema = BaseSchema.extend({
  name: z.string().min(1).max(50),
  symbol: z.string().min(1).max(10),
  description: z.string().max(1000).optional(),
  image: z.string().url().optional(),
  bannerImage: z.string().url().optional(),
  family: z.string(),
  verified: z.boolean().default(false),
  featured: z.boolean().default(false),
  // Statistics
  floorPrice: z.number().positive().optional(),
  totalVolume: z.number().default(0),
  totalSales: z.number().default(0),
  itemCount: z.number().default(0),
  ownerCount: z.number().default(0),
  listedCount: z.number().default(0),
  // Social links
  website: z.string().url().optional(),
  twitter: z.string().optional(),
  discord: z.string().optional(),
  // Creator info
  creator: z.string().optional(),
  royalty: z.number().min(0).max(1000).default(50), // basis points
  // Categories and tags
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

// User Model Schema
export const UserSchema = BaseSchema.extend({
  walletAddress: z.string(),
  username: z.string().min(3).max(20).optional(),
  email: z.string().email().optional(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  verified: z.boolean().default(false),
  // Social links
  twitter: z.string().optional(),
  discord: z.string().optional(),
  website: z.string().url().optional(),
  // Statistics
  totalVolume: z.number().default(0),
  totalSales: z.number().default(0),
  totalPurchases: z.number().default(0),
  nftsOwned: z.number().default(0),
  nftsCreated: z.number().default(0),
  // Preferences
  emailNotifications: z.boolean().default(true),
  pushNotifications: z.boolean().default(true),
  publicProfile: z.boolean().default(true),
  // Activity tracking
  lastLoginAt: z.date().optional(),
  lastActivityAt: z.date().optional(),
});

// Listing Model Schema
export const ListingSchema = BaseSchema.extend({
  id: z.string(),
  mintAddress: z.string(),
  seller: z.string(),
  price: z.number().positive(),
  originalPrice: z.number().positive().optional(),
  currency: z.string().default('SOL'),
  status: z.enum(['active', 'sold', 'cancelled', 'expired']).default('active'),
  duration: z.number().positive().optional(), // in seconds
  expiresAt: z.date().optional(),
  soldAt: z.date().optional(),
  soldTo: z.string().optional(),
  salePrice: z.number().positive().optional(),
  signature: z.string().optional(),
  // Market conditions
  marketplaceFee: z.number().default(250), // basis points
  royaltyFee: z.number().default(0), // basis points
  // Visibility
  featured: z.boolean().default(false),
  hidden: z.boolean().default(false),
});

// Auction Model Schema
export const AuctionSchema = BaseSchema.extend({
  id: z.string(),
  mintAddress: z.string(),
  seller: z.string(),
  startingBid: z.number().positive(),
  currentBid: z.number().positive(),
  buyNowPrice: z.number().positive().optional(),
  reservePrice: z.number().positive().optional(),
  status: z.enum(['active', 'ended', 'cancelled']).default('active'),
  duration: z.number().positive(), // in seconds
  endsAt: z.date(),
  endedAt: z.date().optional(),
  winner: z.string().optional(),
  winningBid: z.number().positive().optional(),
  totalBids: z.number().default(0),
  signature: z.string().optional(),
  // Market conditions
  marketplaceFee: z.number().default(250), // basis points
  royaltyFee: z.number().default(0), // basis points
});

// Bid Model Schema
export const BidSchema = BaseSchema.extend({
  id: z.string(),
  auctionId: z.string(),
  bidder: z.string(),
  amount: z.number().positive(),
  signature: z.string(),
  status: z.enum(['active', 'outbid', 'withdrawn', 'won']).default('active'),
  autoWithdraw: z.boolean().default(true),
});

// Bundle Model Schema
export const BundleSchema = BaseSchema.extend({
  id: z.string(),
  name: z.string().min(1).max(50),
  description: z.string().max(500).optional(),
  mintAddresses: z.array(z.string()).min(2).max(10),
  seller: z.string(),
  price: z.number().positive(),
  status: z.enum(['active', 'sold', 'cancelled']).default('active'),
  soldAt: z.date().optional(),
  soldTo: z.string().optional(),
  signature: z.string().optional(),
  // Bundle metadata
  totalFloorPrice: z.number().positive().optional(),
  discount: z.number().min(0).max(100).optional(), // percentage
});

// Transaction Model Schema
export const TransactionSchema = BaseSchema.extend({
  signature: z.string(),
  type: z.enum([
    'mint',
    'transfer',
    'sale',
    'auction_bid',
    'auction_win',
    'bundle_sale',
    'listing',
    'cancel_listing',
    'cancel_auction'
  ]),
  status: z.enum(['pending', 'confirmed', 'failed']).default('pending'),
  // Transaction details
  mintAddress: z.string().optional(),
  bundleId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  amount: z.number().positive().optional(),
  currency: z.string().default('SOL'),
  // Blockchain details
  blockHeight: z.number().optional(),
  slot: z.number().optional(),
  confirmations: z.number().default(0),
  // Fees
  marketplaceFee: z.number().optional(),
  royaltyFee: z.number().optional(),
  networkFee: z.number().optional(),
  // Context
  listingId: z.string().optional(),
  auctionId: z.string().optional(),
  // Timestamps
  confirmedAt: z.date().optional(),
  failedAt: z.date().optional(),
});

// Activity Model Schema (for activity feed)
export const ActivitySchema = BaseSchema.extend({
  id: z.string(),
  type: z.enum([
    'mint',
    'list',
    'delist',
    'sale',
    'transfer',
    'bid',
    'auction_created',
    'auction_ended',
    'bundle_created',
    'collection_created'
  ]),
  user: z.string(),
  mintAddress: z.string().optional(),
  collectionSymbol: z.string().optional(),
  amount: z.number().optional(),
  currency: z.string().default('SOL'),
  signature: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

// Notification Model Schema
export const NotificationSchema = BaseSchema.extend({
  id: z.string(),
  userId: z.string(),
  type: z.enum([
    'sale',
    'purchase',
    'bid_received',
    'bid_outbid',
    'auction_won',
    'auction_ended',
    'listing_expired',
    'price_change',
    'collection_update'
  ]),
  title: z.string(),
  message: z.string(),
  read: z.boolean().default(false),
  data: z.record(z.any()).optional(),
  expiresAt: z.date().optional(),
});

// Analytics Model Schema
export const AnalyticsSchema = BaseSchema.extend({
  type: z.enum(['daily', 'hourly', 'collection', 'user']),
  date: z.date(),
  collection: z.string().optional(),
  user: z.string().optional(),
  // Metrics
  volume: z.number().default(0),
  sales: z.number().default(0),
  listings: z.number().default(0),
  users: z.number().default(0),
  averagePrice: z.number().optional(),
  floorPrice: z.number().optional(),
  uniqueBuyers: z.number().default(0),
  uniqueSellers: z.number().default(0),
});

// Export types
export type NFT = z.infer<typeof NFTSchema>;
export type Collection = z.infer<typeof CollectionSchema>;
export type User = z.infer<typeof UserSchema>;
export type Listing = z.infer<typeof ListingSchema>;
export type Auction = z.infer<typeof AuctionSchema>;
export type Bid = z.infer<typeof BidSchema>;
export type Bundle = z.infer<typeof BundleSchema>;
export type Transaction = z.infer<typeof TransactionSchema>;
export type Activity = z.infer<typeof ActivitySchema>;
export type Notification = z.infer<typeof NotificationSchema>;
export type Analytics = z.infer<typeof AnalyticsSchema>;
export type Attribute = z.infer<typeof AttributeSchema>;
export type Creator = z.infer<typeof CreatorSchema>;

// Collection names (for MongoDB)
export const COLLECTIONS = {
  NFTS: 'nfts',
  COLLECTIONS: 'collections',
  USERS: 'users',
  LISTINGS: 'listings',
  AUCTIONS: 'auctions',
  BIDS: 'bids',
  BUNDLES: 'bundles',
  TRANSACTIONS: 'transactions',
  ACTIVITIES: 'activities',
  NOTIFICATIONS: 'notifications',
  ANALYTICS: 'analytics',
} as const;
