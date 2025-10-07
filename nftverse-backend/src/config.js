"use strict";
var _a, _b;
Object.defineProperty(exports, "__esModule", { value: true });
exports.structuredConfig = exports.config = void 0;
exports.validateConfig = validateConfig;
// Environment variables configuration
exports.config = {
    // Server Configuration
    PORT: parseInt(process.env.PORT || '8080'),
    HOST: process.env.HOST || '0.0.0.0',
    NODE_ENV: process.env.NODE_ENV || 'development',
    // MongoDB Configuration
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/nftverse',
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME || 'nftverse',
    // Solana Configuration
    SOLANA_RPC_URL: process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    SOLANA_NETWORK: process.env.SOLANA_NETWORK || 'mainnet-beta',
    NFTVERSE_PROGRAM_ID: process.env.NFTVERSE_PROGRAM_ID || 'NFTv1234567890123456789012345678901234567890',
    // Wallet Configuration (for server operations)
    WALLET_PRIVATE_KEY: process.env.WALLET_PRIVATE_KEY || '',
    // Metaplex Configuration
    METAPLEX_RPC_URL: process.env.METAPLEX_RPC_URL || 'https://api.mainnet-beta.solana.com',
    // Arweave/Bundlr Configuration
    BUNDLR_URL: process.env.BUNDLR_URL || 'https://node1.bundlr.network',
    BUNDLR_CURRENCY: process.env.BUNDLR_CURRENCY || 'solana',
    // API Rate Limiting
    RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    RATE_LIMIT_WINDOW: process.env.RATE_LIMIT_WINDOW || '1 minute',
    // Authentication
    JWT_SECRET: process.env.JWT_SECRET || 'nftverse-secret-change-in-production',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
    // Logging
    LOG_LEVEL: process.env.LOG_LEVEL || 'info',
    // CORS Configuration
    CORS_ORIGIN: ((_a = process.env.CORS_ORIGIN) === null || _a === void 0 ? void 0 : _a.split(',')) || ['http://localhost:3000'],
    // GraphQL Configuration
    GRAPHQL_INTROSPECTION: process.env.GRAPHQL_INTROSPECTION === 'true',
    GRAPHQL_PLAYGROUND: process.env.GRAPHQL_PLAYGROUND === 'true',
    // Cache Configuration
    REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
    CACHE_TTL: parseInt(process.env.CACHE_TTL || '300'), // 5 minutes
    // WebSocket Configuration
    WS_PORT: parseInt(process.env.WS_PORT || '8081'),
    // Twitter OAuth
    TWITTER_CONSUMER_KEY: process.env.TWITTER_CONSUMER_KEY || '',
    TWITTER_CONSUMER_SECRET: process.env.TWITTER_CONSUMER_SECRET || '',
    TWITTER_CALLBACK_URL: process.env.TWITTER_CALLBACK_URL || 'http://localhost:8080/auth/twitter/callback',
    // AWS Configuration
    AWS_REGION: process.env.AWS_REGION || 'us-east-1',
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || '',
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || '',
    S3_BUCKET_NAME: process.env.S3_BUCKET_NAME || '',
    // Pinata Configuration
    PINATA_API_KEY: process.env.PINATA_API_KEY || '',
    PINATA_SECRET_API_KEY: process.env.PINATA_SECRET_API_KEY || '',
    // File Upload Configuration
    MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    ALLOWED_FILE_TYPES: ((_b = process.env.ALLOWED_FILE_TYPES) === null || _b === void 0 ? void 0 : _b.split(',')) || [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'video/mp4',
        'audio/mpeg'
    ],
    // Pagination
    DEFAULT_PAGE_SIZE: parseInt(process.env.DEFAULT_PAGE_SIZE || '20'),
    MAX_PAGE_SIZE: parseInt(process.env.MAX_PAGE_SIZE || '100'),
    // Health Check
    HEALTH_CHECK_INTERVAL: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000'), // 30 seconds
};
// Structured config for easier access
exports.structuredConfig = {
    mongodb: {
        uri: exports.config.MONGODB_URI,
        dbName: exports.config.MONGODB_DB_NAME
    },
    solana: {
        rpcUrl: exports.config.SOLANA_RPC_URL,
        network: exports.config.SOLANA_NETWORK,
        programId: exports.config.NFTVERSE_PROGRAM_ID,
        metaplexRpcUrl: exports.config.METAPLEX_RPC_URL
    },
    ws: {
        port: exports.config.WS_PORT
    },
    redis: {
        url: exports.config.REDIS_URL,
        ttl: exports.config.CACHE_TTL
    },
    bundlr: {
        url: exports.config.BUNDLR_URL,
        currency: exports.config.BUNDLR_CURRENCY
    },
    auth: {
        jwtSecret: exports.config.JWT_SECRET,
        jwtExpiresIn: exports.config.JWT_EXPIRES_IN,
        twitter: {
            consumerKey: exports.config.TWITTER_CONSUMER_KEY,
            consumerSecret: exports.config.TWITTER_CONSUMER_SECRET,
            callbackUrl: exports.config.TWITTER_CALLBACK_URL
        }
    },
    aws: {
        region: exports.config.AWS_REGION,
        accessKeyId: exports.config.AWS_ACCESS_KEY_ID,
        secretAccessKey: exports.config.AWS_SECRET_ACCESS_KEY,
        s3BucketName: exports.config.S3_BUCKET_NAME
    },
    pinata: {
        apiKey: exports.config.PINATA_API_KEY,
        secretApiKey: exports.config.PINATA_SECRET_API_KEY
    }
};
// Validate required environment variables
var requiredEnvVars = [
    'MONGODB_URI',
    'NFTVERSE_PROGRAM_ID',
];
function validateConfig() {
    var missing = requiredEnvVars.filter(function (key) { return !process.env[key]; });
    if (missing.length > 0) {
        throw new Error("Missing required environment variables: ".concat(missing.join(', ')));
    }
    // Validate Solana Program ID format
    if (exports.config.NFTVERSE_PROGRAM_ID.length !== 44) {
        throw new Error('NFTVERSE_PROGRAM_ID must be a valid Solana public key (44 characters)');
    }
    // Validate MongoDB URI format
    if (!exports.config.MONGODB_URI.startsWith('mongodb://') && !exports.config.MONGODB_URI.startsWith('mongodb+srv://')) {
        throw new Error('MONGODB_URI must be a valid MongoDB connection string');
    }
    console.log('✅ Configuration validation passed');
}
