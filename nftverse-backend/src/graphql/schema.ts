import { makeExecutableSchema } from '@graphql-tools/schema';
import { resolvers } from './resolvers';

// GraphQL Type Definitions
const typeDefs = `
  # Scalar Types
  scalar Date
  scalar JSON

  # Core Types
  type NFT {
    id: ID!
    mintAddress: String!
    name: String!
    symbol: String!
    description: String
    image: String!
    metadataUri: String!
    attributes: [Attribute!]!
    collection: Collection
    creators: [Creator!]!
    royalty: Int!
    supply: String!
    owner: String
    updateAuthority: String!
    price: Float
    listed: Boolean!
    listedAt: Date
    createdAt: Date!
    updatedAt: Date!
  }

  type Attribute {
    trait_type: String!
    value: String!
    display_type: String
    max_value: Float
  }

  type Creator {
    address: String!
    verified: Boolean!
    share: Int!
  }

  type Collection {
    id: ID!
    name: String!
    symbol: String!
    description: String
    image: String
    family: String!
    verified: Boolean!
    floorPrice: Float
    totalVolume: Float
    itemCount: Int!
    createdAt: Date!
    updatedAt: Date!
  }

  type User {
    id: ID!
    walletAddress: String!
    username: String
    email: String
    avatar: String
    verified: Boolean!
    nftsOwned: [NFT!]!
    nftsCreated: [NFT!]!
    collections: [Collection!]!
    totalVolume: Float!
    createdAt: Date!
    updatedAt: Date!
  }

  type Listing {
    id: ID!
    nft: NFT!
    seller: User!
    price: Float!
    currency: String!
    status: ListingStatus!
    duration: Int
    createdAt: Date!
    expiresAt: Date
    soldAt: Date
    buyer: User
  }

  type Auction {
    id: ID!
    nft: NFT!
    seller: User!
    startingBid: Float!
    currentBid: Float!
    buyNowPrice: Float
    status: AuctionStatus!
    duration: Int!
    bids: [Bid!]!
    createdAt: Date!
    endsAt: Date!
    endedAt: Date
    winner: User
  }

  type Bid {
    id: ID!
    auction: Auction!
    bidder: User!
    amount: Float!
    signature: String!
    createdAt: Date!
  }

  type Bundle {
    id: ID!
    name: String!
    description: String
    nfts: [NFT!]!
    seller: User!
    price: Float!
    status: BundleStatus!
    createdAt: Date!
    updatedAt: Date!
  }

  type Transaction {
    id: ID!
    signature: String!
    type: TransactionType!
    nft: NFT
    bundle: Bundle
    from: User
    to: User
    amount: Float
    currency: String!
    status: TransactionStatus!
    blockHeight: Int
    slot: Int
    createdAt: Date!
    confirmedAt: Date
  }

  # Enums
  enum ListingStatus {
    ACTIVE
    SOLD
    CANCELLED
    EXPIRED
  }

  enum AuctionStatus {
    ACTIVE
    ENDED
    CANCELLED
  }

  enum BundleStatus {
    ACTIVE
    SOLD
    CANCELLED
  }

  enum TransactionType {
    MINT
    TRANSFER
    SALE
    AUCTION_BID
    AUCTION_WIN
    BUNDLE_SALE
    LISTING
  }

  enum TransactionStatus {
    PENDING
    CONFIRMED
    FAILED
  }

  enum SortOrder {
    ASC
    DESC
  }

  enum NFTSortBy {
    CREATED_AT
    UPDATED_AT
    PRICE
    NAME
    RARITY
  }

  # Input Types
  input NFTFilter {
    collection: String
    owner: String
    creator: String
    priceMin: Float
    priceMax: Float
    attributes: [AttributeFilter!]
    listed: Boolean
  }

  input AttributeFilter {
    trait_type: String!
    value: String!
  }

  input PaginationInput {
    page: Int = 1
    limit: Int = 20
  }

  input SortInput {
    field: NFTSortBy = CREATED_AT
    order: SortOrder = DESC
  }

  # Response Types
  type NFTConnection {
    nodes: [NFT!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type CollectionConnection {
    nodes: [Collection!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type ListingConnection {
    nodes: [Listing!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type AuctionConnection {
    nodes: [Auction!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type TransactionConnection {
    nodes: [Transaction!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    startCursor: String
    endCursor: String
    page: Int!
    totalPages: Int!
  }

  # Analytics Types
  type MarketStats {
    totalVolume: Float!
    totalSales: Int!
    averagePrice: Float!
    floorPrice: Float!
    uniqueHolders: Int!
    listedCount: Int!
  }

  type CollectionStats {
    collection: Collection!
    stats: MarketStats!
    priceHistory: [PricePoint!]!
    volumeHistory: [VolumePoint!]!
  }

  type PricePoint {
    timestamp: Date!
    price: Float!
  }

  type VolumePoint {
    timestamp: Date!
    volume: Float!
    sales: Int!
  }

  # Query Type
  type Query {
    # NFT Queries
    nft(mintAddress: String!): NFT
    nfts(
      filter: NFTFilter
      pagination: PaginationInput
      sort: SortInput
    ): NFTConnection!
    
    # Collection Queries
    collection(symbol: String!): Collection
    collections(
      pagination: PaginationInput
      featured: Boolean
    ): CollectionConnection!
    
    # User Queries
    user(walletAddress: String!): User
    userNFTs(
      walletAddress: String!
      filter: NFTFilter
      pagination: PaginationInput
      sort: SortInput
    ): NFTConnection!
    
    # Marketplace Queries
    listings(
      filter: NFTFilter
      pagination: PaginationInput
      sort: SortInput
    ): ListingConnection!
    
    auctions(
      active: Boolean
      pagination: PaginationInput
    ): AuctionConnection!
    
    # Transaction Queries
    transactions(
      walletAddress: String
      nft: String
      type: TransactionType
      pagination: PaginationInput
    ): TransactionConnection!
    
    # Analytics Queries
    marketStats(
      collection: String
      timeframe: String = "24h"
    ): MarketStats!
    
    collectionStats(
      symbol: String!
      timeframe: String = "7d"
    ): CollectionStats!
    
    # Search
    search(
      query: String!
      type: String
      pagination: PaginationInput
    ): JSON!
  }

  # Mutation Type
  type Mutation {
    # NFT Operations
    mintNFT(input: MintNFTInput!): MintNFTResponse!
    transferNFT(input: TransferNFTInput!): TransferNFTResponse!
    
    # Marketplace Operations
    createListing(input: CreateListingInput!): CreateListingResponse!
    cancelListing(listingId: ID!): CancelListingResponse!
    buyNFT(listingId: ID!): BuyNFTResponse!
    
    # Auction Operations
    createAuction(input: CreateAuctionInput!): CreateAuctionResponse!
    placeBid(input: PlaceBidInput!): PlaceBidResponse!
    endAuction(auctionId: ID!): EndAuctionResponse!
    
    # Bundle Operations
    createBundle(input: CreateBundleInput!): CreateBundleResponse!
    buyBundle(bundleId: ID!): BuyBundleResponse!
    
    # User Operations
    updateProfile(input: UpdateProfileInput!): UpdateProfileResponse!
  }

  # Subscription Type
  type Subscription {
    # Real-time updates
    nftUpdated(mintAddress: String!): NFT!
    listingUpdated(listingId: ID!): Listing!
    auctionUpdated(auctionId: ID!): Auction!
    bidPlaced(auctionId: ID!): Bid!
    
    # Market updates
    marketStatsUpdated(collection: String): MarketStats!
    priceUpdated(collection: String): Float!
  }

  # Mutation Input Types and Responses would be defined here
  # (Simplified for brevity - would include all necessary inputs and responses)
  
  input MintNFTInput {
    name: String!
    symbol: String!
    description: String
    image: String!
    attributes: [AttributeInput!]
    collection: String
    royalty: Int
    recipient: String!
  }

  input AttributeInput {
    trait_type: String!
    value: String!
    display_type: String
  }

  input CreateListingInput {
    mintAddress: String!
    price: Float!
    duration: Int
  }

  input CreateAuctionInput {
    mintAddress: String!
    startingBid: Float!
    duration: Int!
    buyNowPrice: Float
  }

  input CreateBundleInput {
    name: String!
    description: String
    mintAddresses: [String!]!
    price: Float!
  }

  input TransferNFTInput {
    mintAddress: String!
    recipient: String!
  }

  input PlaceBidInput {
    auctionId: ID!
    amount: Float!
  }

  input UpdateProfileInput {
    username: String
    email: String
    avatar: String
  }

  # Response Types
  type MintNFTResponse {
    success: Boolean!
    nft: NFT
    signature: String
    error: String
  }

  type TransferNFTResponse {
    success: Boolean!
    signature: String
    error: String
  }

  type CreateListingResponse {
    success: Boolean!
    listing: Listing
    error: String
  }

  type CancelListingResponse {
    success: Boolean!
    error: String
  }

  type BuyNFTResponse {
    success: Boolean!
    transaction: Transaction
    error: String
  }

  type CreateAuctionResponse {
    success: Boolean!
    auction: Auction
    error: String
  }

  type PlaceBidResponse {
    success: Boolean!
    bid: Bid
    error: String
  }

  type EndAuctionResponse {
    success: Boolean!
    auction: Auction
    error: String
  }

  type CreateBundleResponse {
    success: Boolean!
    bundle: Bundle
    error: String
  }

  type BuyBundleResponse {
    success: Boolean!
    transaction: Transaction
    error: String
  }

  type UpdateProfileResponse {
    success: Boolean!
    user: User
    error: String
  }
`;

// Create executable schema
export const graphqlSchema = makeExecutableSchema({
  typeDefs,
  resolvers,
});

export default graphqlSchema;
