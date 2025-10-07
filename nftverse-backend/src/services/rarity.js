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
exports.RarityService = void 0;
var mongodb_1 = require("mongodb");
var redis_1 = require("redis");
var config_1 = require("../config");
var logger_1 = require("../utils/logger");
var arweave_1 = require("./arweave");
var RarityService = /** @class */ (function () {
    function RarityService() {
        this.mongoClient = new mongodb_1.MongoClient(config_1.structuredConfig.mongodb.uri);
        this.redis = (0, redis_1.createClient)({ url: config_1.structuredConfig.redis.url });
        this.arweaveService = new arweave_1.ArweaveService();
        this.initialize();
    }
    RarityService.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.mongoClient.connect()];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.redis.connect()];
                    case 2:
                        _a.sent();
                        logger_1.logger.info('Rarity service initialized');
                        return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.calculateCollectionRarity = function (collectionSymbol) {
        return __awaiter(this, void 0, void 0, function () {
            var startTime, db, nfts, totalSupply, traitFrequencies, rarityScores, rankedNFTs, topTraits, calculationTime, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        startTime = Date.now();
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 5, , 6]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts')
                                .find({ collection: collectionSymbol })
                                .toArray()];
                    case 2:
                        nfts = _a.sent();
                        if (nfts.length === 0) {
                            throw new Error("No NFTs found for collection: ".concat(collectionSymbol));
                        }
                        totalSupply = nfts.length;
                        logger_1.logger.info("Calculating rarity for ".concat(totalSupply, " NFTs in collection: ").concat(collectionSymbol));
                        traitFrequencies = this.calculateTraitFrequencies(nfts);
                        rarityScores = this.calculateRarityScores(nfts, traitFrequencies, totalSupply);
                        rankedNFTs = this.rankNFTsByRarity(rarityScores);
                        // Step 4: Update database with rarity data
                        return [4 /*yield*/, this.updateNFTRarityData(db, rankedNFTs)];
                    case 3:
                        // Step 4: Update database with rarity data
                        _a.sent();
                        // Step 5: Cache results
                        return [4 /*yield*/, this.cacheRarityData(collectionSymbol, {
                                trait_frequencies: traitFrequencies,
                                total_supply: totalSupply,
                                calculated_at: new Date(),
                                processing_time: Date.now() - startTime
                            })];
                    case 4:
                        // Step 5: Cache results
                        _a.sent();
                        topTraits = this.getTopRareTraits(traitFrequencies, totalSupply);
                        calculationTime = Date.now() - startTime;
                        logger_1.logger.info("Rarity calculation completed for ".concat(collectionSymbol, " in ").concat(calculationTime, "ms"));
                        return [2 /*return*/, {
                                collection: collectionSymbol,
                                total_supply: totalSupply,
                                processed_count: rankedNFTs.length,
                                calculation_time: calculationTime,
                                top_traits: topTraits
                            }];
                    case 5:
                        error_1 = _a.sent();
                        logger_1.logger.error('Error calculating collection rarity:', error_1);
                        throw error_1;
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.calculateTraitFrequencies = function (nfts) {
        var frequencies = {};
        for (var _i = 0, nfts_1 = nfts; _i < nfts_1.length; _i++) {
            var nft = nfts_1[_i];
            if (!nft.attributes || !Array.isArray(nft.attributes)) {
                continue;
            }
            for (var _a = 0, _b = nft.attributes; _a < _b.length; _a++) {
                var attribute = _b[_a];
                var traitType = String(attribute.trait_type || 'Unknown');
                var value = String(attribute.value);
                if (!frequencies[traitType]) {
                    frequencies[traitType] = {};
                }
                frequencies[traitType][value] = (frequencies[traitType][value] || 0) + 1;
            }
        }
        return frequencies;
    };
    RarityService.prototype.calculateRarityScores = function (nfts, traitFrequencies, totalSupply) {
        var _a;
        var scores = [];
        for (var _i = 0, nfts_2 = nfts; _i < nfts_2.length; _i++) {
            var nft = nfts_2[_i];
            var totalScore = 0;
            var traits = [];
            if (nft.attributes && Array.isArray(nft.attributes)) {
                for (var _b = 0, _c = nft.attributes; _b < _c.length; _b++) {
                    var attribute = _c[_b];
                    var traitType = String(attribute.trait_type || 'Unknown');
                    var value = String(attribute.value);
                    var count = ((_a = traitFrequencies[traitType]) === null || _a === void 0 ? void 0 : _a[value]) || 0;
                    var rarityPercentage = (count / totalSupply) * 100;
                    // Calculate rarity score (1 / rarity = higher score for rarer traits)
                    var score = count > 0 ? (1 / (count / totalSupply)) : 0;
                    totalScore += score;
                    traits.push({
                        trait_type: traitType,
                        value: attribute.value,
                        count: count,
                        rarity_percentage: Math.round(rarityPercentage * 100) / 100,
                        score: Math.round(score * 100) / 100
                    });
                }
            }
            scores.push({
                mint_address: nft.mint_address,
                score: Math.round(totalScore * 100) / 100,
                traits: traits
            });
        }
        return scores;
    };
    RarityService.prototype.rankNFTsByRarity = function (scores) {
        // Sort by score (highest = rarest)
        return scores.sort(function (a, b) { return b.score - a.score; });
    };
    RarityService.prototype.updateNFTRarityData = function (db, rankedNFTs) {
        return __awaiter(this, void 0, void 0, function () {
            var bulkOps;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        bulkOps = rankedNFTs.map(function (nft, index) { return ({
                            updateOne: {
                                filter: { mint_address: nft.mint_address },
                                update: {
                                    $set: {
                                        rarity_rank: index + 1,
                                        rarity_score: nft.score,
                                        rarity_traits: nft.traits,
                                        rarity_updated_at: new Date()
                                    }
                                }
                            }
                        }); });
                        if (!(bulkOps.length > 0)) return [3 /*break*/, 2];
                        return [4 /*yield*/, db.collection('nfts').bulkWrite(bulkOps)];
                    case 1:
                        _a.sent();
                        _a.label = 2;
                    case 2: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.getTopRareTraits = function (traitFrequencies, totalSupply, limit) {
        if (limit === void 0) { limit = 10; }
        var allTraits = [];
        // Collect all traits with their rarity
        for (var _i = 0, _a = Object.entries(traitFrequencies); _i < _a.length; _i++) {
            var _b = _a[_i], traitType = _b[0], values = _b[1];
            for (var _c = 0, _d = Object.entries(values); _c < _d.length; _c++) {
                var _e = _d[_c], value = _e[0], count = _e[1];
                allTraits.push({
                    trait_type: traitType,
                    value: value,
                    count: count,
                    rarity_percentage: (count / totalSupply) * 100
                });
            }
        }
        // Sort by rarity (lowest percentage = rarest)
        allTraits.sort(function (a, b) { return a.rarity_percentage - b.rarity_percentage; });
        // Get top rare traits
        return allTraits.slice(0, limit).map(function (trait) { return ({
            trait_type: trait.trait_type,
            rarest_value: trait.value,
            rarity_percentage: Math.round(trait.rarity_percentage * 100) / 100
        }); });
    };
    RarityService.prototype.cacheRarityData = function (collectionSymbol, data) {
        return __awaiter(this, void 0, void 0, function () {
            var error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.redis.setEx("rarity:collection:".concat(collectionSymbol), config_1.structuredConfig.redis.ttl * 24, // Cache for 24x longer (24 hours if TTL is 1 hour)
                            JSON.stringify(data))];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 3];
                    case 2:
                        error_2 = _a.sent();
                        logger_1.logger.error('Error caching rarity data:', error_2);
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.getNFTRarity = function (mintAddress) {
        return __awaiter(this, void 0, void 0, function () {
            var cached, db, nft, totalSupply, rarityData, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 5, , 6]);
                        return [4 /*yield*/, this.getCachedNFTRarity(mintAddress)];
                    case 1:
                        cached = _a.sent();
                        if (cached) {
                            return [2 /*return*/, cached];
                        }
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts').findOne({ mint_address: mintAddress })];
                    case 2:
                        nft = _a.sent();
                        if (!nft) {
                            return [2 /*return*/, null];
                        }
                        return [4 /*yield*/, db.collection('nfts')
                                .countDocuments({ collection: nft.collection })];
                    case 3:
                        totalSupply = _a.sent();
                        rarityData = {
                            rank: nft.rarity_rank || 0,
                            score: nft.rarity_score || 0,
                            total_supply: totalSupply,
                            attributes: nft.rarity_traits || []
                        };
                        // Cache the result
                        return [4 /*yield*/, this.cacheNFTRarity(mintAddress, rarityData)];
                    case 4:
                        // Cache the result
                        _a.sent();
                        return [2 /*return*/, rarityData];
                    case 5:
                        error_3 = _a.sent();
                        logger_1.logger.error('Error getting NFT rarity:', error_3);
                        return [2 /*return*/, null];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.getCachedNFTRarity = function (mintAddress) {
        return __awaiter(this, void 0, void 0, function () {
            var cached, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.redis.get("rarity:nft:".concat(mintAddress))];
                    case 1:
                        cached = _a.sent();
                        return [2 /*return*/, cached ? JSON.parse(cached) : null];
                    case 2:
                        error_4 = _a.sent();
                        logger_1.logger.error('Error getting cached NFT rarity:', error_4);
                        return [2 /*return*/, null];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.cacheNFTRarity = function (mintAddress, rarityData) {
        return __awaiter(this, void 0, void 0, function () {
            var error_5;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.redis.setEx("rarity:nft:".concat(mintAddress), config_1.structuredConfig.redis.ttl * 4, // Cache for 4x longer
                            JSON.stringify(rarityData))];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 3];
                    case 2:
                        error_5 = _a.sent();
                        logger_1.logger.error('Error caching NFT rarity:', error_5);
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.getCollectionStats = function (collectionSymbol) {
        return __awaiter(this, void 0, void 0, function () {
            var db, stats, error_6;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts').aggregate([
                                { $match: { collection: collectionSymbol } },
                                {
                                    $group: {
                                        _id: '$collection',
                                        total_supply: { $sum: 1 },
                                        avg_rarity_score: { $avg: '$rarity_score' },
                                        max_rarity_score: { $max: '$rarity_score' },
                                        min_rarity_score: { $min: '$rarity_score' },
                                        listed_count: {
                                            $sum: { $cond: [{ $eq: ['$listed', true] }, 1, 0] }
                                        },
                                        avg_price: {
                                            $avg: { $cond: [{ $eq: ['$listed', true] }, '$price', null] }
                                        },
                                        floor_price: {
                                            $min: { $cond: [{ $eq: ['$listed', true] }, '$price', null] }
                                        }
                                    }
                                }
                            ]).toArray()];
                    case 1:
                        stats = _a.sent();
                        return [2 /*return*/, stats[0] || null];
                    case 2:
                        error_6 = _a.sent();
                        logger_1.logger.error('Error getting collection stats:', error_6);
                        return [2 /*return*/, null];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.getTopNFTsByRarity = function (collectionSymbol_1) {
        return __awaiter(this, arguments, void 0, function (collectionSymbol, limit) {
            var db, error_7;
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
                                .project({
                                mint_address: 1,
                                name: 1,
                                image: 1,
                                rarity_rank: 1,
                                rarity_score: 1,
                                price: 1,
                                listed: 1,
                                owner: 1
                            })
                                .toArray()];
                    case 1: return [2 /*return*/, _a.sent()];
                    case 2:
                        error_7 = _a.sent();
                        logger_1.logger.error('Error getting top NFTs by rarity:', error_7);
                        return [2 /*return*/, []];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.searchNFTsByRarity = function (collectionSymbol_1, minRank_1, maxRank_1, minScore_1, maxScore_1) {
        return __awaiter(this, arguments, void 0, function (collectionSymbol, minRank, maxRank, minScore, maxScore, limit, offset) {
            var db, query, error_8;
            if (limit === void 0) { limit = 20; }
            if (offset === void 0) { offset = 0; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        query = { collection: collectionSymbol };
                        if (minRank || maxRank) {
                            query.rarity_rank = {};
                            if (minRank)
                                query.rarity_rank.$gte = minRank;
                            if (maxRank)
                                query.rarity_rank.$lte = maxRank;
                        }
                        if (minScore || maxScore) {
                            query.rarity_score = {};
                            if (minScore)
                                query.rarity_score.$gte = minScore;
                            if (maxScore)
                                query.rarity_score.$lte = maxScore;
                        }
                        return [4 /*yield*/, db.collection('nfts')
                                .find(query)
                                .sort({ rarity_rank: 1 })
                                .skip(offset)
                                .limit(limit)
                                .toArray()];
                    case 1: return [2 /*return*/, _a.sent()];
                    case 2:
                        error_8 = _a.sent();
                        logger_1.logger.error('Error searching NFTs by rarity:', error_8);
                        return [2 /*return*/, []];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.getTraitAnalysis = function (collectionSymbol, traitType) {
        return __awaiter(this, void 0, void 0, function () {
            var db, analysis, totalSupply_1, error_9;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('nfts').aggregate([
                                { $match: { collection: collectionSymbol } },
                                { $unwind: '$attributes' },
                                { $match: { 'attributes.trait_type': traitType } },
                                {
                                    $group: {
                                        _id: '$attributes.value',
                                        count: { $sum: 1 },
                                        avg_rarity_score: { $avg: '$rarity_score' },
                                        min_rank: { $min: '$rarity_rank' },
                                        max_rank: { $max: '$rarity_rank' },
                                        floor_price: {
                                            $min: { $cond: [{ $eq: ['$listed', true] }, '$price', null] }
                                        }
                                    }
                                },
                                { $sort: { count: 1 } } // Sort by rarity (lowest count first)
                            ]).toArray()];
                    case 1:
                        analysis = _a.sent();
                        return [4 /*yield*/, db.collection('nfts')
                                .countDocuments({ collection: collectionSymbol })];
                    case 2:
                        totalSupply_1 = _a.sent();
                        return [2 /*return*/, analysis.map(function (item) { return ({
                                value: item._id,
                                count: item.count,
                                rarity_percentage: Math.round((item.count / totalSupply_1) * 10000) / 100,
                                avg_rarity_score: Math.round(item.avg_rarity_score * 100) / 100,
                                min_rank: item.min_rank,
                                max_rank: item.max_rank,
                                floor_price: item.floor_price
                            }); })];
                    case 3:
                        error_9 = _a.sent();
                        logger_1.logger.error('Error getting trait analysis:', error_9);
                        return [2 /*return*/, []];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    RarityService.prototype.cleanup = function () {
        return __awaiter(this, void 0, void 0, function () {
            var error_10;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 4, , 5]);
                        return [4 /*yield*/, this.redis.disconnect()];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.mongoClient.close()];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, this.arweaveService.cleanup()];
                    case 3:
                        _a.sent();
                        logger_1.logger.info('Rarity service cleanup completed');
                        return [3 /*break*/, 5];
                    case 4:
                        error_10 = _a.sent();
                        logger_1.logger.error('Error during cleanup:', error_10);
                        return [3 /*break*/, 5];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    return RarityService;
}());
exports.RarityService = RarityService;
exports.default = RarityService;
