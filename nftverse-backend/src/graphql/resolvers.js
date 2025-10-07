"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
exports.resolvers = void 0;
var web3_js_1 = require("@solana/web3.js");
var graphql_1 = require("graphql");
var logger_1 = require("../utils/logger");
var logger = (0, logger_1.createModuleLogger)('graphql-resolvers');
// Custom scalar resolvers
var DateType = new graphql_1.GraphQLScalarType({
    name: 'Date',
    description: 'Date custom scalar type',
    serialize: function (value) {
        return value instanceof Date ? value.toISOString() : null;
    },
    parseValue: function (value) {
        return new Date(value);
    },
    parseLiteral: function (ast) {
        return ast.kind === graphql_1.Kind.STRING ? new Date(ast.value) : null;
    },
});
var JSONType = new graphql_1.GraphQLScalarType({
    name: 'JSON',
    description: 'JSON custom scalar type',
    serialize: function (value) {
        return value;
    },
    parseValue: function (value) {
        return value;
    },
    parseLiteral: function (ast) {
        return ast.kind === graphql_1.Kind.STRING ? JSON.parse(ast.value) : null;
    },
});
// Helper functions
function validatePublicKey(address) {
    try {
        new web3_js_1.PublicKey(address);
        return true;
    }
    catch (_a) {
        return false;
    }
}
function buildPaginationInfo(page, limit, totalCount) {
    return __awaiter(this, void 0, void 0, function () {
        var totalPages;
        return __generator(this, function (_a) {
            totalPages = Math.ceil(totalCount / limit);
            return [2 /*return*/, {
                    hasNextPage: page < totalPages,
                    hasPreviousPage: page > 1,
                    startCursor: ((page - 1) * limit).toString(),
                    endCursor: (page * limit - 1).toString(),
                    page: page,
                    totalPages: totalPages,
                }];
        });
    });
}
exports.resolvers = {
    // Custom Scalars
    Date: DateType,
    JSON: JSONType,
    // Query Resolvers
    Query: {
        // NFT Queries
        nft: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var mintAddress, dbNFT, metaplex, nft, error_1;
            var _a, _b, _c, _d, _e;
            return __generator(this, function (_f) {
                switch (_f.label) {
                    case 0:
                        _f.trys.push([0, 3, , 4]);
                        mintAddress = args.mintAddress;
                        if (!validatePublicKey(mintAddress)) {
                            throw new Error('Invalid mint address');
                        }
                        logger.info("Fetching NFT: ".concat(mintAddress));
                        return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('nfts').findOne({
                                mintAddress: mintAddress,
                            }))];
                    case 1:
                        dbNFT = _f.sent();
                        if (dbNFT) {
                            return [2 /*return*/, {
                                    id: dbNFT._id.toString(),
                                    mintAddress: dbNFT.mintAddress,
                                    name: dbNFT.name,
                                    symbol: dbNFT.symbol,
                                    description: dbNFT.description,
                                    image: dbNFT.image,
                                    metadataUri: dbNFT.metadataUri,
                                    attributes: dbNFT.attributes || [],
                                    creators: dbNFT.creators || [],
                                    royalty: dbNFT.royalty || 0,
                                    supply: '1',
                                    owner: dbNFT.owner,
                                    updateAuthority: dbNFT.updateAuthority,
                                    listed: dbNFT.listed || false,
                                    listedAt: dbNFT.listedAt,
                                    createdAt: dbNFT.createdAt,
                                    updatedAt: dbNFT.updatedAt,
                                }];
                        }
                        metaplex = context.solana.metaplex;
                        return [4 /*yield*/, metaplex.nfts().findByMint({
                                mintAddress: new web3_js_1.PublicKey(mintAddress),
                            })];
                    case 2:
                        nft = _f.sent();
                        return [2 /*return*/, {
                                id: nft.address.toString(),
                                mintAddress: nft.address.toString(),
                                name: nft.name,
                                symbol: nft.symbol,
                                description: ((_b = nft.json) === null || _b === void 0 ? void 0 : _b.description) || '',
                                image: ((_c = nft.json) === null || _c === void 0 ? void 0 : _c.image) || '',
                                metadataUri: nft.uri,
                                attributes: ((_d = nft.json) === null || _d === void 0 ? void 0 : _d.attributes) || [],
                                creators: nft.creators || [],
                                royalty: nft.sellerFeeBasisPoints,
                                supply: nft.mint.supply.basisPoints.toString(),
                                owner: (_e = nft.mint.mintAuthorityAddress) === null || _e === void 0 ? void 0 : _e.toString(),
                                updateAuthority: nft.updateAuthorityAddress.toString(),
                                listed: false,
                                createdAt: new Date(),
                                updatedAt: new Date(),
                            }];
                    case 3:
                        error_1 = _f.sent();
                        logger.error("Failed to fetch NFT ".concat(args.mintAddress, ":"), error_1);
                        throw new Error("Failed to fetch NFT: ".concat(error_1 instanceof Error ? error_1.message : 'Unknown error'));
                    case 4: return [2 /*return*/];
                }
            });
        }); },
        nfts: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var page, limit, sortField, sortOrder, query, skip, sort, _a, nfts, totalCount, pageInfo, error_2;
            var _b, _c, _d, _e, _f, _g;
            return __generator(this, function (_h) {
                switch (_h.label) {
                    case 0:
                        _h.trys.push([0, 3, , 4]);
                        page = ((_b = args.pagination) === null || _b === void 0 ? void 0 : _b.page) || 1;
                        limit = Math.min(((_c = args.pagination) === null || _c === void 0 ? void 0 : _c.limit) || 20, 100);
                        sortField = ((_d = args.sort) === null || _d === void 0 ? void 0 : _d.field) || 'createdAt';
                        sortOrder = ((_e = args.sort) === null || _e === void 0 ? void 0 : _e.order) === 'ASC' ? 1 : -1;
                        query = {};
                        if (args.filter) {
                            if (args.filter.collection) {
                                query.symbol = args.filter.collection;
                            }
                            if (args.filter.owner) {
                                query.owner = args.filter.owner;
                            }
                            if (args.filter.creator) {
                                query['creators.address'] = args.filter.creator;
                            }
                            if (args.filter.priceMin || args.filter.priceMax) {
                                query.price = {};
                                if (args.filter.priceMin)
                                    query.price.$gte = args.filter.priceMin;
                                if (args.filter.priceMax)
                                    query.price.$lte = args.filter.priceMax;
                            }
                            if (args.filter.listed !== undefined) {
                                query.listed = args.filter.listed;
                            }
                        }
                        skip = (page - 1) * limit;
                        sort = {};
                        sort[sortField] = sortOrder;
                        return [4 /*yield*/, Promise.all([
                                (_f = context.db) === null || _f === void 0 ? void 0 : _f.collection('nfts').find(query).sort(sort).skip(skip).limit(limit).toArray(),
                                (_g = context.db) === null || _g === void 0 ? void 0 : _g.collection('nfts').countDocuments(query),
                            ])];
                    case 1:
                        _a = _h.sent(), nfts = _a[0], totalCount = _a[1];
                        return [4 /*yield*/, buildPaginationInfo(page, limit, totalCount || 0)];
                    case 2:
                        pageInfo = _h.sent();
                        return [2 /*return*/, {
                                nodes: (nfts || []).map(function (nft) { return ({
                                    id: nft._id.toString(),
                                    mintAddress: nft.mintAddress,
                                    name: nft.name,
                                    symbol: nft.symbol,
                                    description: nft.description,
                                    image: nft.image,
                                    metadataUri: nft.metadataUri,
                                    attributes: nft.attributes || [],
                                    creators: nft.creators || [],
                                    royalty: nft.royalty || 0,
                                    supply: '1',
                                    owner: nft.owner,
                                    updateAuthority: nft.updateAuthority,
                                    listed: nft.listed || false,
                                    listedAt: nft.listedAt,
                                    createdAt: nft.createdAt,
                                    updatedAt: nft.updatedAt,
                                }); }),
                                pageInfo: pageInfo,
                                totalCount: totalCount || 0,
                            }];
                    case 3:
                        error_2 = _h.sent();
                        logger.error('Failed to fetch NFTs:', error_2);
                        throw new Error("Failed to fetch NFTs: ".concat(error_2 instanceof Error ? error_2.message : 'Unknown error'));
                    case 4: return [2 /*return*/];
                }
            });
        }); },
        // Collection Queries
        collection: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var symbol, collection, error_3;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 2, , 3]);
                        symbol = args.symbol;
                        return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('collections').findOne({
                                symbol: symbol,
                            }))];
                    case 1:
                        collection = _b.sent();
                        if (!collection) {
                            throw new Error('Collection not found');
                        }
                        return [2 /*return*/, {
                                id: collection._id.toString(),
                                name: collection.name,
                                symbol: collection.symbol,
                                description: collection.description,
                                image: collection.image,
                                family: collection.family,
                                verified: collection.verified || false,
                                floorPrice: collection.floorPrice,
                                totalVolume: collection.totalVolume,
                                itemCount: collection.itemCount || 0,
                                createdAt: collection.createdAt,
                                updatedAt: collection.updatedAt,
                            }];
                    case 2:
                        error_3 = _b.sent();
                        logger.error("Failed to fetch collection ".concat(args.symbol, ":"), error_3);
                        throw new Error("Failed to fetch collection: ".concat(error_3 instanceof Error ? error_3.message : 'Unknown error'));
                    case 3: return [2 /*return*/];
                }
            });
        }); },
        collections: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var page, limit, query, skip, _a, collections, totalCount, pageInfo, error_4;
            var _b, _c, _d, _e;
            return __generator(this, function (_f) {
                switch (_f.label) {
                    case 0:
                        _f.trys.push([0, 3, , 4]);
                        page = ((_b = args.pagination) === null || _b === void 0 ? void 0 : _b.page) || 1;
                        limit = Math.min(((_c = args.pagination) === null || _c === void 0 ? void 0 : _c.limit) || 20, 100);
                        query = {};
                        if (args.featured !== undefined) {
                            query.featured = args.featured;
                        }
                        skip = (page - 1) * limit;
                        return [4 /*yield*/, Promise.all([
                                (_d = context.db) === null || _d === void 0 ? void 0 : _d.collection('collections').find(query).sort({ totalVolume: -1, createdAt: -1 }).skip(skip).limit(limit).toArray(),
                                (_e = context.db) === null || _e === void 0 ? void 0 : _e.collection('collections').countDocuments(query),
                            ])];
                    case 1:
                        _a = _f.sent(), collections = _a[0], totalCount = _a[1];
                        return [4 /*yield*/, buildPaginationInfo(page, limit, totalCount || 0)];
                    case 2:
                        pageInfo = _f.sent();
                        return [2 /*return*/, {
                                nodes: (collections || []).map(function (collection) { return ({
                                    id: collection._id.toString(),
                                    name: collection.name,
                                    symbol: collection.symbol,
                                    description: collection.description,
                                    image: collection.image,
                                    family: collection.family,
                                    verified: collection.verified || false,
                                    floorPrice: collection.floorPrice,
                                    totalVolume: collection.totalVolume,
                                    itemCount: collection.itemCount || 0,
                                    createdAt: collection.createdAt,
                                    updatedAt: collection.updatedAt,
                                }); }),
                                pageInfo: pageInfo,
                                totalCount: totalCount || 0,
                            }];
                    case 3:
                        error_4 = _f.sent();
                        logger.error('Failed to fetch collections:', error_4);
                        throw new Error("Failed to fetch collections: ".concat(error_4 instanceof Error ? error_4.message : 'Unknown error'));
                    case 4: return [2 /*return*/];
                }
            });
        }); },
        // User Queries
        user: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var walletAddress, user, error_5;
            var _a, _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _c.trys.push([0, 4, , 5]);
                        walletAddress = args.walletAddress;
                        if (!validatePublicKey(walletAddress)) {
                            throw new Error('Invalid wallet address');
                        }
                        return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('users').findOne({
                                walletAddress: walletAddress,
                            }))];
                    case 1:
                        user = _c.sent();
                        if (!!user) return [3 /*break*/, 3];
                        // Create user if doesn't exist
                        user = {
                            walletAddress: walletAddress,
                            verified: false,
                            totalVolume: 0,
                            createdAt: new Date(),
                            updatedAt: new Date(),
                        };
                        return [4 /*yield*/, ((_b = context.db) === null || _b === void 0 ? void 0 : _b.collection('users').insertOne(user))];
                    case 2:
                        _c.sent();
                        _c.label = 3;
                    case 3: return [2 /*return*/, {
                            id: user._id.toString(),
                            walletAddress: user.walletAddress,
                            username: user.username,
                            email: user.email,
                            avatar: user.avatar,
                            verified: user.verified || false,
                            totalVolume: user.totalVolume || 0,
                            createdAt: user.createdAt,
                            updatedAt: user.updatedAt,
                        }];
                    case 4:
                        error_5 = _c.sent();
                        logger.error("Failed to fetch user ".concat(args.walletAddress, ":"), error_5);
                        throw new Error("Failed to fetch user: ".concat(error_5 instanceof Error ? error_5.message : 'Unknown error'));
                    case 5: return [2 /*return*/];
                }
            });
        }); },
        // Marketplace Queries
        listings: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var page, limit, query, nfts, mintAddresses, skip, _a, listings, totalCount, pageInfo, error_6;
            var _b, _c, _d, _e, _f, _g;
            return __generator(this, function (_h) {
                switch (_h.label) {
                    case 0:
                        _h.trys.push([0, 5, , 6]);
                        page = ((_b = args.pagination) === null || _b === void 0 ? void 0 : _b.page) || 1;
                        limit = Math.min(((_c = args.pagination) === null || _c === void 0 ? void 0 : _c.limit) || 20, 100);
                        query = { status: 'active' };
                        if (!((_d = args.filter) === null || _d === void 0 ? void 0 : _d.collection)) return [3 /*break*/, 2];
                        return [4 /*yield*/, ((_e = context.db) === null || _e === void 0 ? void 0 : _e.collection('nfts').find({ symbol: args.filter.collection }).project({ mintAddress: 1 }).toArray())];
                    case 1:
                        nfts = _h.sent();
                        mintAddresses = (nfts === null || nfts === void 0 ? void 0 : nfts.map(function (nft) { return nft.mintAddress; })) || [];
                        query.mintAddress = { $in: mintAddresses };
                        _h.label = 2;
                    case 2:
                        skip = (page - 1) * limit;
                        return [4 /*yield*/, Promise.all([
                                (_f = context.db) === null || _f === void 0 ? void 0 : _f.collection('listings').find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
                                (_g = context.db) === null || _g === void 0 ? void 0 : _g.collection('listings').countDocuments(query),
                            ])];
                    case 3:
                        _a = _h.sent(), listings = _a[0], totalCount = _a[1];
                        return [4 /*yield*/, buildPaginationInfo(page, limit, totalCount || 0)];
                    case 4:
                        pageInfo = _h.sent();
                        return [2 /*return*/, {
                                nodes: (listings || []).map(function (listing) { return ({
                                    id: listing._id.toString(),
                                    price: listing.price,
                                    currency: listing.currency || 'SOL',
                                    status: listing.status.toUpperCase(),
                                    duration: listing.duration,
                                    createdAt: listing.createdAt,
                                    expiresAt: listing.expiresAt,
                                    soldAt: listing.soldAt,
                                }); }),
                                pageInfo: pageInfo,
                                totalCount: totalCount || 0,
                            }];
                    case 5:
                        error_6 = _h.sent();
                        logger.error('Failed to fetch listings:', error_6);
                        throw new Error("Failed to fetch listings: ".concat(error_6 instanceof Error ? error_6.message : 'Unknown error'));
                    case 6: return [2 /*return*/];
                }
            });
        }); },
        // Analytics Queries
        marketStats: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var collection, _a, timeframe, now, timeframeMs, since, pipeline, stats, floorPriceListing, listedCount, error_7;
            var _b, _c, _d, _e;
            return __generator(this, function (_f) {
                switch (_f.label) {
                    case 0:
                        _f.trys.push([0, 4, , 5]);
                        collection = args.collection, _a = args.timeframe, timeframe = _a === void 0 ? '24h' : _a;
                        now = new Date();
                        timeframeMs = {
                            '1h': 60 * 60 * 1000,
                            '24h': 24 * 60 * 60 * 1000,
                            '7d': 7 * 24 * 60 * 60 * 1000,
                            '30d': 30 * 24 * 60 * 60 * 1000,
                        }[timeframe] || 24 * 60 * 60 * 1000;
                        since = new Date(now.getTime() - timeframeMs);
                        pipeline = [
                            {
                                $match: __assign({ createdAt: { $gte: since } }, (collection && { collection: collection })),
                            },
                            {
                                $group: {
                                    _id: null,
                                    totalVolume: { $sum: '$price' },
                                    totalSales: { $sum: 1 },
                                    averagePrice: { $avg: '$price' },
                                    uniqueHolders: { $addToSet: '$buyer' },
                                },
                            },
                        ];
                        return [4 /*yield*/, ((_b = context.db) === null || _b === void 0 ? void 0 : _b.collection('transactions').aggregate(pipeline).toArray())];
                    case 1:
                        stats = ((_f.sent()) || [{}])[0];
                        return [4 /*yield*/, ((_c = context.db) === null || _c === void 0 ? void 0 : _c.collection('listings').find(__assign({ status: 'active' }, (collection && { collection: collection }))).sort({ price: 1 }).limit(1).toArray())];
                    case 2:
                        floorPriceListing = ((_f.sent()) || [{}])[0];
                        return [4 /*yield*/, ((_d = context.db) === null || _d === void 0 ? void 0 : _d.collection('listings').countDocuments(__assign({ status: 'active' }, (collection && { collection: collection }))))];
                    case 3:
                        listedCount = _f.sent();
                        return [2 /*return*/, {
                                totalVolume: stats.totalVolume || 0,
                                totalSales: stats.totalSales || 0,
                                averagePrice: stats.averagePrice || 0,
                                floorPrice: floorPriceListing.price || 0,
                                uniqueHolders: ((_e = stats.uniqueHolders) === null || _e === void 0 ? void 0 : _e.length) || 0,
                                listedCount: listedCount || 0,
                            }];
                    case 4:
                        error_7 = _f.sent();
                        logger.error('Failed to fetch market stats:', error_7);
                        throw new Error("Failed to fetch market stats: ".concat(error_7 instanceof Error ? error_7.message : 'Unknown error'));
                    case 5: return [2 /*return*/];
                }
            });
        }); },
        // Search
        search: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var query, type, pagination, page, limit, searchRegex, results, nfts, collections, users, error_8;
            var _a, _b, _c;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        _d.trys.push([0, 7, , 8]);
                        query = args.query, type = args.type, pagination = args.pagination;
                        page = (pagination === null || pagination === void 0 ? void 0 : pagination.page) || 1;
                        limit = Math.min((pagination === null || pagination === void 0 ? void 0 : pagination.limit) || 20, 100);
                        searchRegex = new RegExp(query, 'i');
                        results = {
                            nfts: [],
                            collections: [],
                            users: [],
                        };
                        if (!(!type || type === 'nfts')) return [3 /*break*/, 2];
                        return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('nfts').find({
                                $or: [
                                    { name: searchRegex },
                                    { description: searchRegex },
                                    { 'attributes.value': searchRegex },
                                ],
                            }).limit(limit).toArray())];
                    case 1:
                        nfts = _d.sent();
                        results.nfts = nfts || [];
                        _d.label = 2;
                    case 2:
                        if (!(!type || type === 'collections')) return [3 /*break*/, 4];
                        return [4 /*yield*/, ((_b = context.db) === null || _b === void 0 ? void 0 : _b.collection('collections').find({
                                $or: [
                                    { name: searchRegex },
                                    { description: searchRegex },
                                    { symbol: searchRegex },
                                ],
                            }).limit(limit).toArray())];
                    case 3:
                        collections = _d.sent();
                        results.collections = collections || [];
                        _d.label = 4;
                    case 4:
                        if (!(!type || type === 'users')) return [3 /*break*/, 6];
                        return [4 /*yield*/, ((_c = context.db) === null || _c === void 0 ? void 0 : _c.collection('users').find({
                                $or: [
                                    { username: searchRegex },
                                    { walletAddress: query },
                                ],
                            }).limit(limit).toArray())];
                    case 5:
                        users = _d.sent();
                        results.users = users || [];
                        _d.label = 6;
                    case 6: return [2 /*return*/, results];
                    case 7:
                        error_8 = _d.sent();
                        logger.error('Search failed:', error_8);
                        throw new Error("Search failed: ".concat(error_8 instanceof Error ? error_8.message : 'Unknown error'));
                    case 8: return [2 /*return*/];
                }
            });
        }); },
    },
    // Mutation Resolvers
    Mutation: {
        mintNFT: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var input;
            return __generator(this, function (_a) {
                try {
                    input = args.input;
                    logger.info("Minting NFT: ".concat(input.name));
                    // This would integrate with the REST API mint endpoint
                    // or directly call the minting service
                    return [2 /*return*/, {
                            success: false,
                            error: 'Minting via GraphQL not yet implemented. Use REST API /api/v1/nfts/mint',
                        }];
                }
                catch (error) {
                    logger.error('Mint NFT mutation failed:', error);
                    return [2 /*return*/, {
                            success: false,
                            error: error instanceof Error ? error.message : 'Minting failed',
                        }];
                }
                return [2 /*return*/];
            });
        }); },
        createListing: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var input;
            return __generator(this, function (_a) {
                try {
                    input = args.input;
                    logger.info("Creating listing for NFT: ".concat(input.mintAddress));
                    // This would integrate with the listing service
                    return [2 /*return*/, {
                            success: false,
                            error: 'Listing creation via GraphQL not yet implemented. Use REST API /api/v1/nfts/listings',
                        }];
                }
                catch (error) {
                    logger.error('Create listing mutation failed:', error);
                    return [2 /*return*/, {
                            success: false,
                            error: error instanceof Error ? error.message : 'Listing creation failed',
                        }];
                }
                return [2 /*return*/];
            });
        }); },
    },
    // Field Resolvers
    NFT: {
        collection: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var collection;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        if (!parent.collection)
                            return [2 /*return*/, null];
                        return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('collections').findOne({
                                symbol: parent.symbol,
                            }))];
                    case 1:
                        collection = _b.sent();
                        return [2 /*return*/, collection ? {
                                id: collection._id.toString(),
                                name: collection.name,
                                symbol: collection.symbol,
                                family: collection.family,
                                verified: collection.verified || false,
                            } : null];
                }
            });
        }); },
    },
    User: {
        nftsOwned: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var nfts;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('nfts').find({ owner: parent.walletAddress }).toArray())];
                    case 1:
                        nfts = _b.sent();
                        return [2 /*return*/, (nfts || []).map(function (nft) { return ({
                                id: nft._id.toString(),
                                mintAddress: nft.mintAddress,
                                name: nft.name,
                                symbol: nft.symbol,
                                image: nft.image,
                            }); })];
                }
            });
        }); },
        nftsCreated: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var nfts;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('nfts').find({ 'creators.address': parent.walletAddress }).toArray())];
                    case 1:
                        nfts = _b.sent();
                        return [2 /*return*/, (nfts || []).map(function (nft) { return ({
                                id: nft._id.toString(),
                                mintAddress: nft.mintAddress,
                                name: nft.name,
                                symbol: nft.symbol,
                                image: nft.image,
                            }); })];
                }
            });
        }); },
    },
    Listing: {
        nft: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var nft;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('nfts').findOne({
                            mintAddress: parent.mintAddress,
                        }))];
                    case 1:
                        nft = _b.sent();
                        return [2 /*return*/, nft ? {
                                id: nft._id.toString(),
                                mintAddress: nft.mintAddress,
                                name: nft.name,
                                symbol: nft.symbol,
                                image: nft.image,
                            } : null];
                }
            });
        }); },
        seller: function (parent, args, context) { return __awaiter(void 0, void 0, void 0, function () {
            var user;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, ((_a = context.db) === null || _a === void 0 ? void 0 : _a.collection('users').findOne({
                            walletAddress: parent.seller,
                        }))];
                    case 1:
                        user = _b.sent();
                        return [2 /*return*/, user ? {
                                id: user._id.toString(),
                                walletAddress: user.walletAddress,
                                username: user.username,
                            } : null];
                }
            });
        }); },
    },
};
exports.default = exports.resolvers;
