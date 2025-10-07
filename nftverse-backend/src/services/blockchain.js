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
exports.BlockchainService = void 0;
var web3_js_1 = require("@solana/web3.js");
var js_1 = require("@metaplex-foundation/js");
var mongodb_1 = require("mongodb");
var ws_1 = require("ws");
var logger_1 = require("../utils/logger");
var config_1 = require("../config");
var BlockchainService = /** @class */ (function () {
    function BlockchainService() {
        this.logSubscriptions = new Map();
        this.changeStreams = new Map();
        this.connection = new web3_js_1.Connection(config_1.structuredConfig.solana.rpcUrl, 'confirmed');
        this.metaplex = js_1.Metaplex.make(this.connection);
        this.mongoClient = new mongodb_1.MongoClient(config_1.structuredConfig.mongodb.uri);
        this.wsServer = new ws_1.WebSocketServer({ port: config_1.structuredConfig.ws.port || 8081 });
        this.initialize();
    }
    BlockchainService.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.mongoClient.connect()];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.setupIndexes()];
                    case 2:
                        _a.sent();
                        this.setupWebSocketServer();
                        this.setupChangeStreams();
                        this.subscribeToProgram();
                        logger_1.logger.info('Blockchain service initialized');
                        return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.setupIndexes = function () {
        return __awaiter(this, void 0, void 0, function () {
            var db;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        // Create indexes for fast queries
                        return [4 /*yield*/, db.collection('nfts').createIndex({ mint_address: 1 }, { unique: true })];
                    case 1:
                        // Create indexes for fast queries
                        _a.sent();
                        return [4 /*yield*/, db.collection('listings').createIndex({ mint_address: 1 })];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, db.collection('transactions').createIndex({ signature: 1 }, { unique: true })];
                    case 3:
                        _a.sent();
                        return [4 /*yield*/, db.collection('transactions').createIndex({ mint_address: 1 })];
                    case 4:
                        _a.sent();
                        return [4 /*yield*/, db.collection('transactions').createIndex({ block_time: -1 })];
                    case 5:
                        _a.sent();
                        logger_1.logger.info('Database indexes created');
                        return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.setupWebSocketServer = function () {
        var _this = this;
        this.wsServer.on('connection', function (ws) {
            logger_1.logger.info('New WebSocket connection established');
            ws.on('message', function (message) {
                try {
                    var data = JSON.parse(message);
                    _this.handleWebSocketMessage(ws, data);
                }
                catch (error) {
                    logger_1.logger.error('Invalid WebSocket message:', error);
                }
            });
            ws.on('close', function () {
                logger_1.logger.info('WebSocket connection closed');
            });
            ws.on('error', function (error) {
                logger_1.logger.error('WebSocket error:', error);
            });
        });
        logger_1.logger.info("WebSocket server listening on port ".concat(config_1.structuredConfig.ws.port || 8081));
    };
    BlockchainService.prototype.handleWebSocketMessage = function (ws, data) {
        switch (data.type) {
            case 'subscribe':
                // Subscribe to specific events
                if (data.events) {
                    ws.send(JSON.stringify({ type: 'subscribed', events: data.events }));
                }
                break;
            case 'unsubscribe':
                // Unsubscribe from events
                ws.send(JSON.stringify({ type: 'unsubscribed' }));
                break;
            default:
                ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
        }
    };
    BlockchainService.prototype.setupChangeStreams = function () {
        var _this = this;
        var db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
        // Watch NFTs collection
        var nftsStream = db.collection('nfts').watch([
            { $match: { 'fullDocument.mint_address': { $exists: true } } }
        ]);
        nftsStream.on('change', function (change) {
            _this.broadcastEvent({
                type: 'nft_change',
                operation: change.operationType,
                data: change.fullDocument
            });
        });
        this.changeStreams.set('nfts', nftsStream);
        // Watch listings collection
        var listingsStream = db.collection('listings').watch([
            { $match: { 'fullDocument.mint_address': { $exists: true } } }
        ]);
        listingsStream.on('change', function (change) {
            _this.broadcastEvent({
                type: 'listing_change',
                operation: change.operationType,
                data: change.fullDocument
            });
        });
        this.changeStreams.set('listings', listingsStream);
        // Watch transactions collection
        var transactionsStream = db.collection('transactions').watch([
            { $match: { 'fullDocument.signature': { $exists: true } } }
        ]);
        transactionsStream.on('change', function (change) {
            _this.broadcastEvent({
                type: 'transaction_change',
                operation: change.operationType,
                data: change.fullDocument
            });
        });
        this.changeStreams.set('transactions', transactionsStream);
        logger_1.logger.info('Change streams setup complete');
    };
    BlockchainService.prototype.subscribeToProgram = function () {
        var _this = this;
        if (!config_1.structuredConfig.solana.programId) {
            logger_1.logger.warn('Program ID not configured, skipping program log subscription');
            return;
        }
        var programId = new web3_js_1.PublicKey(config_1.structuredConfig.solana.programId);
        var subscriptionId = this.connection.onLogs(programId, function (logs, context) {
            _this.handleProgramLogs(logs, context);
        }, 'confirmed');
        this.logSubscriptions.set('main_program', subscriptionId);
        logger_1.logger.info("Subscribed to program logs: ".concat(config_1.structuredConfig.solana.programId));
    };
    BlockchainService.prototype.handleProgramLogs = function (logs, context) {
        return __awaiter(this, void 0, void 0, function () {
            var signature, logMessages, events, _i, events_1, event_1, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 5, , 6]);
                        signature = logs.signature;
                        logMessages = logs.logs;
                        events = this.parseLogMessages(logMessages);
                        _i = 0, events_1 = events;
                        _a.label = 1;
                    case 1:
                        if (!(_i < events_1.length)) return [3 /*break*/, 4];
                        event_1 = events_1[_i];
                        return [4 /*yield*/, this.processBlockchainEvent(__assign(__assign({}, event_1), { signature: signature, block_time: context.slot || Date.now() }))];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4: return [3 /*break*/, 6];
                    case 5:
                        error_1 = _a.sent();
                        logger_1.logger.error('Error handling program logs:', error_1);
                        return [3 /*break*/, 6];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.parseLogMessages = function (logs) {
        var events = [];
        for (var _i = 0, logs_1 = logs; _i < logs_1.length; _i++) {
            var log = logs_1[_i];
            // Parse mint events
            if (log.includes('MintNFT')) {
                var mintMatch = log.match(/MintNFT: (\w+)/);
                if (mintMatch) {
                    events.push({
                        type: 'mint',
                        mint_address: mintMatch[1],
                        data: { log: log }
                    });
                }
            }
            // Parse listing events
            if (log.includes('ListNFT')) {
                var listMatch = log.match(/ListNFT: (\w+) price: ([\d.]+)/);
                if (listMatch) {
                    events.push({
                        type: 'list',
                        mint_address: listMatch[1],
                        data: { price: parseFloat(listMatch[2]), log: log }
                    });
                }
            }
            // Parse buy events
            if (log.includes('BuyNFT')) {
                var buyMatch = log.match(/BuyNFT: (\w+) buyer: (\w+) price: ([\d.]+)/);
                if (buyMatch) {
                    events.push({
                        type: 'buy',
                        mint_address: buyMatch[1],
                        data: {
                            buyer: buyMatch[2],
                            price: parseFloat(buyMatch[3]),
                            log: log
                        }
                    });
                }
            }
            // Parse transfer events
            if (log.includes('Transfer')) {
                var transferMatch = log.match(/Transfer: (\w+) from: (\w+) to: (\w+)/);
                if (transferMatch) {
                    events.push({
                        type: 'transfer',
                        mint_address: transferMatch[1],
                        data: {
                            from: transferMatch[2],
                            to: transferMatch[3],
                            log: log
                        }
                    });
                }
            }
        }
        return events;
    };
    BlockchainService.prototype.processBlockchainEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var db, _a, error_2;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 12, , 13]);
                        // Store transaction
                        return [4 /*yield*/, db.collection('transactions').insertOne({
                                signature: event.signature,
                                type: event.type,
                                mint_address: event.mint_address,
                                block_time: event.block_time,
                                data: event.data,
                                status: 'confirmed',
                                created_at: new Date()
                            })];
                    case 2:
                        // Store transaction
                        _b.sent();
                        _a = event.type;
                        switch (_a) {
                            case 'mint': return [3 /*break*/, 3];
                            case 'list': return [3 /*break*/, 5];
                            case 'buy': return [3 /*break*/, 7];
                            case 'transfer': return [3 /*break*/, 9];
                        }
                        return [3 /*break*/, 11];
                    case 3: return [4 /*yield*/, this.handleMintEvent(event)];
                    case 4:
                        _b.sent();
                        return [3 /*break*/, 11];
                    case 5: return [4 /*yield*/, this.handleListEvent(event)];
                    case 6:
                        _b.sent();
                        return [3 /*break*/, 11];
                    case 7: return [4 /*yield*/, this.handleBuyEvent(event)];
                    case 8:
                        _b.sent();
                        return [3 /*break*/, 11];
                    case 9: return [4 /*yield*/, this.handleTransferEvent(event)];
                    case 10:
                        _b.sent();
                        return [3 /*break*/, 11];
                    case 11:
                        logger_1.logger.info("Processed ".concat(event.type, " event for ").concat(event.mint_address));
                        return [3 /*break*/, 13];
                    case 12:
                        error_2 = _b.sent();
                        logger_1.logger.error('Error processing blockchain event:', error_2);
                        return [3 /*break*/, 13];
                    case 13: return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.handleMintEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var db, nft, metadata, error_3;
            var _a, _b, _c, _d, _e, _f;
            return __generator(this, function (_g) {
                switch (_g.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        _g.label = 1;
                    case 1:
                        _g.trys.push([1, 4, , 5]);
                        return [4 /*yield*/, this.metaplex.nfts().findByMint({
                                mintAddress: new web3_js_1.PublicKey(event.mint_address)
                            })];
                    case 2:
                        nft = _g.sent();
                        metadata = nft.json || {};
                        // Store NFT data
                        return [4 /*yield*/, db.collection('nfts').insertOne({
                                mint_address: event.mint_address,
                                name: metadata.name || 'Unknown',
                                symbol: metadata.symbol || '',
                                description: metadata.description || '',
                                image: metadata.image || '',
                                collection: ((_b = (_a = nft.collection) === null || _a === void 0 ? void 0 : _a.address) === null || _b === void 0 ? void 0 : _b.toString()) || null,
                                owner: ((_e = (_d = (_c = nft.owners) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.address) === null || _e === void 0 ? void 0 : _e.toString()) || null,
                                metadata_uri: nft.uri || '',
                                attributes: metadata.attributes || [],
                                verified: ((_f = nft.collection) === null || _f === void 0 ? void 0 : _f.verified) || false,
                                listed: false,
                                created_at: new Date(),
                                updated_at: new Date()
                            })];
                    case 3:
                        // Store NFT data
                        _g.sent();
                        return [3 /*break*/, 5];
                    case 4:
                        error_3 = _g.sent();
                        logger_1.logger.error("Error handling mint event for ".concat(event.mint_address, ":"), error_3);
                        return [3 /*break*/, 5];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.handleListEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var db;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('listings').insertOne({
                                mint_address: event.mint_address,
                                seller: event.data.seller || 'unknown',
                                price: event.data.price,
                                currency: 'SOL',
                                marketplace: 'nftverse',
                                active: true,
                                signature: event.signature,
                                created_at: new Date(),
                                expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
                            })];
                    case 1:
                        _a.sent();
                        // Update NFT listing status
                        return [4 /*yield*/, db.collection('nfts').updateOne({ mint_address: event.mint_address }, {
                                $set: {
                                    listed: true,
                                    price: event.data.price,
                                    updated_at: new Date()
                                }
                            })];
                    case 2:
                        // Update NFT listing status
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.handleBuyEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var db;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        // Deactivate listing
                        return [4 /*yield*/, db.collection('listings').updateMany({ mint_address: event.mint_address, active: true }, {
                                $set: {
                                    active: false,
                                    buyer: event.data.buyer,
                                    sold_at: new Date()
                                }
                            })];
                    case 1:
                        // Deactivate listing
                        _a.sent();
                        // Update NFT ownership and listing status
                        return [4 /*yield*/, db.collection('nfts').updateOne({ mint_address: event.mint_address }, {
                                $set: {
                                    owner: event.data.buyer,
                                    listed: false,
                                    last_sale_price: event.data.price,
                                    updated_at: new Date()
                                }
                            })];
                    case 2:
                        // Update NFT ownership and listing status
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.handleTransferEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var db;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        // Update NFT ownership
                        return [4 /*yield*/, db.collection('nfts').updateOne({ mint_address: event.mint_address }, {
                                $set: {
                                    owner: event.data.to,
                                    updated_at: new Date()
                                }
                            })];
                    case 1:
                        // Update NFT ownership
                        _a.sent();
                        // Deactivate any active listings if transferred
                        return [4 /*yield*/, db.collection('listings').updateMany({ mint_address: event.mint_address, active: true }, { $set: { active: false, transferred_at: new Date() } })];
                    case 2:
                        // Deactivate any active listings if transferred
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.broadcastEvent = function (event) {
        var message = JSON.stringify(event);
        this.wsServer.clients.forEach(function (client) {
            if (client.readyState === ws_1.WebSocket.OPEN) {
                client.send(message);
            }
        });
    };
    BlockchainService.prototype.getRecentTransactions = function () {
        return __awaiter(this, arguments, void 0, function (limit) {
            var db;
            if (limit === void 0) { limit = 50; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('transactions')
                                .find({})
                                .sort({ block_time: -1 })
                                .limit(limit)
                                .toArray()];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    BlockchainService.prototype.getTransactionsByMint = function (mintAddress) {
        return __awaiter(this, void 0, void 0, function () {
            var db;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('transactions')
                                .find({ mint_address: mintAddress })
                                .sort({ block_time: -1 })
                                .toArray()];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    BlockchainService.prototype.subscribeToMint = function (mintAddress, callback) {
        return __awaiter(this, void 0, void 0, function () {
            var mintPubkey, subscriptionId;
            return __generator(this, function (_a) {
                mintPubkey = new web3_js_1.PublicKey(mintAddress);
                subscriptionId = this.connection.onAccountChange(mintPubkey, function (accountInfo, context) {
                    callback({
                        mint_address: mintAddress,
                        account_info: accountInfo,
                        context: context
                    });
                }, 'confirmed');
                this.logSubscriptions.set("mint_".concat(mintAddress), subscriptionId);
                return [2 /*return*/, subscriptionId];
            });
        });
    };
    BlockchainService.prototype.unsubscribeFromMint = function (mintAddress) {
        return __awaiter(this, void 0, void 0, function () {
            var subscriptionId;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        subscriptionId = this.logSubscriptions.get("mint_".concat(mintAddress));
                        if (!subscriptionId) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.connection.removeAccountChangeListener(subscriptionId)];
                    case 1:
                        _a.sent();
                        this.logSubscriptions.delete("mint_".concat(mintAddress));
                        _a.label = 2;
                    case 2: return [2 /*return*/];
                }
            });
        });
    };
    BlockchainService.prototype.cleanup = function () {
        return __awaiter(this, void 0, void 0, function () {
            var _i, _a, _b, key, subscriptionId, error_4, _c, _d, _e, key, stream, error_5;
            return __generator(this, function (_f) {
                switch (_f.label) {
                    case 0:
                        _i = 0, _a = this.logSubscriptions;
                        _f.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 9];
                        _b = _a[_i], key = _b[0], subscriptionId = _b[1];
                        _f.label = 2;
                    case 2:
                        _f.trys.push([2, 7, , 8]);
                        if (!key.startsWith('mint_')) return [3 /*break*/, 4];
                        return [4 /*yield*/, this.connection.removeAccountChangeListener(subscriptionId)];
                    case 3:
                        _f.sent();
                        return [3 /*break*/, 6];
                    case 4: return [4 /*yield*/, this.connection.removeOnLogsListener(subscriptionId)];
                    case 5:
                        _f.sent();
                        _f.label = 6;
                    case 6: return [3 /*break*/, 8];
                    case 7:
                        error_4 = _f.sent();
                        logger_1.logger.error("Error removing subscription ".concat(key, ":"), error_4);
                        return [3 /*break*/, 8];
                    case 8:
                        _i++;
                        return [3 /*break*/, 1];
                    case 9:
                        _c = 0, _d = this.changeStreams;
                        _f.label = 10;
                    case 10:
                        if (!(_c < _d.length)) return [3 /*break*/, 15];
                        _e = _d[_c], key = _e[0], stream = _e[1];
                        _f.label = 11;
                    case 11:
                        _f.trys.push([11, 13, , 14]);
                        return [4 /*yield*/, stream.close()];
                    case 12:
                        _f.sent();
                        return [3 /*break*/, 14];
                    case 13:
                        error_5 = _f.sent();
                        logger_1.logger.error("Error closing change stream ".concat(key, ":"), error_5);
                        return [3 /*break*/, 14];
                    case 14:
                        _c++;
                        return [3 /*break*/, 10];
                    case 15:
                        // Close WebSocket server
                        this.wsServer.close();
                        // Close MongoDB connection
                        return [4 /*yield*/, this.mongoClient.close()];
                    case 16:
                        // Close MongoDB connection
                        _f.sent();
                        logger_1.logger.info('Blockchain service cleanup completed');
                        return [2 /*return*/];
                }
            });
        });
    };
    return BlockchainService;
}());
exports.BlockchainService = BlockchainService;
exports.default = BlockchainService;
