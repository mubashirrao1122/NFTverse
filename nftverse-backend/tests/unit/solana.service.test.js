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
var web3_js_1 = require("@solana/web3.js");
// Mock Solana connection
globals_1.jest.mock('@solana/web3.js');
globals_1.jest.mock('@metaplex-foundation/js');
var MockedConnection = web3_js_1.Connection;
var MockedPublicKey = web3_js_1.PublicKey;
(0, globals_1.describe)('SolanaService', function () {
    var solanaService;
    var mockConnection;
    (0, globals_1.beforeEach)(function () {
        mockConnection = {
            getAccountInfo: globals_1.jest.fn(),
            getTokenAccountsByOwner: globals_1.jest.fn(),
            getParsedAccountInfo: globals_1.jest.fn(),
            sendTransaction: globals_1.jest.fn(),
            confirmTransaction: globals_1.jest.fn(),
            getBalance: globals_1.jest.fn(),
            onLogs: globals_1.jest.fn(),
            removeOnLogsListener: globals_1.jest.fn()
        };
        MockedConnection.mockImplementation(function () { return mockConnection; });
        solanaService = new solana_1.SolanaService();
    });
    (0, globals_1.describe)('connection', function () {
        (0, globals_1.it)('should initialize connection with correct RPC URL', function () {
            (0, globals_1.expect)(MockedConnection).toHaveBeenCalledWith(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com');
        });
        (0, globals_1.it)('should return connection instance', function () {
            var connection = solanaService.getConnection();
            (0, globals_1.expect)(connection).toBe(mockConnection);
        });
    });
    (0, globals_1.describe)('validateMintAddress', function () {
        (0, globals_1.it)('should return true for valid mint address', function () {
            MockedPublicKey.prototype.constructor = globals_1.jest.fn();
            MockedPublicKey.isOnCurve = globals_1.jest.fn().mockReturnValue(true);
            var result = solanaService.validateMintAddress('valid_mint_address');
            (0, globals_1.expect)(result).toBe(true);
        });
        (0, globals_1.it)('should return false for invalid mint address', function () {
            MockedPublicKey.prototype.constructor = globals_1.jest.fn().mockImplementation(function () {
                throw new Error('Invalid public key');
            });
            var result = solanaService.validateMintAddress('invalid_mint_address');
            (0, globals_1.expect)(result).toBe(false);
        });
    });
    (0, globals_1.describe)('getNFTMetadata', function () {
        (0, globals_1.it)('should fetch NFT metadata successfully', function () { return __awaiter(void 0, void 0, void 0, function () {
            var mockMetadata, result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockMetadata = {
                            name: 'Test NFT',
                            symbol: 'TEST',
                            description: 'Test Description',
                            image: 'https://example.com/image.png',
                            attributes: []
                        };
                        mockConnection.getAccountInfo.mockResolvedValue({
                            data: Buffer.from('mock_account_data'),
                            executable: false,
                            lamports: 1000000,
                            owner: new web3_js_1.PublicKey('11111111111111111111111111111111'),
                        });
                        return [4 /*yield*/, solanaService.getNFTMetadata('test_mint_address')];
                    case 1:
                        result = _a.sent();
                        (0, globals_1.expect)(mockConnection.getAccountInfo).toHaveBeenCalled();
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should handle metadata fetch errors', function () { return __awaiter(void 0, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockConnection.getAccountInfo.mockRejectedValue(new Error('Network error'));
                        return [4 /*yield*/, (0, globals_1.expect)(solanaService.getNFTMetadata('invalid_mint_address')).rejects.toThrow('Network error')];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('getTokenBalance', function () {
        (0, globals_1.it)('should return token balance for valid address', function () { return __awaiter(void 0, void 0, void 0, function () {
            var balance;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockConnection.getTokenAccountsByOwner.mockResolvedValue({
                            value: [{
                                    account: {
                                        data: {
                                            parsed: {
                                                info: {
                                                    tokenAmount: {
                                                        uiAmount: 1.5,
                                                        decimals: 9
                                                    }
                                                }
                                            }
                                        }
                                    },
                                    pubkey: new web3_js_1.PublicKey('test_token_account')
                                }]
                        });
                        return [4 /*yield*/, solanaService.getTokenBalance('test_wallet_address', 'test_mint_address')];
                    case 1:
                        balance = _a.sent();
                        (0, globals_1.expect)(balance).toBe(1.5);
                        (0, globals_1.expect)(mockConnection.getTokenAccountsByOwner).toHaveBeenCalled();
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should return 0 for wallet with no tokens', function () { return __awaiter(void 0, void 0, void 0, function () {
            var balance;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockConnection.getTokenAccountsByOwner.mockResolvedValue({
                            value: []
                        });
                        return [4 /*yield*/, solanaService.getTokenBalance('test_wallet_address', 'test_mint_address')];
                    case 1:
                        balance = _a.sent();
                        (0, globals_1.expect)(balance).toBe(0);
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('getSolBalance', function () {
        (0, globals_1.it)('should return SOL balance in SOL units', function () { return __awaiter(void 0, void 0, void 0, function () {
            var balance;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockConnection.getBalance.mockResolvedValue(1500000000); // 1.5 SOL in lamports
                        return [4 /*yield*/, solanaService.getSolBalance('test_wallet_address')];
                    case 1:
                        balance = _a.sent();
                        (0, globals_1.expect)(balance).toBe(1.5);
                        (0, globals_1.expect)(mockConnection.getBalance).toHaveBeenCalledWith(globals_1.expect.any(MockedPublicKey));
                        return [2 /*return*/];
                }
            });
        }); });
        (0, globals_1.it)('should handle balance fetch errors', function () { return __awaiter(void 0, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockConnection.getBalance.mockRejectedValue(new Error('RPC error'));
                        return [4 /*yield*/, (0, globals_1.expect)(solanaService.getSolBalance('invalid_wallet_address')).rejects.toThrow('RPC error')];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        }); });
    });
    (0, globals_1.describe)('subscribeToLogs', function () {
        (0, globals_1.it)('should subscribe to program logs', function () {
            var mockCallback = globals_1.jest.fn();
            var mockSubscriptionId = 12345;
            mockConnection.onLogs.mockReturnValue(mockSubscriptionId);
            var subscriptionId = solanaService.subscribeToLogs('test_program_id', mockCallback);
            (0, globals_1.expect)(subscriptionId).toBe(mockSubscriptionId);
            (0, globals_1.expect)(mockConnection.onLogs).toHaveBeenCalledWith(globals_1.expect.any(MockedPublicKey), mockCallback, 'confirmed');
        });
    });
    (0, globals_1.describe)('unsubscribeFromLogs', function () {
        (0, globals_1.it)('should unsubscribe from program logs', function () { return __awaiter(void 0, void 0, void 0, function () {
            var result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        mockConnection.removeOnLogsListener.mockResolvedValue(true);
                        return [4 /*yield*/, solanaService.unsubscribeFromLogs(12345)];
                    case 1:
                        result = _a.sent();
                        (0, globals_1.expect)(result).toBe(true);
                        (0, globals_1.expect)(mockConnection.removeOnLogsListener).toHaveBeenCalledWith(12345);
                        return [2 /*return*/];
                }
            });
        }); });
    });
});
