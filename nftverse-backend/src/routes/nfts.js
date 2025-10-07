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
exports.nftRoutes = void 0;
var zod_1 = require("zod");
var web3_js_1 = require("@solana/web3.js");
var solana_1 = require("../services/solana");
var logger_1 = require("../utils/logger");
var validation_1 = require("../utils/validation");
// Validation schemas using Zod
var MintNFTSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(32),
    symbol: zod_1.z.string().min(1).max(10),
    description: zod_1.z.string().max(500).optional(),
    image: zod_1.z.string().url(),
    attributes: zod_1.z.array(zod_1.z.object({
        trait_type: zod_1.z.string(),
        value: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]),
    })),
    collection: zod_1.z.object({
        name: zod_1.z.string(),
        family: zod_1.z.string(),
    }),
    properties: zod_1.z.object({
        files: zod_1.z.array(zod_1.z.any()).optional(),
        category: zod_1.z.string().optional(),
    }).optional(),
    creators: zod_1.z.array(zod_1.z.object({
        address: zod_1.z.string(),
        verified: zod_1.z.boolean(),
        share: zod_1.z.number().min(0).max(100),
    })).optional(),
    royalty: zod_1.z.number().min(0).max(10000).optional(),
    recipient: zod_1.z.string(),
});
var nftRoutes = function (fastify) { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        /**
         * POST /nfts/mint
         * Mint a new NFT with metadata upload to Arweave
         */
        fastify.post('/mint', {
            schema: {
                body: MintNFTSchema,
                response: {
                    200: {
                        type: 'object',
                        properties: {
                            success: { type: 'boolean' },
                            mintAddress: { type: 'string' },
                            signature: { type: 'string' },
                            metadataUri: { type: 'string' },
                            timestamp: { type: 'string' },
                        },
                    },
                    400: {
                        type: 'object',
                        properties: {
                            error: { type: 'string' },
                            message: { type: 'string' },
                            validation_errors: { type: 'array' },
                        },
                    },
                },
            },
        }, function (request, reply) { return __awaiter(void 0, void 0, void 0, function () {
            var startTime, validationErrors, _a, name_1, symbol, description, image, attributes, collection, properties, creators, royalty, recipient, metaplex, recipientPubkey, metadata, metadataUri, nftCreators, _b, nft, response, duration, error_1, duration;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        startTime = Date.now();
                        _c.label = 1;
                    case 1:
                        _c.trys.push([1, 4, , 5]);
                        validationErrors = validation_1.InputValidator.validateBody(request.body, validation_1.NFTValidationRules.mintNFT);
                        if (validationErrors.length > 0) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Validation Error',
                                    message: 'Invalid input data',
                                    validation_errors: validationErrors,
                                })];
                        }
                        _a = request.body, name_1 = _a.name, symbol = _a.symbol, description = _a.description, image = _a.image, attributes = _a.attributes, collection = _a.collection, properties = _a.properties, creators = _a.creators, royalty = _a.royalty, recipient = _a.recipient;
                        logger_1.logger.info("Minting NFT: ".concat(name_1, " for ").concat(recipient));
                        metaplex = (0, solana_1.getSolanaService)().metaplex;
                        recipientPubkey = new web3_js_1.PublicKey(recipient);
                        metadata = {
                            collection: {
                                name: collection.name,
                                family: collection.family,
                            },
                            name: name_1,
                            symbol: symbol,
                            description: description,
                            image: image,
                            attributes: attributes.map(function (attr) { return ({
                                trait_type: attr.trait_type,
                                value: attr.value.toString(),
                            }); }),
                            properties: {
                                files: [
                                    {
                                        uri: image,
                                        type: image.split('.').pop() || 'png',
                                    },
                                ],
                                category: 'image',
                            },
                        };
                        logger_1.logger.info('Uploading metadata to Arweave...');
                        return [4 /*yield*/, metaplex.nfts().uploadMetadata(metadata)];
                    case 2:
                        metadataUri = (_c.sent()).uri;
                        logger_1.logger.info("Metadata uploaded: ".concat(metadataUri));
                        nftCreators = (creators === null || creators === void 0 ? void 0 : creators.map(function (creator) { return ({
                            address: new web3_js_1.PublicKey(creator.address),
                            verified: creator.verified,
                            share: creator.share,
                        }); })) || [];
                        logger_1.logger.info('Creating NFT on-chain...');
                        return [4 /*yield*/, metaplex.nfts().create({
                                uri: metadataUri,
                                name: name_1,
                                symbol: symbol,
                                sellerFeeBasisPoints: royalty || 500,
                                creators: nftCreators,
                                collection: collection ? new web3_js_1.PublicKey(collection.family) : undefined,
                                uses: undefined,
                                isMutable: true,
                                maxSupply: 1,
                                tokenOwner: recipientPubkey,
                            })];
                    case 3:
                        _b = _c.sent(), nft = _b.nft, response = _b.response;
                        duration = Date.now() - startTime;
                        logger_1.logger.info("NFT minted successfully in ".concat(duration, "ms: ").concat(nft.address));
                        return [2 /*return*/, reply.send({
                                success: true,
                                mintAddress: nft.address.toString(),
                                signature: response.signature,
                                metadataUri: metadataUri,
                                timestamp: new Date().toISOString(),
                            })];
                    case 4:
                        error_1 = _c.sent();
                        duration = Date.now() - startTime;
                        logger_1.logger.error({ error: error_1.message, stack: error_1.stack, duration: duration }, 'Error minting NFT');
                        return [2 /*return*/, reply.status(500).send({
                                error: 'Minting Error',
                                message: error_1.message,
                            })];
                    case 5: return [2 /*return*/];
                }
            });
        }); });
        /**
         * GET /nfts/:mintAddress
         * Get NFT details by mint address
         */
        fastify.get('/:mintAddress', {
            schema: {
                params: {
                    type: 'object',
                    properties: {
                        mintAddress: { type: 'string' },
                    },
                    required: ['mintAddress'],
                },
            },
        }, function (request, reply) { return __awaiter(void 0, void 0, void 0, function () {
            var mintAddress, metaplex, mintPubkey, nft, metadata, response, metadataError_1, error_2;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 7, , 8]);
                        mintAddress = request.params.mintAddress;
                        try {
                            new web3_js_1.PublicKey(mintAddress);
                        }
                        catch (error) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Invalid mint address',
                                    message: 'The provided mint address is not a valid Solana address',
                                })];
                        }
                        logger_1.logger.info("Fetching NFT details for: ".concat(mintAddress));
                        metaplex = (0, solana_1.getSolanaService)().metaplex;
                        mintPubkey = new web3_js_1.PublicKey(mintAddress);
                        return [4 /*yield*/, metaplex.nfts().findByMint({ mintAddress: mintPubkey })];
                    case 1:
                        nft = _b.sent();
                        if (!nft) {
                            return [2 /*return*/, reply.status(404).send({
                                    error: 'NFT not found',
                                    message: 'No NFT found with the provided mint address',
                                })];
                        }
                        metadata = null;
                        if (!nft.uri) return [3 /*break*/, 6];
                        _b.label = 2;
                    case 2:
                        _b.trys.push([2, 5, , 6]);
                        return [4 /*yield*/, fetch(nft.uri)];
                    case 3:
                        response = _b.sent();
                        return [4 /*yield*/, response.json()];
                    case 4:
                        metadata = _b.sent();
                        return [3 /*break*/, 6];
                    case 5:
                        metadataError_1 = _b.sent();
                        logger_1.logger.warn("Failed to fetch metadata from ".concat(nft.uri, ":"), metadataError_1);
                        return [3 /*break*/, 6];
                    case 6: return [2 /*return*/, reply.send({
                            mintAddress: nft.address.toString(),
                            name: nft.name,
                            symbol: nft.symbol,
                            description: (metadata === null || metadata === void 0 ? void 0 : metadata.description) || '',
                            image: (metadata === null || metadata === void 0 ? void 0 : metadata.image) || '',
                            attributes: (metadata === null || metadata === void 0 ? void 0 : metadata.attributes) || [],
                            collection: (metadata === null || metadata === void 0 ? void 0 : metadata.collection) || null,
                            creators: ((_a = nft.creators) === null || _a === void 0 ? void 0 : _a.map(function (creator) { return ({
                                address: creator.address.toString(),
                                verified: creator.verified,
                                share: creator.share,
                            }); })) || [],
                            owner: '',
                            metadata: metadata || {},
                            uri: nft.uri,
                            royalty: nft.sellerFeeBasisPoints || 0,
                        })];
                    case 7:
                        error_2 = _b.sent();
                        logger_1.logger.error({ error: error_2.message, stack: error_2.stack }, 'Error fetching NFT details');
                        return [2 /*return*/, reply.status(500).send({
                                error: 'Fetch Error',
                                message: error_2.message,
                            })];
                    case 8: return [2 /*return*/];
                }
            });
        }); });
        return [2 /*return*/];
    });
}); };
exports.nftRoutes = nftRoutes;
