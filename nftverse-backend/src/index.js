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
exports.buildServer = buildServer;
exports.start = start;
require("dotenv/config");
var fastify_1 = require("fastify");
var fastify_cors_1 = require("fastify-cors");
var fastify_helmet_1 = require("fastify-helmet");
var rate_limit_1 = require("@fastify/rate-limit");
var mongodb_1 = require("@fastify/mongodb");
var mercurius_1 = require("mercurius");
var config_1 = require("./config");
var nfts_1 = require("./routes/nfts");
var schema_1 = require("./graphql/schema");
var logger_1 = require("./utils/logger");
var solana_1 = require("./services/solana");
var context_1 = require("./graphql/context");
var metrics_1 = require("./services/metrics");
var validation_1 = require("./utils/validation");
/**
 * Build and configure the Fastify server
 */
function buildServer() {
    return __awaiter(this, void 0, void 0, function () {
        var fastify, gracefulShutdown;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    // Validate configuration first
                    (0, config_1.validateConfig)();
                    fastify = (0, fastify_1.default)({
                        logger: {
                            level: config_1.config.LOG_LEVEL,
                            transport: config_1.config.NODE_ENV === 'development' ? {
                                target: 'pino-pretty',
                                options: {
                                    colorize: true,
                                    translateTime: 'HH:MM:ss Z',
                                    ignore: 'pid,hostname',
                                }
                            } : undefined
                        }
                    });
                    // Security middleware
                    return [4 /*yield*/, fastify.register(fastify_helmet_1.default, {
                            contentSecurityPolicy: {
                                directives: {
                                    defaultSrc: ["'self'"],
                                    styleSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net'],
                                    scriptSrc: ["'self'", 'cdn.jsdelivr.net'],
                                    imgSrc: ["'self'", 'data:', 'https:'],
                                },
                            },
                        })];
                case 1:
                    // Security middleware
                    _a.sent();
                    // CORS configuration
                    return [4 /*yield*/, fastify.register(fastify_cors_1.default, {
                            origin: config_1.config.CORS_ORIGIN,
                            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
                            allowedHeaders: ['Content-Type', 'Authorization'],
                            credentials: true,
                        })];
                case 2:
                    // CORS configuration
                    _a.sent();
                    // Enhanced rate limiting with better configuration
                    return [4 /*yield*/, fastify.register(rate_limit_1.default, {
                            max: 100, // 100 requests per minute as specified
                            timeWindow: '1 minute',
                            errorResponseBuilder: function (request, context) { return ({
                                code: 429,
                                error: 'Too Many Requests',
                                message: "Rate limit exceeded (".concat(context.max, " requests per minute). Try again in ").concat(context.after, "ms."),
                                date: Date.now(),
                                expiresIn: context.after,
                            }); },
                            skipOnError: false,
                            allowList: ['127.0.0.1', '::1'], // Skip rate limiting for localhost in development
                            redis: config_1.config.REDIS_URL ? { url: config_1.config.REDIS_URL } : undefined, // Use Redis for distributed rate limiting if available
                        })];
                case 3:
                    // Enhanced rate limiting with better configuration
                    _a.sent();
                    // Metrics plugin for Prometheus
                    return [4 /*yield*/, fastify.register(metrics_1.metricsPlugin)];
                case 4:
                    // Metrics plugin for Prometheus
                    _a.sent();
                    // Input validation plugin
                    return [4 /*yield*/, fastify.register(validation_1.validationPlugin)];
                case 5:
                    // Input validation plugin
                    _a.sent();
                    // MongoDB connection
                    return [4 /*yield*/, fastify.register(mongodb_1.default, {
                            forceClose: true,
                            url: config_1.config.MONGODB_URI,
                            database: config_1.config.MONGODB_DB_NAME,
                        })];
                case 6:
                    // MongoDB connection
                    _a.sent();
                    // GraphQL setup
                    return [4 /*yield*/, fastify.register(mercurius_1.default, {
                            schema: schema_1.graphqlSchema,
                            context: context_1.createContext,
                            graphiql: config_1.config.NODE_ENV === 'development',
                            ide: config_1.config.NODE_ENV === 'development',
                            path: '/graphql',
                            errorFormatter: function (execution, context) {
                                fastify.log.error(execution.errors);
                                return {
                                    statusCode: 200,
                                    response: execution,
                                };
                            },
                        })];
                case 7:
                    // GraphQL setup
                    _a.sent();
                    // Health check endpoint
                    fastify.get('/health', function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
                        var solanaService, slot, error_1;
                        var _a;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0:
                                    _b.trys.push([0, 4, , 5]);
                                    // Check MongoDB connection
                                    return [4 /*yield*/, ((_a = fastify.mongo.db) === null || _a === void 0 ? void 0 : _a.admin().ping())];
                                case 1:
                                    // Check MongoDB connection
                                    _b.sent();
                                    return [4 /*yield*/, (0, solana_1.initializeSolana)()];
                                case 2:
                                    solanaService = _b.sent();
                                    return [4 /*yield*/, solanaService.connection.getSlot()];
                                case 3:
                                    slot = _b.sent();
                                    return [2 /*return*/, {
                                            status: 'healthy',
                                            timestamp: new Date().toISOString(),
                                            version: process.env.npm_package_version || '1.0.0',
                                            uptime: process.uptime(),
                                            checks: {
                                                mongodb: 'connected',
                                                solana: 'connected',
                                                currentSlot: slot,
                                            },
                                        }];
                                case 4:
                                    error_1 = _b.sent();
                                    fastify.log.error({ error: error_1 }, 'Health check failed');
                                    reply.code(503);
                                    return [2 /*return*/, {
                                            status: 'unhealthy',
                                            timestamp: new Date().toISOString(),
                                            error: error_1 instanceof Error ? error_1.message : 'Unknown error',
                                        }];
                                case 5: return [2 /*return*/];
                            }
                        });
                    }); });
                    // API versioning
                    return [4 /*yield*/, fastify.register(function (fastify) { return __awaiter(_this, void 0, void 0, function () {
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0: return [4 /*yield*/, fastify.register(nfts_1.nftRoutes, { prefix: '/nfts' })];
                                    case 1:
                                        _a.sent();
                                        return [2 /*return*/];
                                }
                            });
                        }); }, { prefix: '/api/v1' })];
                case 8:
                    // API versioning
                    _a.sent();
                    // Global error handler
                    fastify.setErrorHandler(function (error, request, reply) { return __awaiter(_this, void 0, void 0, function () {
                        var statusCode;
                        return __generator(this, function (_a) {
                            fastify.log.error(error);
                            // Rate limit error
                            if (error.statusCode === 429) {
                                return [2 /*return*/, reply.code(429).send({
                                        error: 'Too Many Requests',
                                        message: 'Rate limit exceeded',
                                        timestamp: new Date().toISOString(),
                                    })];
                            }
                            // Validation error
                            if (error.validation) {
                                return [2 /*return*/, reply.code(400).send({
                                        error: 'Validation Error',
                                        message: 'Invalid request data',
                                        details: error.validation,
                                        timestamp: new Date().toISOString(),
                                    })];
                            }
                            statusCode = error.statusCode || 500;
                            return [2 /*return*/, reply.code(statusCode).send(__assign({ error: statusCode >= 500 ? 'Internal Server Error' : error.name || 'Error', message: statusCode >= 500 ? 'Something went wrong' : error.message, timestamp: new Date().toISOString() }, (config_1.config.NODE_ENV === 'development' && { stack: error.stack })))];
                        });
                    }); });
                    gracefulShutdown = function (signal) { return __awaiter(_this, void 0, void 0, function () {
                        var error_2;
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0:
                                    fastify.log.info("Received ".concat(signal, ", shutting down gracefully..."));
                                    _a.label = 1;
                                case 1:
                                    _a.trys.push([1, 3, , 4]);
                                    return [4 /*yield*/, fastify.close()];
                                case 2:
                                    _a.sent();
                                    process.exit(0);
                                    return [3 /*break*/, 4];
                                case 3:
                                    error_2 = _a.sent();
                                    fastify.log.error({ error: error_2 }, 'Error during graceful shutdown');
                                    process.exit(1);
                                    return [3 /*break*/, 4];
                                case 4: return [2 /*return*/];
                            }
                        });
                    }); };
                    process.on('SIGTERM', function () { return gracefulShutdown('SIGTERM'); });
                    process.on('SIGINT', function () { return gracefulShutdown('SIGINT'); });
                    return [2 /*return*/, fastify];
            }
        });
    });
}
/**
 * Start the server
 */
function start() {
    return __awaiter(this, void 0, void 0, function () {
        var fastify, error_3;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 4, , 5]);
                    return [4 /*yield*/, buildServer()];
                case 1:
                    fastify = _a.sent();
                    // Initialize Solana connection
                    return [4 /*yield*/, (0, solana_1.initializeSolana)()];
                case 2:
                    // Initialize Solana connection
                    _a.sent();
                    logger_1.logger.info('Solana connection initialized');
                    // Start server
                    return [4 /*yield*/, fastify.listen({
                            port: config_1.config.PORT,
                            host: config_1.config.HOST,
                        })];
                case 3:
                    // Start server
                    _a.sent();
                    logger_1.logger.info("\uD83D\uDE80 NFTVerse Backend Server started");
                    logger_1.logger.info("\uD83D\uDCE1 Server listening on http://".concat(config_1.config.HOST, ":").concat(config_1.config.PORT));
                    logger_1.logger.info("\uD83D\uDD17 GraphQL Playground: http://".concat(config_1.config.HOST, ":").concat(config_1.config.PORT, "/graphql"));
                    logger_1.logger.info("\uD83D\uDC9A Health Check: http://".concat(config_1.config.HOST, ":").concat(config_1.config.PORT, "/health"));
                    logger_1.logger.info("\uD83C\uDF10 Environment: ".concat(config_1.config.NODE_ENV));
                    logger_1.logger.info("\uD83D\uDD27 Solana Network: ".concat(config_1.config.SOLANA_NETWORK));
                    return [3 /*break*/, 5];
                case 4:
                    error_3 = _a.sent();
                    logger_1.logger.error('Failed to start server:', error_3);
                    process.exit(1);
                    return [3 /*break*/, 5];
                case 5: return [2 /*return*/];
            }
        });
    });
}
// Start the server if this file is run directly
if (require.main === module) {
    start().catch(function (error) {
        logger_1.logger.error('Unhandled server startup error:', error);
        process.exit(1);
    });
}
exports.default = buildServer;
