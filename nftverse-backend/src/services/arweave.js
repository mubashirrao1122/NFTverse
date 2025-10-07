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
exports.ArweaveService = void 0;
var client_1 = require("@bundlr-network/client");
var redis_1 = require("redis");
var mongodb_1 = require("mongodb");
var config_1 = require("../config");
var logger_1 = require("../utils/logger");
var ArweaveService = /** @class */ (function () {
    function ArweaveService() {
        this.bundlr = null;
        this.redis = (0, redis_1.createClient)({ url: config_1.structuredConfig.redis.url });
        this.mongoClient = new mongodb_1.MongoClient(config_1.structuredConfig.mongodb.uri);
        this.initialize();
    }
    ArweaveService.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            var error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        // Initialize Bundlr client
                        this.bundlr = new client_1.WebBundlr('https://node1.bundlr.network', 'solana', '');
                        // Connect to Redis
                        return [4 /*yield*/, this.redis.connect()];
                    case 1:
                        // Connect to Redis
                        _a.sent();
                        // Connect to MongoDB
                        return [4 /*yield*/, this.mongoClient.connect()];
                    case 2:
                        // Connect to MongoDB
                        _a.sent();
                        logger_1.logger.info('Arweave service initialized');
                        return [3 /*break*/, 4];
                    case 3:
                        error_1 = _a.sent();
                        logger_1.logger.error('Failed to initialize Arweave service:', error_1);
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.uploadMetadata = function (metadata) {
        return __awaiter(this, void 0, void 0, function () {
            var metadataString, metadataBuffer, transaction, response, arweaveUrl, error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!this.bundlr) {
                            throw new Error('Bundlr client not initialized');
                        }
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 5, , 6]);
                        metadataString = JSON.stringify(metadata, null, 2);
                        metadataBuffer = Buffer.from(metadataString);
                        transaction = this.bundlr.createTransaction(metadataBuffer, {
                            tags: [
                                { name: 'Content-Type', value: 'application/json' },
                                { name: 'App-Name', value: 'NFTVerse' },
                                { name: 'App-Version', value: '1.0.0' },
                                { name: 'Type', value: 'metadata' },
                                { name: 'Name', value: metadata.name },
                                { name: 'Symbol', value: metadata.symbol }
                            ]
                        });
                        return [4 /*yield*/, transaction.sign()];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, transaction.upload()];
                    case 3:
                        response = _a.sent();
                        arweaveUrl = "https://arweave.net/".concat(transaction.id);
                        // Cache metadata in Redis with 1-hour TTL
                        return [4 /*yield*/, this.cacheMetadata(transaction.id, metadata)];
                    case 4:
                        // Cache metadata in Redis with 1-hour TTL
                        _a.sent();
                        logger_1.logger.info("Metadata uploaded to Arweave: ".concat(arweaveUrl));
                        return [2 /*return*/, arweaveUrl];
                    case 5:
                        error_2 = _a.sent();
                        logger_1.logger.error('Error uploading metadata to Arweave:', error_2);
                        throw error_2;
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.uploadFile = function (fileBuffer, fileName, contentType) {
        return __awaiter(this, void 0, void 0, function () {
            var transaction, arweaveUrl, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!this.bundlr) {
                            throw new Error('Bundlr client not initialized');
                        }
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 4, , 5]);
                        transaction = this.bundlr.createTransaction(fileBuffer, {
                            tags: [
                                { name: 'Content-Type', value: contentType },
                                { name: 'App-Name', value: 'NFTVerse' },
                                { name: 'App-Version', value: '1.0.0' },
                                { name: 'Type', value: 'file' },
                                { name: 'File-Name', value: fileName }
                            ]
                        });
                        return [4 /*yield*/, transaction.sign()];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, transaction.upload()];
                    case 3:
                        _a.sent();
                        arweaveUrl = "https://arweave.net/".concat(transaction.id);
                        logger_1.logger.info("File uploaded to Arweave: ".concat(arweaveUrl));
                        return [2 /*return*/, arweaveUrl];
                    case 4:
                        error_3 = _a.sent();
                        logger_1.logger.error('Error uploading file to Arweave:', error_3);
                        throw error_3;
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.getMetadata = function (mintAddress) {
        return __awaiter(this, void 0, void 0, function () {
            var cached, db, nft, response, metadata, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 6, , 7]);
                        return [4 /*yield*/, this.getCachedMetadata(mintAddress)];
                    case 1:
                        cached = _a.sent();
                        if (cached) {
                            return [2 /*return*/, cached];
                        }
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts').findOne({ mint_address: mintAddress })];
                    case 2:
                        nft = _a.sent();
                        if (!nft || !nft.metadata_uri) {
                            return [2 /*return*/, null];
                        }
                        return [4 /*yield*/, fetch(nft.metadata_uri)];
                    case 3:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error("Failed to fetch metadata: ".concat(response.statusText));
                        }
                        return [4 /*yield*/, response.json()];
                    case 4:
                        metadata = _a.sent();
                        // Cache in Redis
                        return [4 /*yield*/, this.cacheMetadata(mintAddress, metadata)];
                    case 5:
                        // Cache in Redis
                        _a.sent();
                        return [2 /*return*/, metadata];
                    case 6:
                        error_4 = _a.sent();
                        logger_1.logger.error('Error getting metadata:', error_4);
                        return [2 /*return*/, null];
                    case 7: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.cacheMetadata = function (key, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            var cacheKey, error_5;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        cacheKey = "nft:".concat(key);
                        return [4 /*yield*/, this.redis.setEx(cacheKey, config_1.structuredConfig.redis.ttl, JSON.stringify(metadata))];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 3];
                    case 2:
                        error_5 = _a.sent();
                        logger_1.logger.error('Error caching metadata:', error_5);
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.getCachedMetadata = function (key) {
        return __awaiter(this, void 0, void 0, function () {
            var cacheKey, cached, error_6;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        cacheKey = "nft:".concat(key);
                        return [4 /*yield*/, this.redis.get(cacheKey)];
                    case 1:
                        cached = _a.sent();
                        if (cached) {
                            return [2 /*return*/, JSON.parse(cached)];
                        }
                        return [2 /*return*/, null];
                    case 2:
                        error_6 = _a.sent();
                        logger_1.logger.error('Error getting cached metadata:', error_6);
                        return [2 /*return*/, null];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.calculateRarity = function (collectionSymbol) {
        return __awaiter(this, void 0, void 0, function () {
            var db, nfts, attributeFrequencies, totalSupply, _i, nfts_1, nft, _a, _b, attr, traitType, value, rarityScores, _c, nfts_2, nft, rarityScore, rarityAttributes, _d, _e, attr, traitType, value, count, rarity, score, bulkOps, rarityData, error_7;
            var _f;
            return __generator(this, function (_g) {
                switch (_g.label) {
                    case 0:
                        _g.trys.push([0, 4, , 5]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts')
                                .find({ collection: collectionSymbol })
                                .toArray()];
                    case 1:
                        nfts = _g.sent();
                        if (nfts.length === 0) {
                            logger_1.logger.warn("No NFTs found for collection: ".concat(collectionSymbol));
                            return [2 /*return*/];
                        }
                        attributeFrequencies = {};
                        totalSupply = nfts.length;
                        // Count attribute occurrences
                        for (_i = 0, nfts_1 = nfts; _i < nfts_1.length; _i++) {
                            nft = nfts_1[_i];
                            if (nft.attributes && Array.isArray(nft.attributes)) {
                                for (_a = 0, _b = nft.attributes; _a < _b.length; _a++) {
                                    attr = _b[_a];
                                    traitType = attr.trait_type;
                                    value = String(attr.value);
                                    if (!attributeFrequencies[traitType]) {
                                        attributeFrequencies[traitType] = {};
                                    }
                                    if (!attributeFrequencies[traitType][value]) {
                                        attributeFrequencies[traitType][value] = 0;
                                    }
                                    attributeFrequencies[traitType][value]++;
                                }
                            }
                        }
                        rarityScores = [];
                        for (_c = 0, nfts_2 = nfts; _c < nfts_2.length; _c++) {
                            nft = nfts_2[_c];
                            rarityScore = 0;
                            rarityAttributes = [];
                            if (nft.attributes && Array.isArray(nft.attributes)) {
                                for (_d = 0, _e = nft.attributes; _d < _e.length; _d++) {
                                    attr = _e[_d];
                                    traitType = attr.trait_type;
                                    value = String(attr.value);
                                    count = ((_f = attributeFrequencies[traitType]) === null || _f === void 0 ? void 0 : _f[value]) || 0;
                                    rarity = count / totalSupply;
                                    score = 1 / rarity;
                                    rarityScore += score;
                                    rarityAttributes.push({
                                        trait_type: traitType,
                                        value: attr.value,
                                        rarity_percentage: (rarity * 100).toFixed(2),
                                        count: count
                                    });
                                }
                            }
                            rarityScores.push({
                                mint_address: nft.mint_address,
                                score: rarityScore,
                                attributes: rarityAttributes
                            });
                        }
                        // Sort by rarity score (highest = rarest)
                        rarityScores.sort(function (a, b) { return b.score - a.score; });
                        bulkOps = rarityScores.map(function (item, index) { return ({
                            updateOne: {
                                filter: { mint_address: item.mint_address },
                                update: {
                                    $set: {
                                        rarity_rank: index + 1,
                                        rarity_score: Math.round(item.score * 100) / 100,
                                        rarity_attributes: item.attributes,
                                        updated_at: new Date()
                                    }
                                }
                            }
                        }); });
                        return [4 /*yield*/, db.collection('nfts').bulkWrite(bulkOps)];
                    case 2:
                        _g.sent();
                        rarityData = {
                            collection: collectionSymbol,
                            total_supply: totalSupply,
                            attribute_frequencies: attributeFrequencies,
                            calculated_at: new Date()
                        };
                        return [4 /*yield*/, this.redis.setEx("rarity:".concat(collectionSymbol), config_1.structuredConfig.redis.ttl * 12, // Cache for 12x longer (1 hour default = 12 hours)
                            JSON.stringify(rarityData))];
                    case 3:
                        _g.sent();
                        logger_1.logger.info("Rarity calculated for ".concat(totalSupply, " NFTs in collection: ").concat(collectionSymbol));
                        return [3 /*break*/, 5];
                    case 4:
                        error_7 = _g.sent();
                        logger_1.logger.error('Error calculating rarity:', error_7);
                        throw error_7;
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.getNFTRarity = function (mintAddress) {
        return __awaiter(this, void 0, void 0, function () {
            var db, nft, totalSupply, error_8;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts').findOne({ mint_address: mintAddress })];
                    case 1:
                        nft = _a.sent();
                        if (!nft) {
                            return [2 /*return*/, null];
                        }
                        return [4 /*yield*/, db.collection('nfts')
                                .countDocuments({ collection: nft.collection })];
                    case 2:
                        totalSupply = _a.sent();
                        return [2 /*return*/, {
                                rank: nft.rarity_rank || 0,
                                score: nft.rarity_score || 0,
                                total_supply: totalSupply,
                                attributes: nft.rarity_attributes || []
                            }];
                    case 3:
                        error_8 = _a.sent();
                        logger_1.logger.error('Error getting NFT rarity:', error_8);
                        return [2 /*return*/, null];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.getCollectionRarity = function (collectionSymbol) {
        return __awaiter(this, void 0, void 0, function () {
            var cached, recached, error_9;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 4, , 5]);
                        return [4 /*yield*/, this.redis.get("rarity:".concat(collectionSymbol))];
                    case 1:
                        cached = _a.sent();
                        if (cached) {
                            return [2 /*return*/, JSON.parse(cached)];
                        }
                        // Recalculate if not cached
                        return [4 /*yield*/, this.calculateRarity(collectionSymbol)];
                    case 2:
                        // Recalculate if not cached
                        _a.sent();
                        return [4 /*yield*/, this.redis.get("rarity:".concat(collectionSymbol))];
                    case 3:
                        recached = _a.sent();
                        return [2 /*return*/, recached ? JSON.parse(recached) : null];
                    case 4:
                        error_9 = _a.sent();
                        logger_1.logger.error('Error getting collection rarity:', error_9);
                        return [2 /*return*/, null];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.getTopRareNFTs = function (collectionSymbol_1) {
        return __awaiter(this, arguments, void 0, function (collectionSymbol, limit) {
            var db, error_10;
            if (limit === void 0) { limit = 50; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts')
                                .find({ collection: collectionSymbol })
                                .sort({ rarity_rank: 1 })
                                .limit(limit)
                                .toArray()];
                    case 1: return [2 /*return*/, _a.sent()];
                    case 2:
                        error_10 = _a.sent();
                        logger_1.logger.error('Error getting top rare NFTs:', error_10);
                        return [2 /*return*/, []];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    ArweaveService.prototype.cleanup = function () {
        return __awaiter(this, void 0, void 0, function () {
            var error_11;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        return [4 /*yield*/, this.redis.disconnect()];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.mongoClient.close()];
                    case 2:
                        _a.sent();
                        logger_1.logger.info('Arweave service cleanup completed');
                        return [3 /*break*/, 4];
                    case 3:
                        error_11 = _a.sent();
                        logger_1.logger.error('Error during cleanup:', error_11);
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    return ArweaveService;
}());
exports.ArweaveService = ArweaveService;
exports.default = ArweaveService;
