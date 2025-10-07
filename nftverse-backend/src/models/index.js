"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLLECTIONS = exports.AnalyticsSchema = exports.NotificationSchema = exports.ActivitySchema = exports.TransactionSchema = exports.BundleSchema = exports.BidSchema = exports.AuctionSchema = exports.ListingSchema = exports.UserSchema = exports.CollectionSchema = exports.NFTSchema = exports.CollectionInfoSchema = exports.PropertiesSchema = exports.CreatorSchema = exports.AttributeSchema = void 0;
var zod_1 = require("zod");
// Base Schema for common fields
var BaseSchema = zod_1.z.object({
    _id: zod_1.z.string().optional(),
    createdAt: zod_1.z.date().default(function () { return new Date(); }),
    updatedAt: zod_1.z.date().default(function () { return new Date(); }),
});
// NFT Attribute Schema
exports.AttributeSchema = zod_1.z.object({
    trait_type: zod_1.z.string(),
    value: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]),
    display_type: zod_1.z.string().optional(),
    max_value: zod_1.z.number().optional(),
});
// NFT Creator Schema
exports.CreatorSchema = zod_1.z.object({
    address: zod_1.z.string(),
    verified: zod_1.z.boolean().default(false),
    share: zod_1.z.number().min(0).max(100),
});
// NFT Properties Schema
exports.PropertiesSchema = zod_1.z.object({
    files: zod_1.z.array(zod_1.z.object({
        uri: zod_1.z.string().url(),
        type: zod_1.z.string(),
        cdn: zod_1.z.boolean().optional(),
    })),
    category: zod_1.z.string().optional(),
});
// NFT Collection Info Schema
exports.CollectionInfoSchema = zod_1.z.object({
    name: zod_1.z.string(),
    family: zod_1.z.string(),
    verified: zod_1.z.boolean().default(false),
});
// NFT Model Schema
exports.NFTSchema = BaseSchema.extend({
    mintAddress: zod_1.z.string(),
    name: zod_1.z.string().min(1).max(32),
    symbol: zod_1.z.string().min(1).max(10),
    description: zod_1.z.string().max(500).optional(),
    image: zod_1.z.string().url(),
    metadataUri: zod_1.z.string().url(),
    attributes: zod_1.z.array(exports.AttributeSchema).default([]),
    collection: exports.CollectionInfoSchema.optional(),
    creators: zod_1.z.array(exports.CreatorSchema).default([]),
    properties: exports.PropertiesSchema.optional(),
    royalty: zod_1.z.number().min(0).max(10000).default(500), // basis points
    supply: zod_1.z.string().default('1'),
    owner: zod_1.z.string().optional(),
    updateAuthority: zod_1.z.string(),
    price: zod_1.z.number().positive().optional(),
    listed: zod_1.z.boolean().default(false),
    listedAt: zod_1.z.date().optional(),
    lastSalePrice: zod_1.z.number().positive().optional(),
    lastSaleAt: zod_1.z.date().optional(),
    verified: zod_1.z.boolean().default(false),
    frozen: zod_1.z.boolean().default(false),
    burned: zod_1.z.boolean().default(false),
    // Analytics
    views: zod_1.z.number().default(0),
    favorites: zod_1.z.number().default(0),
    // External metadata
    externalUrl: zod_1.z.string().url().optional(),
    animationUrl: zod_1.z.string().url().optional(),
    youtubeUrl: zod_1.z.string().url().optional(),
});
// Collection Model Schema
exports.CollectionSchema = BaseSchema.extend({
    name: zod_1.z.string().min(1).max(50),
    symbol: zod_1.z.string().min(1).max(10),
    description: zod_1.z.string().max(1000).optional(),
    image: zod_1.z.string().url().optional(),
    bannerImage: zod_1.z.string().url().optional(),
    family: zod_1.z.string(),
    verified: zod_1.z.boolean().default(false),
    featured: zod_1.z.boolean().default(false),
    // Statistics
    floorPrice: zod_1.z.number().positive().optional(),
    totalVolume: zod_1.z.number().default(0),
    totalSales: zod_1.z.number().default(0),
    itemCount: zod_1.z.number().default(0),
    ownerCount: zod_1.z.number().default(0),
    listedCount: zod_1.z.number().default(0),
    // Social links
    website: zod_1.z.string().url().optional(),
    twitter: zod_1.z.string().optional(),
    discord: zod_1.z.string().optional(),
    // Creator info
    creator: zod_1.z.string().optional(),
    royalty: zod_1.z.number().min(0).max(1000).default(50), // basis points
    // Categories and tags
    category: zod_1.z.string().optional(),
    tags: zod_1.z.array(zod_1.z.string()).default([]),
});
// User Model Schema
exports.UserSchema = BaseSchema.extend({
    walletAddress: zod_1.z.string(),
    username: zod_1.z.string().min(3).max(20).optional(),
    email: zod_1.z.string().email().optional(),
    avatar: zod_1.z.string().url().optional(),
    bio: zod_1.z.string().max(500).optional(),
    verified: zod_1.z.boolean().default(false),
    // Social links
    twitter: zod_1.z.string().optional(),
    discord: zod_1.z.string().optional(),
    website: zod_1.z.string().url().optional(),
    // Statistics
    totalVolume: zod_1.z.number().default(0),
    totalSales: zod_1.z.number().default(0),
    totalPurchases: zod_1.z.number().default(0),
    nftsOwned: zod_1.z.number().default(0),
    nftsCreated: zod_1.z.number().default(0),
    // Preferences
    emailNotifications: zod_1.z.boolean().default(true),
    pushNotifications: zod_1.z.boolean().default(true),
    publicProfile: zod_1.z.boolean().default(true),
    // Activity tracking
    lastLoginAt: zod_1.z.date().optional(),
    lastActivityAt: zod_1.z.date().optional(),
});
// Listing Model Schema
exports.ListingSchema = BaseSchema.extend({
    id: zod_1.z.string(),
    mintAddress: zod_1.z.string(),
    seller: zod_1.z.string(),
    price: zod_1.z.number().positive(),
    originalPrice: zod_1.z.number().positive().optional(),
    currency: zod_1.z.string().default('SOL'),
    status: zod_1.z.enum(['active', 'sold', 'cancelled', 'expired']).default('active'),
    duration: zod_1.z.number().positive().optional(), // in seconds
    expiresAt: zod_1.z.date().optional(),
    soldAt: zod_1.z.date().optional(),
    soldTo: zod_1.z.string().optional(),
    salePrice: zod_1.z.number().positive().optional(),
    signature: zod_1.z.string().optional(),
    // Market conditions
    marketplaceFee: zod_1.z.number().default(250), // basis points
    royaltyFee: zod_1.z.number().default(0), // basis points
    // Visibility
    featured: zod_1.z.boolean().default(false),
    hidden: zod_1.z.boolean().default(false),
});
// Auction Model Schema
exports.AuctionSchema = BaseSchema.extend({
    id: zod_1.z.string(),
    mintAddress: zod_1.z.string(),
    seller: zod_1.z.string(),
    startingBid: zod_1.z.number().positive(),
    currentBid: zod_1.z.number().positive(),
    buyNowPrice: zod_1.z.number().positive().optional(),
    reservePrice: zod_1.z.number().positive().optional(),
    status: zod_1.z.enum(['active', 'ended', 'cancelled']).default('active'),
    duration: zod_1.z.number().positive(), // in seconds
    endsAt: zod_1.z.date(),
    endedAt: zod_1.z.date().optional(),
    winner: zod_1.z.string().optional(),
    winningBid: zod_1.z.number().positive().optional(),
    totalBids: zod_1.z.number().default(0),
    signature: zod_1.z.string().optional(),
    // Market conditions
    marketplaceFee: zod_1.z.number().default(250), // basis points
    royaltyFee: zod_1.z.number().default(0), // basis points
});
// Bid Model Schema
exports.BidSchema = BaseSchema.extend({
    id: zod_1.z.string(),
    auctionId: zod_1.z.string(),
    bidder: zod_1.z.string(),
    amount: zod_1.z.number().positive(),
    signature: zod_1.z.string(),
    status: zod_1.z.enum(['active', 'outbid', 'withdrawn', 'won']).default('active'),
    autoWithdraw: zod_1.z.boolean().default(true),
});
// Bundle Model Schema
exports.BundleSchema = BaseSchema.extend({
    id: zod_1.z.string(),
    name: zod_1.z.string().min(1).max(50),
    description: zod_1.z.string().max(500).optional(),
    mintAddresses: zod_1.z.array(zod_1.z.string()).min(2).max(10),
    seller: zod_1.z.string(),
    price: zod_1.z.number().positive(),
    status: zod_1.z.enum(['active', 'sold', 'cancelled']).default('active'),
    soldAt: zod_1.z.date().optional(),
    soldTo: zod_1.z.string().optional(),
    signature: zod_1.z.string().optional(),
    // Bundle metadata
    totalFloorPrice: zod_1.z.number().positive().optional(),
    discount: zod_1.z.number().min(0).max(100).optional(), // percentage
});
// Transaction Model Schema
exports.TransactionSchema = BaseSchema.extend({
    signature: zod_1.z.string(),
    type: zod_1.z.enum([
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
    status: zod_1.z.enum(['pending', 'confirmed', 'failed']).default('pending'),
    // Transaction details
    mintAddress: zod_1.z.string().optional(),
    bundleId: zod_1.z.string().optional(),
    from: zod_1.z.string().optional(),
    to: zod_1.z.string().optional(),
    amount: zod_1.z.number().positive().optional(),
    currency: zod_1.z.string().default('SOL'),
    // Blockchain details
    blockHeight: zod_1.z.number().optional(),
    slot: zod_1.z.number().optional(),
    confirmations: zod_1.z.number().default(0),
    // Fees
    marketplaceFee: zod_1.z.number().optional(),
    royaltyFee: zod_1.z.number().optional(),
    networkFee: zod_1.z.number().optional(),
    // Context
    listingId: zod_1.z.string().optional(),
    auctionId: zod_1.z.string().optional(),
    // Timestamps
    confirmedAt: zod_1.z.date().optional(),
    failedAt: zod_1.z.date().optional(),
});
// Activity Model Schema (for activity feed)
exports.ActivitySchema = BaseSchema.extend({
    id: zod_1.z.string(),
    type: zod_1.z.enum([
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
    user: zod_1.z.string(),
    mintAddress: zod_1.z.string().optional(),
    collectionSymbol: zod_1.z.string().optional(),
    amount: zod_1.z.number().optional(),
    currency: zod_1.z.string().default('SOL'),
    signature: zod_1.z.string().optional(),
    metadata: zod_1.z.record(zod_1.z.any()).optional(),
});
// Notification Model Schema
exports.NotificationSchema = BaseSchema.extend({
    id: zod_1.z.string(),
    userId: zod_1.z.string(),
    type: zod_1.z.enum([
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
    title: zod_1.z.string(),
    message: zod_1.z.string(),
    read: zod_1.z.boolean().default(false),
    data: zod_1.z.record(zod_1.z.any()).optional(),
    expiresAt: zod_1.z.date().optional(),
});
// Analytics Model Schema
exports.AnalyticsSchema = BaseSchema.extend({
    type: zod_1.z.enum(['daily', 'hourly', 'collection', 'user']),
    date: zod_1.z.date(),
    collection: zod_1.z.string().optional(),
    user: zod_1.z.string().optional(),
    // Metrics
    volume: zod_1.z.number().default(0),
    sales: zod_1.z.number().default(0),
    listings: zod_1.z.number().default(0),
    users: zod_1.z.number().default(0),
    averagePrice: zod_1.z.number().optional(),
    floorPrice: zod_1.z.number().optional(),
    uniqueBuyers: zod_1.z.number().default(0),
    uniqueSellers: zod_1.z.number().default(0),
});
// Collection names (for MongoDB)
exports.COLLECTIONS = {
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
};
