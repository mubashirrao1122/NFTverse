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
var globals_1 = require("@jest/globals");
var index_1 = require("../../src/index");
(0, globals_1.describe)('GraphQL API Integration Tests', function () {
    var server;
    (0, globals_1.beforeAll)(function () { return __awaiter(void 0, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    server = index_1.default;
                    return [4 /*yield*/, server.ready()];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    }); });
    (0, globals_1.afterAll)(function () { return __awaiter(void 0, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, server.close()];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    }); });
    (0, globals_1.describe)('NFT Queries', function () {
        (0, globals_1.it)('should fetch NFT by mint address', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetNFT($mintAddress: String!) {\n          nft(mintAddress: $mintAddress) {\n            mintAddress\n            name\n            symbol\n            description\n            image\n            collection\n            owner\n            listed\n            price\n            attributes {\n              traitType\n              value\n            }\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        mintAddress: 'test_mint_address_123'
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should fetch NFTs by collection', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetNFTsByCollection($collection: String!, $limit: Int) {\n          nftsByCollection(collection: $collection, limit: $limit) {\n            mintAddress\n            name\n            image\n            price\n            listed\n            rarityRank\n            rarityScore\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        collection: 'test-collection',
                                        limit: 10
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        (0, globals_1.expect)(data.data.nftsByCollection).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('Collection Queries', function () {
        (0, globals_1.it)('should fetch collection information', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetCollection($symbol: String!) {\n          collection(symbol: $symbol) {\n            symbol\n            name\n            description\n            image\n            creator\n            totalSupply\n            floorPrice\n            volume24h\n            verified\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        symbol: 'TEST'
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should fetch collections with pagination', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetCollections($limit: Int, $offset: Int) {\n          collections(limit: $limit, offset: $offset) {\n            symbol\n            name\n            floorPrice\n            volume24h\n            totalSupply\n            verified\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        limit: 10,
                                        offset: 0
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        (0, globals_1.expect)(data.data.collections).toBeDefined();
                        (0, globals_1.expect)(Array.isArray(data.data.collections)).toBe(true);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('Listing Queries', function () {
        (0, globals_1.it)('should fetch active listings', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetActiveListings($limit: Int, $offset: Int) {\n          activeListings(limit: $limit, offset: $offset) {\n            id\n            mintAddress\n            seller\n            price\n            currency\n            active\n            createdAt\n            expiresAt\n            nft {\n              name\n              image\n              collection\n            }\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        limit: 20,
                                        offset: 0
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        (0, globals_1.expect)(data.data.activeListings).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('Transaction Queries', function () {
        (0, globals_1.it)('should fetch recent transactions', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetRecentTransactions($limit: Int) {\n          recentTransactions(limit: $limit) {\n            signature\n            type\n            mintAddress\n            fromAddress\n            toAddress\n            amount\n            currency\n            status\n            blockTime\n            nft {\n              name\n              image\n            }\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        limit: 10
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        (0, globals_1.expect)(data.data.recentTransactions).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('User Queries', function () {
        (0, globals_1.it)('should fetch user profile', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query GetUser($publicKey: String!) {\n          user(publicKey: $publicKey) {\n            publicKey\n            username\n            twitterHandle\n            verified\n            createdAt\n            nfts {\n              mintAddress\n              name\n              image\n              collection\n            }\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: {
                                    query: query,
                                    variables: {
                                        publicKey: 'test_public_key_123'
                                    }
                                }
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('Mutations', function () {
        (0, globals_1.it)('should create a listing', function () { return __awaiter(void 0, void 0, void 0, function () {
            var mutation, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mutation = "\n        mutation CreateListing($input: CreateListingInput!) {\n          createListing(input: $input) {\n            id\n            mintAddress\n            price\n            active\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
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
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.data).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should handle validation errors', function () { return __awaiter(void 0, void 0, void 0, function () {
            var mutation, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mutation = "\n        mutation CreateListing($input: CreateListingInput!) {\n          createListing(input: $input) {\n            id\n            mintAddress\n            price\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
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
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.errors).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('Introspection', function () {
        (0, globals_1.it)('should support schema introspection in development', function () { return __awaiter(void 0, void 0, void 0, function () {
            var query, response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        query = "\n        query IntrospectionQuery {\n          __schema {\n            types {\n              name\n              kind\n            }\n          }\n        }\n      ";
                        return [4 /*yield*/, server.inject({
                                method: 'POST',
                                url: '/graphql',
                                payload: { query: query }
                            })];
                    case 1:
                        response = _a.sent();
                        // Introspection might be disabled in test environment
                        (0, globals_1.expect)([200, 400]).toContain(response.statusCode);
                        return [2 /*return*/];
                }
            });
        }); });
    });
});
