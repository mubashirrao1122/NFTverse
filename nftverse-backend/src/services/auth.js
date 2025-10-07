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
exports.AuthService = void 0;
var mongodb_1 = require("mongodb");
var web3_js_1 = require("@solana/web3.js");
var crypto = require("crypto");
var nacl = require("tweetnacl");
var config_1 = require("../config");
var logger_1 = require("../utils/logger");
var AuthService = /** @class */ (function () {
    function AuthService(fastify) {
        this.fastify = fastify;
        this.mongoClient = new mongodb_1.MongoClient(config_1.structuredConfig.mongodb.uri);
        this.initialize();
    }
    AuthService.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.mongoClient.connect()];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.setupIndexes()];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, this.registerRoutes()];
                    case 3:
                        _a.sent();
                        logger_1.logger.info('Auth service initialized');
                        return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.setupIndexes = function () {
        return __awaiter(this, void 0, void 0, function () {
            var db;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        // Create indexes for users collection
                        return [4 /*yield*/, db.collection('users').createIndex({ public_key: 1 }, { unique: true })];
                    case 1:
                        // Create indexes for users collection
                        _a.sent();
                        return [4 /*yield*/, db.collection('users').createIndex({ username: 1 }, { unique: true, sparse: true })];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, db.collection('users').createIndex({ twitter_id: 1 }, { unique: true, sparse: true })];
                    case 3:
                        _a.sent();
                        logger_1.logger.info('Auth indexes created');
                        return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.registerRoutes = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: 
                    // Register JWT plugin
                    return [4 /*yield*/, this.fastify.register(require('@fastify/jwt'), {
                            secret: config_1.structuredConfig.auth.jwtSecret,
                            sign: {
                                expiresIn: config_1.structuredConfig.auth.jwtExpiresIn
                            }
                        })];
                    case 1:
                        // Register JWT plugin
                        _a.sent();
                        // Traditional login route
                        this.fastify.post('/auth/login', this.handleLogin.bind(this));
                        // Solana wallet authentication routes
                        this.fastify.post('/auth/solana/challenge', this.handleSolanaChallenge.bind(this));
                        this.fastify.post('/auth/solana/verify', this.handleSolanaVerify.bind(this));
                        // Twitter OAuth routes
                        this.fastify.get('/auth/twitter', this.handleTwitterAuth.bind(this));
                        this.fastify.get('/auth/twitter/callback', this.handleTwitterCallback.bind(this));
                        // Profile routes
                        this.fastify.get('/auth/profile', { preHandler: [this.fastify.authenticate] }, this.handleProfile.bind(this));
                        this.fastify.put('/auth/profile', { preHandler: [this.fastify.authenticate] }, this.handleUpdateProfile.bind(this));
                        // Logout route
                        this.fastify.post('/auth/logout', { preHandler: [this.fastify.authenticate] }, this.handleLogout.bind(this));
                        logger_1.logger.info('Auth routes registered');
                        return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.handleLogin = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, username, password, db, user, token, error_1;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 3, , 4]);
                        _a = request.body, username = _a.username, password = _a.password;
                        if (!username || !password) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Username and password are required'
                                })];
                        }
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('users').findOne({ username: username })];
                    case 1:
                        user = _b.sent();
                        if (!user) {
                            return [2 /*return*/, reply.status(401).send({
                                    error: 'Invalid credentials'
                                })];
                        }
                        token = this.fastify.jwt.sign({
                            user_id: user._id,
                            public_key: user.public_key,
                            username: user.username
                        });
                        // Update user's JWT token
                        return [4 /*yield*/, db.collection('users').updateOne({ _id: user._id }, {
                                $set: {
                                    jwt_token: token,
                                    updated_at: new Date()
                                }
                            })];
                    case 2:
                        // Update user's JWT token
                        _b.sent();
                        reply.send({
                            success: true,
                            token: token,
                            user: {
                                id: user._id,
                                public_key: user.public_key,
                                username: user.username,
                                twitter_handle: user.twitter_handle,
                                verified: user.verified
                            }
                        });
                        return [3 /*break*/, 4];
                    case 3:
                        error_1 = _b.sent();
                        logger_1.logger.error('Login error:', error_1);
                        reply.status(500).send({ error: 'Internal server error' });
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.handleSolanaChallenge = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var public_key, nonce, message, db, messageString, error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        public_key = request.body.public_key;
                        if (!public_key) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Public key is required'
                                })];
                        }
                        // Validate public key format
                        try {
                            new web3_js_1.PublicKey(public_key);
                        }
                        catch (error) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Invalid public key format'
                                })];
                        }
                        nonce = crypto.randomBytes(32).toString('base64');
                        message = {
                            domain: request.hostname,
                            address: public_key,
                            statement: 'Sign in to NFTVerse with your Solana wallet',
                            uri: "".concat(request.protocol, "://").concat(request.hostname),
                            version: '1',
                            chainId: 101, // Mainnet
                            nonce: nonce,
                            issuedAt: new Date().toISOString()
                        };
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('auth_challenges').insertOne({
                                public_key: public_key,
                                nonce: nonce,
                                message: message,
                                expires_at: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
                            })];
                    case 1:
                        _a.sent();
                        messageString = this.formatSolanaMessage(message);
                        reply.send({
                            success: true,
                            message: messageString,
                            nonce: nonce
                        });
                        return [3 /*break*/, 3];
                    case 2:
                        error_2 = _a.sent();
                        logger_1.logger.error('Solana challenge error:', error_2);
                        reply.status(500).send({ error: 'Internal server error' });
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.handleSolanaVerify = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, public_key, signature, message, db, challenge, messageBytes, signatureBytes, publicKeyBytes, isValid, user, newUser, result, token, error_3;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 9, , 10]);
                        _a = request.body, public_key = _a.public_key, signature = _a.signature, message = _a.message;
                        if (!public_key || !signature || !message) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Public key, signature, and message are required'
                                })];
                        }
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('auth_challenges').findOne({
                                public_key: public_key,
                                expires_at: { $gt: new Date() }
                            })];
                    case 1:
                        challenge = _b.sent();
                        if (!challenge) {
                            return [2 /*return*/, reply.status(400).send({
                                    error: 'Invalid or expired challenge'
                                })];
                        }
                        messageBytes = new TextEncoder().encode(message);
                        signatureBytes = new Uint8Array(Buffer.from(signature, 'base64'));
                        publicKeyBytes = new web3_js_1.PublicKey(public_key).toBytes();
                        isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
                        if (!isValid) {
                            return [2 /*return*/, reply.status(401).send({
                                    error: 'Invalid signature'
                                })];
                        }
                        // Clean up challenge
                        return [4 /*yield*/, db.collection('auth_challenges').deleteOne({ _id: challenge._id })];
                    case 2:
                        // Clean up challenge
                        _b.sent();
                        return [4 /*yield*/, db.collection('users').findOne({ public_key: public_key })];
                    case 3:
                        user = _b.sent();
                        if (!!user) return [3 /*break*/, 5];
                        newUser = {
                            public_key: public_key,
                            verified: true,
                            created_at: new Date(),
                            updated_at: new Date()
                        };
                        return [4 /*yield*/, db.collection('users').insertOne(newUser)];
                    case 4:
                        result = _b.sent();
                        user = __assign(__assign({}, newUser), { _id: result.insertedId });
                        return [3 /*break*/, 7];
                    case 5: 
                    // Update existing user
                    return [4 /*yield*/, db.collection('users').updateOne({ public_key: public_key }, {
                            $set: {
                                verified: true,
                                updated_at: new Date()
                            }
                        })];
                    case 6:
                        // Update existing user
                        _b.sent();
                        _b.label = 7;
                    case 7:
                        token = this.fastify.jwt.sign({
                            user_id: user._id,
                            public_key: user.public_key,
                            username: user.username
                        });
                        // Update user's JWT token
                        return [4 /*yield*/, db.collection('users').updateOne({ _id: user._id }, {
                                $set: {
                                    jwt_token: token,
                                    updated_at: new Date()
                                }
                            })];
                    case 8:
                        // Update user's JWT token
                        _b.sent();
                        reply.send({
                            success: true,
                            token: token,
                            user: {
                                id: user._id,
                                public_key: user.public_key,
                                username: user.username,
                                twitter_handle: user.twitter_handle,
                                verified: user.verified
                            }
                        });
                        return [3 /*break*/, 10];
                    case 9:
                        error_3 = _b.sent();
                        logger_1.logger.error('Solana verify error:', error_3);
                        reply.status(500).send({ error: 'Internal server error' });
                        return [3 /*break*/, 10];
                    case 10: return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.handleTwitterAuth = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var twitterAuthUrl;
            return __generator(this, function (_a) {
                try {
                    twitterAuthUrl = "https://api.twitter.com/oauth/authenticate?" +
                        "oauth_consumer_key=".concat(config_1.structuredConfig.auth.twitter.consumerKey, "&") +
                        "oauth_callback=".concat(encodeURIComponent(config_1.structuredConfig.auth.twitter.callbackUrl));
                    reply.redirect(twitterAuthUrl);
                }
                catch (error) {
                    logger_1.logger.error('Twitter auth error:', error);
                    reply.status(500).send({ error: 'Internal server error' });
                }
                return [2 /*return*/];
            });
        });
    };
    AuthService.prototype.handleTwitterCallback = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, oauth_token, oauth_verifier;
            return __generator(this, function (_b) {
                try {
                    _a = request.query, oauth_token = _a.oauth_token, oauth_verifier = _a.oauth_verifier;
                    if (!oauth_token || !oauth_verifier) {
                        return [2 /*return*/, reply.status(400).send({
                                error: 'Missing OAuth parameters'
                            })];
                    }
                    // In a real implementation, you would:
                    // 1. Verify the OAuth token and verifier with Twitter
                    // 2. Get user information from Twitter API
                    // 3. Create or update user in database
                    // 4. Generate JWT token
                    // For now, return a placeholder response
                    reply.send({
                        success: true,
                        message: 'Twitter authentication successful',
                        token: 'placeholder_jwt_token'
                    });
                }
                catch (error) {
                    logger_1.logger.error('Twitter callback error:', error);
                    reply.status(500).send({ error: 'Internal server error' });
                }
                return [2 /*return*/];
            });
        });
    };
    AuthService.prototype.handleProfile = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var user, db, userDoc, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        user = request.user;
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        return [4 /*yield*/, db.collection('users').findOne({ _id: user.user_id })];
                    case 1:
                        userDoc = _a.sent();
                        if (!userDoc) {
                            return [2 /*return*/, reply.status(404).send({ error: 'User not found' })];
                        }
                        reply.send({
                            success: true,
                            user: {
                                id: userDoc._id,
                                public_key: userDoc.public_key,
                                username: userDoc.username,
                                twitter_handle: userDoc.twitter_handle,
                                verified: userDoc.verified,
                                created_at: userDoc.created_at
                            }
                        });
                        return [3 /*break*/, 3];
                    case 2:
                        error_4 = _a.sent();
                        logger_1.logger.error('Profile error:', error_4);
                        reply.status(500).send({ error: 'Internal server error' });
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.handleUpdateProfile = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var user, _a, username, twitter_handle, db, updateData, error_5;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 2, , 3]);
                        user = request.user;
                        _a = request.body, username = _a.username, twitter_handle = _a.twitter_handle;
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        updateData = { updated_at: new Date() };
                        if (username) {
                            updateData.username = username;
                        }
                        if (twitter_handle) {
                            updateData.twitter_handle = twitter_handle;
                        }
                        return [4 /*yield*/, db.collection('users').updateOne({ _id: user.user_id }, { $set: updateData })];
                    case 1:
                        _b.sent();
                        reply.send({
                            success: true,
                            message: 'Profile updated successfully'
                        });
                        return [3 /*break*/, 3];
                    case 2:
                        error_5 = _b.sent();
                        logger_1.logger.error('Update profile error:', error_5);
                        if (error_5.code === 11000) {
                            reply.status(400).send({ error: 'Username already exists' });
                        }
                        else {
                            reply.status(500).send({ error: 'Internal server error' });
                        }
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.handleLogout = function (request, reply) {
        return __awaiter(this, void 0, void 0, function () {
            var user, db, error_6;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        user = request.user;
                        db = this.mongoClient.db(config_1.structuredConfig.mongodb.dbName);
                        // Clear JWT token from database
                        return [4 /*yield*/, db.collection('users').updateOne({ _id: user.user_id }, {
                                $unset: { jwt_token: "" },
                                $set: { updated_at: new Date() }
                            })];
                    case 1:
                        // Clear JWT token from database
                        _a.sent();
                        reply.send({
                            success: true,
                            message: 'Logged out successfully'
                        });
                        return [3 /*break*/, 3];
                    case 2:
                        error_6 = _a.sent();
                        logger_1.logger.error('Logout error:', error_6);
                        reply.status(500).send({ error: 'Internal server error' });
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AuthService.prototype.formatSolanaMessage = function (message) {
        return [
            "".concat(message.domain, " wants you to sign in with your Solana account:"),
            message.address,
            '',
            message.statement,
            '',
            "URI: ".concat(message.uri),
            "Version: ".concat(message.version),
            "Chain ID: ".concat(message.chainId),
            "Nonce: ".concat(message.nonce),
            "Issued At: ".concat(message.issuedAt)
        ].join('\n');
    };
    AuthService.prototype.cleanup = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.mongoClient.close()];
                    case 1:
                        _a.sent();
                        logger_1.logger.info('Auth service cleanup completed');
                        return [2 /*return*/];
                }
            });
        });
    };
    return AuthService;
}());
exports.AuthService = AuthService;
exports.default = AuthService;
