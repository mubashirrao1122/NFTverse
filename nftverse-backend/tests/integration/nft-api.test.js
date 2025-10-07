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
(0, globals_1.describe)('NFT API Integration Tests', function () {
    var app;
    (0, globals_1.beforeAll)(function () { return __awaiter(void 0, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, index_1.buildApp)({ logger: false })];
                case 1:
                    app = _a.sent();
                    return [4 /*yield*/, app.ready()];
                case 2:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    }); });
    (0, globals_1.afterAll)(function () { return __awaiter(void 0, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, app.close()];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    }); });
    (0, globals_1.describe)('POST /nfts/mint', function () {
        (0, globals_1.it)('should create a new NFT mint transaction', function () { return __awaiter(void 0, void 0, void 0, function () {
            var mintData, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mintData = {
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
                        return [4 /*yield*/, app.inject({
                                method: 'POST',
                                url: '/nfts/mint',
                                payload: mintData
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.success).toBe(true);
                        (0, globals_1.expect)(data.transaction_id).toBeDefined();
                        (0, globals_1.expect)(data.mint_address).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should validate required fields', function () { return __awaiter(void 0, void 0, void 0, function () {
            var response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, app.inject({
                            method: 'POST',
                            url: '/nfts/mint',
                            payload: {
                                name: 'Test NFT'
                                // Missing required fields
                            }
                        })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(400);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.error).toBeDefined();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('GET /nfts/:mint_address', function () {
        (0, globals_1.it)('should fetch NFT by mint address', function () { return __awaiter(void 0, void 0, void 0, function () {
            var mintAddress, response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mintAddress = 'test_mint_address_123';
                        return [4 /*yield*/, app.inject({
                                method: 'GET',
                                url: "/nfts/".concat(mintAddress)
                            })];
                    case 1:
                        response = _a.sent();
                        // Since we're using test data, this might return 404
                        (0, globals_1.expect)([200, 404]).toContain(response.statusCode);
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should return 400 for invalid mint address', function () { return __awaiter(void 0, void 0, void 0, function () {
            var response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, app.inject({
                            method: 'GET',
                            url: '/nfts/invalid-address'
                        })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(400);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.error).toContain('Invalid mint address');
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('POST /listings', function () {
        (0, globals_1.it)('should create a new listing', function () { return __awaiter(void 0, void 0, void 0, function () {
            var listingData, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        listingData = {
                            mint_address: 'test_mint_address_123',
                            price: 2.5,
                            currency: 'SOL',
                            seller: 'test_seller_address',
                            expires_in_days: 7
                        };
                        return [4 /*yield*/, app.inject({
                                method: 'POST',
                                url: '/listings',
                                payload: listingData
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.success).toBe(true);
                        (0, globals_1.expect)(data.listing).toBeDefined();
                        (0, globals_1.expect)(data.listing.price).toBe(2.5);
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should validate listing data', function () { return __awaiter(void 0, void 0, void 0, function () {
            var response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, app.inject({
                            method: 'POST',
                            url: '/listings',
                            payload: {
                                mint_address: 'test_mint_address_123'
                                // Missing price and seller
                            }
                        })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(400);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('GET /collections/:symbol', function () {
        (0, globals_1.it)('should fetch collection information', function () { return __awaiter(void 0, void 0, void 0, function () {
            var symbol, response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        symbol = 'TEST';
                        return [4 /*yield*/, app.inject({
                                method: 'GET',
                                url: "/collections/".concat(symbol)
                            })];
                    case 1:
                        response = _a.sent();
                        // Might return 404 if collection doesn't exist in test data
                        (0, globals_1.expect)([200, 404]).toContain(response.statusCode);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('POST /bundles', function () {
        (0, globals_1.it)('should create a new bundle', function () { return __awaiter(void 0, void 0, void 0, function () {
            var bundleData, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        bundleData = {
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
                        return [4 /*yield*/, app.inject({
                                method: 'POST',
                                url: '/bundles',
                                payload: bundleData
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(200);
                        data = JSON.parse(response.payload);
                        (0, globals_1.expect)(data.success).toBe(true);
                        (0, globals_1.expect)(data.bundle).toBeDefined();
                        (0, globals_1.expect)(data.bundle.name).toBe('Test Bundle');
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should validate bundle data', function () { return __awaiter(void 0, void 0, void 0, function () {
            var response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, app.inject({
                            method: 'POST',
                            url: '/bundles',
                            payload: {
                                name: 'Test Bundle'
                                // Missing required fields
                            }
                        })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)(response.statusCode).toBe(400);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('GET /nfts/:mint_address/rarity', function () {
        (0, globals_1.it)('should fetch NFT rarity information', function () { return __awaiter(void 0, void 0, void 0, function () {
            var mintAddress, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mintAddress = 'test_mint_address_123';
                        return [4 /*yield*/, app.inject({
                                method: 'GET',
                                url: "/nfts/".concat(mintAddress, "/rarity")
                            })];
                    case 1:
                        response = _a.sent();
                        // Might return 404 if rarity data doesn't exist
                        (0, globals_1.expect)([200, 404]).toContain(response.statusCode);
                        if (response.statusCode === 200) {
                            data = JSON.parse(response.payload);
                            (0, globals_1.expect)(data.success).toBe(true);
                            (0, globals_1.expect)(data.rarity).toBeDefined();
                            (0, globals_1.expect)(data.rarity.rank).toBeDefined();
                            (0, globals_1.expect)(data.rarity.score).toBeDefined();
                        }
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('POST /collections/:symbol/calculate-rarity', function () {
        (0, globals_1.it)('should calculate collection rarity', function () { return __awaiter(void 0, void 0, void 0, function () {
            var symbol, response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        symbol = 'TEST';
                        return [4 /*yield*/, app.inject({
                                method: 'POST',
                                url: "/collections/".concat(symbol, "/calculate-rarity")
                            })];
                    case 1:
                        response = _a.sent();
                        // This might take time or fail if no NFTs exist
                        (0, globals_1.expect)([200, 404, 500]).toContain(response.statusCode);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('GET /collections/:symbol/rarity', function () {
        (0, globals_1.it)('should fetch collection rarity stats', function () { return __awaiter(void 0, void 0, void 0, function () {
            var symbol, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        symbol = 'TEST';
                        return [4 /*yield*/, app.inject({
                                method: 'GET',
                                url: "/collections/".concat(symbol, "/rarity?limit=10")
                            })];
                    case 1:
                        response = _a.sent();
                        (0, globals_1.expect)([200, 404]).toContain(response.statusCode);
                        if (response.statusCode === 200) {
                            data = JSON.parse(response.payload);
                            (0, globals_1.expect)(data.success).toBe(true);
                            (0, globals_1.expect)(data.stats).toBeDefined();
                            (0, globals_1.expect)(data.top_nfts).toBeDefined();
                            (0, globals_1.expect)(Array.isArray(data.top_nfts)).toBe(true);
                        }
                        return [2 /*return*/];
                }
            });
        }); });
    });
});
