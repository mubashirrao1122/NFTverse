"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTestTransaction = exports.createTestListing = exports.createTestCollection = exports.createTestNFT = exports.createTestUser = void 0;
var globals_1 = require("@jest/globals");
var mongodb_1 = require("mongodb");
var redis_1 = require("redis");
// Test setup for each test file
(0, globals_1.beforeAll)(function () { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        return [2 /*return*/];
    });
}); });
(0, globals_1.afterAll)(function () { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        return [2 /*return*/];
    });
}); });
(0, globals_1.beforeEach)(function () { return __awaiter(void 0, void 0, void 0, function () {
    var client, db, collections, _i, collections_1, collection, redis;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                client = new mongodb_1.MongoClient(process.env.MONGODB_URI);
                return [4 /*yield*/, client.connect()];
            case 1:
                _a.sent();
                db = client.db();
                return [4 /*yield*/, db.listCollections().toArray()];
            case 2:
                collections = _a.sent();
                _i = 0, collections_1 = collections;
                _a.label = 3;
            case 3:
                if (!(_i < collections_1.length)) return [3 /*break*/, 6];
                collection = collections_1[_i];
                return [4 /*yield*/, db.collection(collection.name).deleteMany({})];
            case 4:
                _a.sent();
                _a.label = 5;
            case 5:
                _i++;
                return [3 /*break*/, 3];
            case 6: return [4 /*yield*/, client.close()];
            case 7:
                _a.sent();
                redis = (0, redis_1.createClient)({ url: process.env.REDIS_URL });
                return [4 /*yield*/, redis.connect()];
            case 8:
                _a.sent();
                return [4 /*yield*/, redis.flushDb()];
            case 9:
                _a.sent();
                return [4 /*yield*/, redis.disconnect()];
            case 10:
                _a.sent();
                return [2 /*return*/];
        }
    });
}); });
// Global test utilities
var createTestUser = function () { return ({
    public_key: 'test_public_key_123',
    username: 'testuser',
    twitter_handle: '@testuser',
    created_at: new Date(),
    updated_at: new Date()
}); };
exports.createTestUser = createTestUser;
var createTestNFT = function () { return ({
    mint_address: 'test_mint_address_123',
    name: 'Test NFT',
    symbol: 'TEST',
    description: 'Test NFT Description',
    image: 'https://example.com/test.png',
    collection: 'test_collection',
    owner: 'test_owner_123',
    price: 1.5,
    listed: false,
    verified: true,
    metadata_uri: 'https://arweave.net/test',
    attributes: [
        { trait_type: 'Background', value: 'Blue' },
        { trait_type: 'Eyes', value: 'Green' }
    ],
    rarity_rank: 100,
    rarity_score: 85.5,
    created_at: new Date(),
    updated_at: new Date()
}); };
exports.createTestNFT = createTestNFT;
var createTestCollection = function () { return ({
    symbol: 'TEST',
    name: 'Test Collection',
    description: 'Test Collection Description',
    image: 'https://example.com/collection.png',
    creator: 'test_creator_123',
    total_supply: 1000,
    floor_price: 0.5,
    volume_24h: 100.0,
    verified: true,
    created_at: new Date(),
    updated_at: new Date()
}); };
exports.createTestCollection = createTestCollection;
var createTestListing = function () { return ({
    mint_address: 'test_mint_address_123',
    seller: 'test_seller_123',
    price: 2.0,
    currency: 'SOL',
    marketplace: 'nftverse',
    active: true,
    created_at: new Date(),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
}); };
exports.createTestListing = createTestListing;
var createTestTransaction = function () { return ({
    signature: 'test_signature_123',
    type: 'mint',
    mint_address: 'test_mint_address_123',
    from_address: 'test_from_123',
    to_address: 'test_to_123',
    amount: 1.0,
    currency: 'SOL',
    status: 'confirmed',
    block_time: Date.now(),
    created_at: new Date()
}); };
exports.createTestTransaction = createTestTransaction;
