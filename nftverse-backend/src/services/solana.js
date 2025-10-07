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
exports.initializeSolana = initializeSolana;
exports.getSolanaService = getSolanaService;
exports.createCustomConnection = createCustomConnection;
exports.getNetworkStats = getNetworkStats;
exports.getAccountInfo = getAccountInfo;
exports.sendAndConfirmTransaction = sendAndConfirmTransaction;
exports.getBalance = getBalance;
exports.isValidPublicKey = isValidPublicKey;
exports.getRecentBlockhash = getRecentBlockhash;
var web3_js_1 = require("@solana/web3.js");
var js_1 = require("@metaplex-foundation/js");
var config_1 = require("../config");
var logger_1 = require("../utils/logger");
var logger = (0, logger_1.createModuleLogger)('solana-service');
var solanaServiceInstance = null;
/**
 * Initialize Solana connection and services
 */
function initializeSolana() {
    return __awaiter(this, void 0, void 0, function () {
        var connection, version, programId, serverKeypair, privateKeyArray, metaplexBuilder, metaplex, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (solanaServiceInstance) {
                        return [2 /*return*/, solanaServiceInstance];
                    }
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 4]);
                    logger.info('Initializing Solana connection...');
                    connection = new web3_js_1.Connection(config_1.config.SOLANA_RPC_URL, {
                        commitment: 'confirmed',
                        confirmTransactionInitialTimeout: 30000,
                        wsEndpoint: config_1.config.SOLANA_RPC_URL.replace('https://', 'wss://').replace('http://', 'ws://'),
                    });
                    return [4 /*yield*/, connection.getVersion()];
                case 2:
                    version = _a.sent();
                    logger.info("Connected to Solana cluster: ".concat(version['solana-core']));
                    programId = new web3_js_1.PublicKey(config_1.config.NFTVERSE_PROGRAM_ID);
                    logger.info("NFTVerse Program ID: ".concat(programId.toString()));
                    serverKeypair = void 0;
                    if (config_1.config.WALLET_PRIVATE_KEY) {
                        try {
                            privateKeyArray = JSON.parse(config_1.config.WALLET_PRIVATE_KEY);
                            serverKeypair = web3_js_1.Keypair.fromSecretKey(Uint8Array.from(privateKeyArray));
                            logger.info("Server wallet: ".concat(serverKeypair.publicKey.toString()));
                        }
                        catch (error) {
                            logger.warn('Invalid server wallet private key format');
                        }
                    }
                    metaplexBuilder = js_1.Metaplex.make(connection);
                    if (serverKeypair) {
                        metaplexBuilder.use((0, js_1.keypairIdentity)(serverKeypair));
                    }
                    // Configure Bundlr for metadata storage
                    metaplexBuilder.use((0, js_1.bundlrStorage)({
                        address: config_1.config.BUNDLR_URL,
                        providerUrl: config_1.config.SOLANA_RPC_URL,
                        timeout: 60000,
                    }));
                    metaplex = metaplexBuilder;
                    logger.info('Metaplex initialized successfully');
                    solanaServiceInstance = {
                        connection: connection,
                        metaplex: metaplex,
                        programId: programId,
                        serverKeypair: serverKeypair,
                    };
                    logger.info('✅ Solana service initialized successfully');
                    return [2 /*return*/, solanaServiceInstance];
                case 3:
                    error_1 = _a.sent();
                    logger.error('Failed to initialize Solana service:', error_1);
                    throw new Error("Solana initialization failed: ".concat(error_1 instanceof Error ? error_1.message : 'Unknown error'));
                case 4: return [2 /*return*/];
            }
        });
    });
}
/**
 * Get existing Solana service instance
 */
function getSolanaService() {
    if (!solanaServiceInstance) {
        throw new Error('Solana service not initialized. Call initializeSolana() first.');
    }
    return solanaServiceInstance;
}
/**
 * Create a connection with custom configuration
 */
function createCustomConnection(rpcUrl, commitment) {
    if (commitment === void 0) { commitment = 'confirmed'; }
    return new web3_js_1.Connection(rpcUrl, {
        commitment: commitment,
        confirmTransactionInitialTimeout: 30000,
    });
}
/**
 * Get current network stats
 */
function getNetworkStats() {
    return __awaiter(this, void 0, void 0, function () {
        var connection, _a, slot, blockHeight, epochInfo, supply, version;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    connection = getSolanaService().connection;
                    return [4 /*yield*/, Promise.all([
                            connection.getSlot(),
                            connection.getBlockHeight(),
                            connection.getEpochInfo(),
                            connection.getTotalSupply(),
                            connection.getVersion(),
                        ])];
                case 1:
                    _a = _b.sent(), slot = _a[0], blockHeight = _a[1], epochInfo = _a[2], supply = _a[3], version = _a[4];
                    return [2 /*return*/, {
                            slot: slot,
                            blockHeight: blockHeight,
                            epochInfo: epochInfo,
                            supply: supply,
                            version: version,
                        }];
            }
        });
    });
}
/**
 * Get account info with error handling
 */
function getAccountInfo(publicKey) {
    return __awaiter(this, void 0, void 0, function () {
        var connection, pubkey, accountInfo, error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    connection = getSolanaService().connection;
                    pubkey = typeof publicKey === 'string' ? new web3_js_1.PublicKey(publicKey) : publicKey;
                    return [4 /*yield*/, connection.getAccountInfo(pubkey)];
                case 1:
                    accountInfo = _a.sent();
                    return [2 /*return*/, accountInfo];
                case 2:
                    error_2 = _a.sent();
                    logger.error("Failed to get account info for ".concat(publicKey, ":"), error_2);
                    throw error_2;
                case 3: return [2 /*return*/];
            }
        });
    });
}
/**
 * Send and confirm transaction with retries
 */
function sendAndConfirmTransaction(transaction_1, signers_1) {
    return __awaiter(this, arguments, void 0, function (transaction, signers, maxRetries) {
        var connection, lastError, _loop_1, attempt, state_1;
        if (maxRetries === void 0) { maxRetries = 3; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    connection = getSolanaService().connection;
                    lastError = null;
                    _loop_1 = function (attempt) {
                        var signature, confirmation, _b, _c, error_3;
                        var _d;
                        return __generator(this, function (_e) {
                            switch (_e.label) {
                                case 0:
                                    _e.trys.push([0, 4, , 7]);
                                    logger.info("Sending transaction (attempt ".concat(attempt, "/").concat(maxRetries, ")"));
                                    return [4 /*yield*/, connection.sendTransaction(transaction, {
                                            skipPreflight: false,
                                            preflightCommitment: 'confirmed',
                                        })];
                                case 1:
                                    signature = _e.sent();
                                    logger.info("Transaction sent: ".concat(signature));
                                    _c = (_b = connection).confirmTransaction;
                                    _d = {
                                        signature: signature,
                                        blockhash: transaction.message.recentBlockhash
                                    };
                                    return [4 /*yield*/, connection.getBlockHeight()];
                                case 2: return [4 /*yield*/, _c.apply(_b, [(_d.lastValidBlockHeight = (_e.sent()) + 150,
                                            _d)])];
                                case 3:
                                    confirmation = _e.sent();
                                    if (confirmation.value.err) {
                                        throw new Error("Transaction failed: ".concat(JSON.stringify(confirmation.value.err)));
                                    }
                                    logger.info("Transaction confirmed: ".concat(signature));
                                    return [2 /*return*/, { value: signature }];
                                case 4:
                                    error_3 = _e.sent();
                                    lastError = error_3 instanceof Error ? error_3 : new Error('Unknown transaction error');
                                    logger.warn("Transaction attempt ".concat(attempt, " failed:"), lastError.message);
                                    if (!(attempt < maxRetries)) return [3 /*break*/, 6];
                                    // Wait before retry
                                    return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 1000 * attempt); })];
                                case 5:
                                    // Wait before retry
                                    _e.sent();
                                    _e.label = 6;
                                case 6: return [3 /*break*/, 7];
                                case 7: return [2 /*return*/];
                            }
                        });
                    };
                    attempt = 1;
                    _a.label = 1;
                case 1:
                    if (!(attempt <= maxRetries)) return [3 /*break*/, 4];
                    return [5 /*yield**/, _loop_1(attempt)];
                case 2:
                    state_1 = _a.sent();
                    if (typeof state_1 === "object")
                        return [2 /*return*/, state_1.value];
                    _a.label = 3;
                case 3:
                    attempt++;
                    return [3 /*break*/, 1];
                case 4: throw lastError || new Error('Transaction failed after all retries');
            }
        });
    });
}
/**
 * Get balance in SOL
 */
function getBalance(publicKey) {
    return __awaiter(this, void 0, void 0, function () {
        var connection, pubkey, balance;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    connection = getSolanaService().connection;
                    pubkey = typeof publicKey === 'string' ? new web3_js_1.PublicKey(publicKey) : publicKey;
                    return [4 /*yield*/, connection.getBalance(pubkey)];
                case 1:
                    balance = _a.sent();
                    return [2 /*return*/, balance / 1e9]; // Convert lamports to SOL
            }
        });
    });
}
/**
 * Validate Solana public key
 */
function isValidPublicKey(publicKey) {
    try {
        new web3_js_1.PublicKey(publicKey);
        return true;
    }
    catch (_a) {
        return false;
    }
}
/**
 * Get recent blockhash
 */
function getRecentBlockhash() {
    return __awaiter(this, void 0, void 0, function () {
        var connection, _a, blockhash, lastValidBlockHeight;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    connection = getSolanaService().connection;
                    return [4 /*yield*/, connection.getLatestBlockhash('confirmed')];
                case 1:
                    _a = _b.sent(), blockhash = _a.blockhash, lastValidBlockHeight = _a.lastValidBlockHeight;
                    return [2 /*return*/, {
                            blockhash: blockhash,
                            lastValidBlockHeight: lastValidBlockHeight,
                        }];
            }
        });
    });
}
