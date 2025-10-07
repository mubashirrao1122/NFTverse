import mongoose, { Schema, Document } from 'mongoose';

// User Schema
export interface IUser extends Document {
  public_key: string;
  username?: string;
  bio?: string;
  avatar_uri?: string;
  twitter_handle?: string;
  discord_handle?: string;
  verified: boolean;
  created_at: Date;
  updated_at: Date;
  total_volume: number;
  total_sales: number;
  following: string[];
  followers: string[];
}

const UserSchema = new Schema<IUser>({
  public_key: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        // Validate Solana public key format (base58, 32-44 chars)
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      },
      message: 'Invalid Solana public key format'
    }
  },
  username: {
    type: String,
    unique: true,
    sparse: true,
    minlength: 3,
    maxlength: 20,
    match: /^[a-zA-Z0-9_]+$/
  },
  bio: {
    type: String,
    maxlength: 500
  },
  avatar_uri: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || /^https?:\/\//.test(v) || /^ar:\/\//.test(v);
      },
      message: 'Invalid URI format'
    }
  },
  twitter_handle: {
    type: String,
    match: /^@?[A-Za-z0-9_]{1,15}$/
  },
  discord_handle: {
    type: String,
    match: /^.{3,32}#[0-9]{4}$/
  },
  verified: {
    type: Boolean,
    default: false
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  },
  total_volume: {
    type: Number,
    default: 0,
    min: 0
  },
  total_sales: {
    type: Number,
    default: 0,
    min: 0
  },
  following: [{
    type: String,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  }],
  followers: [{
    type: String,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  }]
});

// NFT Schema
export interface INFT extends Document {
  mint_address: string;
  metadata_uri: string;
  owner: string;
  collection?: string;
  name: string;
  description?: string;
  image: string;
  attributes: Array<{
    trait_type: string;
    value: string | number;
    rarity?: number;
  }>;
  creators: Array<{
    address: string;
    verified: boolean;
    share: number;
  }>;
  symbol?: string;
  seller_fee_basis_points: number;
  external_url?: string;
  animation_url?: string;
  is_mutable: boolean;
  is_compressed: boolean;
  tree_address?: string;
  leaf_index?: number;
  created_at: Date;
  updated_at: Date;
  last_sale_price?: number;
  last_sale_date?: Date;
  total_volume: number;
  view_count: number;
  like_count: number;
  rarity_rank?: number;
  rarity_score?: number;
}

const NFTSchema = new Schema<INFT>({
  mint_address: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      },
      message: 'Invalid mint address format'
    }
  },
  metadata_uri: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return /^https?:\/\//.test(v) || /^ar:\/\//.test(v);
      },
      message: 'Invalid metadata URI format'
    }
  },
  owner: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  collection: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  name: {
    type: String,
    required: true,
    maxlength: 200,
    index: 'text'
  },
  description: {
    type: String,
    maxlength: 2000,
    index: 'text'
  },
  image: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return /^https?:\/\//.test(v) || /^ar:\/\//.test(v);
      }
    }
  },
  attributes: [{
    trait_type: {
      type: String,
      required: true,
      maxlength: 100
    },
    value: {
      type: Schema.Types.Mixed,
      required: true
    },
    rarity: {
      type: Number,
      min: 0,
      max: 100
    }
  }],
  creators: [{
    address: {
      type: String,
      required: true,
      validate: {
        validator: function(v: string) {
          return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
        }
      }
    },
    verified: {
      type: Boolean,
      default: false
    },
    share: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    }
  }],
  symbol: {
    type: String,
    maxlength: 10
  },
  seller_fee_basis_points: {
    type: Number,
    default: 0,
    min: 0,
    max: 10000
  },
  external_url: String,
  animation_url: String,
  is_mutable: {
    type: Boolean,
    default: true
  },
  is_compressed: {
    type: Boolean,
    default: false
  },
  tree_address: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  leaf_index: {
    type: Number,
    min: 0
  },
  created_at: {
    type: Date,
    default: Date.now,
    index: true
  },
  updated_at: {
    type: Date,
    default: Date.now
  },
  last_sale_price: {
    type: Number,
    min: 0
  },
  last_sale_date: Date,
  total_volume: {
    type: Number,
    default: 0,
    min: 0
  },
  view_count: {
    type: Number,
    default: 0,
    min: 0
  },
  like_count: {
    type: Number,
    default: 0,
    min: 0
  },
  rarity_rank: {
    type: Number,
    min: 1
  },
  rarity_score: {
    type: Number,
    min: 0
  }
});

// Listing Schema
export interface IListing extends Document {
  mint_address: string;
  seller: string;
  price: number;
  currency: 'SOL' | 'USDC';
  marketplace: string;
  listing_type: 'fixed_price' | 'auction';
  auction_details?: {
    start_time: Date;
    end_time: Date;
    reserve_price?: number;
    current_bid?: number;
    highest_bidder?: string;
    bid_count: number;
    auto_extend: boolean;
    extension_time: number;
  };
  active: boolean;
  created_at: Date;
  updated_at: Date;
  expires_at?: Date;
  transaction_signature?: string;
  royalty_paid: boolean;
  fees: Array<{
    recipient: string;
    amount: number;
    type: 'marketplace' | 'royalty' | 'protocol';
  }>;
}

const ListingSchema = new Schema<IListing>({
  mint_address: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  seller: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    index: true
  },
  currency: {
    type: String,
    enum: ['SOL', 'USDC'],
    default: 'SOL'
  },
  marketplace: {
    type: String,
    required: true,
    enum: ['nftverse', 'magic_eden', 'solanart', 'opensea'],
    default: 'nftverse'
  },
  listing_type: {
    type: String,
    enum: ['fixed_price', 'auction'],
    required: true,
    default: 'fixed_price'
  },
  auction_details: {
    start_time: Date,
    end_time: Date,
    reserve_price: {
      type: Number,
      min: 0
    },
    current_bid: {
      type: Number,
      min: 0,
      default: 0
    },
    highest_bidder: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
        }
      }
    },
    bid_count: {
      type: Number,
      default: 0,
      min: 0
    },
    auto_extend: {
      type: Boolean,
      default: false
    },
    extension_time: {
      type: Number,
      default: 10 * 60 * 1000 // 10 minutes in ms
    }
  },
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  created_at: {
    type: Date,
    default: Date.now,
    index: true
  },
  updated_at: {
    type: Date,
    default: Date.now
  },
  expires_at: {
    type: Date,
    index: true
  },
  transaction_signature: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(v);
      }
    }
  },
  royalty_paid: {
    type: Boolean,
    default: false
  },
  fees: [{
    recipient: {
      type: String,
      required: true,
      validate: {
        validator: function(v: string) {
          return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
        }
      }
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    type: {
      type: String,
      enum: ['marketplace', 'royalty', 'protocol'],
      required: true
    }
  }]
});

// Transaction Schema
export interface ITransaction extends Document {
  signature: string;
  type: 'mint' | 'list' | 'delist' | 'buy' | 'bid' | 'transfer' | 'burn';
  mint_address?: string;
  buyer?: string;
  seller?: string;
  amount: number;
  currency: 'SOL' | 'USDC';
  marketplace?: string;
  timestamp: Date;
  block_time: number;
  slot: number;
  fee: number;
  status: 'pending' | 'confirmed' | 'failed';
  error_message?: string;
  metadata: {
    program_id?: string;
    instruction_data?: any;
    accounts?: string[];
    logs?: string[];
  };
  created_at: Date;
  confirmed_at?: Date;
  royalties_paid: Array<{
    recipient: string;
    amount: number;
  }>;
  marketplace_fee?: number;
  protocol_fee?: number;
}

const TransactionSchema = new Schema<ITransaction>({
  signature: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(v);
      },
      message: 'Invalid transaction signature format'
    }
  },
  type: {
    type: String,
    enum: ['mint', 'list', 'delist', 'buy', 'bid', 'transfer', 'burn'],
    required: true,
    index: true
  },
  mint_address: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  buyer: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  seller: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    enum: ['SOL', 'USDC'],
    default: 'SOL'
  },
  marketplace: {
    type: String,
    enum: ['nftverse', 'magic_eden', 'solanart', 'opensea']
  },
  timestamp: {
    type: Date,
    required: true,
    index: true
  },
  block_time: {
    type: Number,
    required: true
  },
  slot: {
    type: Number,
    required: true,
    index: true
  },
  fee: {
    type: Number,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'failed'],
    default: 'pending',
    index: true
  },
  error_message: String,
  metadata: {
    program_id: String,
    instruction_data: Schema.Types.Mixed,
    accounts: [String],
    logs: [String]
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  confirmed_at: Date,
  royalties_paid: [{
    recipient: {
      type: String,
      required: true,
      validate: {
        validator: function(v: string) {
          return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
        }
      }
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  marketplace_fee: {
    type: Number,
    min: 0
  },
  protocol_fee: {
    type: Number,
    min: 0
  }
});

// Collection Schema
export interface ICollection extends Document {
  symbol: string;
  name: string;
  description?: string;
  image?: string;
  creator: string;
  verified: boolean;
  total_supply: number;
  floor_price?: number;
  volume_24h: number;
  volume_total: number;
  owners_count: number;
  listed_count: number;
  created_at: Date;
  updated_at: Date;
  social_links: {
    website?: string;
    twitter?: string;
    discord?: string;
  };
  royalty_settings: {
    percentage: number;
    recipients: Array<{
      address: string;
      share: number;
    }>;
  };
  metadata_standard: 'metaplex' | 'other';
  is_compressed: boolean;
  mint_price?: number;
  launch_date?: Date;
  categories: string[];
}

const CollectionSchema = new Schema<ICollection>({
  symbol: {
    type: String,
    required: true,
    unique: true,
    index: true,
    maxlength: 20
  },
  name: {
    type: String,
    required: true,
    maxlength: 100,
    index: 'text'
  },
  description: {
    type: String,
    maxlength: 2000,
    index: 'text'
  },
  image: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || /^https?:\/\//.test(v) || /^ar:\/\//.test(v);
      }
    }
  },
  creator: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      }
    }
  },
  verified: {
    type: Boolean,
    default: false,
    index: true
  },
  total_supply: {
    type: Number,
    required: true,
    min: 1
  },
  floor_price: {
    type: Number,
    min: 0,
    index: true
  },
  volume_24h: {
    type: Number,
    default: 0,
    min: 0
  },
  volume_total: {
    type: Number,
    default: 0,
    min: 0
  },
  owners_count: {
    type: Number,
    default: 0,
    min: 0
  },
  listed_count: {
    type: Number,
    default: 0,
    min: 0
  },
  created_at: {
    type: Date,
    default: Date.now,
    index: true
  },
  updated_at: {
    type: Date,
    default: Date.now
  },
  social_links: {
    website: String,
    twitter: String,
    discord: String
  },
  royalty_settings: {
    percentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    recipients: [{
      address: {
        type: String,
        required: true,
        validate: {
          validator: function(v: string) {
            return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
          }
        }
      },
      share: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      }
    }]
  },
  metadata_standard: {
    type: String,
    enum: ['metaplex', 'other'],
    default: 'metaplex'
  },
  is_compressed: {
    type: Boolean,
    default: false
  },
  mint_price: {
    type: Number,
    min: 0
  },
  launch_date: Date,
  categories: [{
    type: String,
    enum: ['art', 'gaming', 'music', 'sports', 'utility', 'pfp', 'photography', 'collectibles', 'metaverse', 'other']
  }]
});

// Pre-save middleware for updating timestamps
UserSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

NFTSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

ListingSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

CollectionSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Compound Indexes for performance
UserSchema.index({ username: 1, created_at: -1 });
UserSchema.index({ total_volume: -1, total_sales: -1 });

NFTSchema.index({ collection: 1, created_at: -1 });
NFTSchema.index({ owner: 1, created_at: -1 });
NFTSchema.index({ last_sale_price: -1, created_at: -1 });
NFTSchema.index({ rarity_rank: 1, collection: 1 });
NFTSchema.index({ like_count: -1, view_count: -1 });
NFTSchema.index({ 'attributes.trait_type': 1, 'attributes.value': 1 });

ListingSchema.index({ mint_address: 1, active: 1 });
ListingSchema.index({ seller: 1, active: 1, created_at: -1 });
ListingSchema.index({ price: 1, active: 1, listing_type: 1 });
ListingSchema.index({ marketplace: 1, active: 1, created_at: -1 });
ListingSchema.index({ 'auction_details.end_time': 1, active: 1 });

TransactionSchema.index({ type: 1, timestamp: -1 });
TransactionSchema.index({ buyer: 1, timestamp: -1 });
TransactionSchema.index({ seller: 1, timestamp: -1 });
TransactionSchema.index({ mint_address: 1, timestamp: -1 });
TransactionSchema.index({ slot: 1, status: 1 });

CollectionSchema.index({ creator: 1, verified: 1 });
CollectionSchema.index({ floor_price: 1, volume_total: -1 });
CollectionSchema.index({ volume_24h: -1, created_at: -1 });
CollectionSchema.index({ categories: 1, verified: 1 });

// Text search indexes
NFTSchema.index({ 
  name: 'text', 
  description: 'text',
  'attributes.trait_type': 'text',
  'attributes.value': 'text'
}, {
  weights: {
    name: 10,
    description: 5,
    'attributes.trait_type': 3,
    'attributes.value': 2
  }
});

CollectionSchema.index({
  name: 'text',
  description: 'text'
}, {
  weights: {
    name: 10,
    description: 5
  }
});

// Create and export models
export const User = mongoose.model<IUser>('User', UserSchema);
export const NFT = mongoose.model<INFT>('NFT', NFTSchema);
export const Listing = mongoose.model<IListing>('Listing', ListingSchema);
export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);
export const Collection = mongoose.model<ICollection>('Collection', CollectionSchema);

// Database connection and initialization
export const connectDB = async (mongoUri: string): Promise<void> => {
  try {
    await mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log('MongoDB connected successfully');
    
    // Create additional indexes programmatically
    await createAdditionalIndexes();
    
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Function to create additional indexes
const createAdditionalIndexes = async (): Promise<void> => {
  try {
    // Create sparse indexes for optional fields
    await User.collection.createIndex({ username: 1 }, { sparse: true });
    await NFT.collection.createIndex({ collection: 1 }, { sparse: true });
    await NFT.collection.createIndex({ rarity_rank: 1 }, { sparse: true });
    
    // Create TTL index for expired listings
    await Listing.collection.createIndex(
      { expires_at: 1 }, 
      { expireAfterSeconds: 0, partialFilterExpression: { expires_at: { $exists: true } } }
    );
    
    // Create partial indexes for active listings
    await Listing.collection.createIndex(
      { price: 1, created_at: -1 },
      { partialFilterExpression: { active: true } }
    );
    
    // Create geospatial index if location data is added later
    // await User.collection.createIndex({ location: '2dsphere' });
    
    console.log('Additional indexes created successfully');
  } catch (error) {
    console.error('Error creating additional indexes:', error);
  }
};

// Database health check
export const checkDBHealth = async (): Promise<boolean> => {
  try {
    const admin = mongoose.connection.db?.admin();
    await admin?.ping();
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
};

// Cleanup function for graceful shutdown
export const closeDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  } catch (error) {
    console.error('Error closing MongoDB connection:', error);
  }
};
