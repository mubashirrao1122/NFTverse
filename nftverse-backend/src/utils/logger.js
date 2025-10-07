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
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.createModuleLogger = createModuleLogger;
exports.logPerformance = logPerformance;
exports.logSolanaTransaction = logSolanaTransaction;
exports.logApiRequest = logApiRequest;
exports.logDatabaseOperation = logDatabaseOperation;
exports.logGraphQLOperation = logGraphQLOperation;
var pino_1 = require("pino");
var config_1 = require("../config");
/**
 * Centralized logger configuration using Pino
 * Provides structured logging with different levels and formats
 */
exports.logger = (0, pino_1.default)(__assign(__assign(__assign({ name: 'nftverse-backend', level: config_1.config.LOG_LEVEL }, (config_1.config.NODE_ENV === 'development' && {
    transport: {
        target: 'pino-pretty',
        options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z',
            ignore: 'pid,hostname',
            messageFormat: '{levelLabel} - {msg}',
        },
    },
})), (config_1.config.NODE_ENV === 'production' && {
    formatters: {
        level: function (label) {
            return { level: label };
        },
    },
    timestamp: pino_1.default.stdTimeFunctions.isoTime,
    redact: {
        paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
            'privateKey',
            'secretKey',
            'password',
            'token',
        ],
    },
})), { 
    // Base configuration
    base: {
        env: config_1.config.NODE_ENV,
        version: process.env.npm_package_version || '1.0.0',
    }, serializers: {
        req: pino_1.default.stdSerializers.req,
        res: pino_1.default.stdSerializers.res,
        err: pino_1.default.stdSerializers.err,
    } }));
/**
 * Create a child logger for specific modules
 */
function createModuleLogger(module) {
    return exports.logger.child({ module: module });
}
/**
 * Log performance metrics
 */
function logPerformance(operation, startTime, metadata) {
    var duration = Date.now() - startTime;
    exports.logger.info(__assign({ operation: operation, duration: duration }, metadata), "Performance: ".concat(operation, " completed in ").concat(duration, "ms"));
}
/**
 * Log Solana transaction details
 */
function logSolanaTransaction(signature, type, success, metadata) {
    exports.logger.info(__assign({ signature: signature, type: type, success: success }, metadata), "Solana Transaction: ".concat(type, " ").concat(success ? 'succeeded' : 'failed', " - ").concat(signature));
}
/**
 * Log API request details
 */
function logApiRequest(method, path, statusCode, duration, userAgent, ip) {
    exports.logger.info({
        method: method,
        path: path,
        statusCode: statusCode,
        duration: duration,
        userAgent: userAgent,
        ip: ip,
    }, "API Request: ".concat(method, " ").concat(path, " ").concat(statusCode, " - ").concat(duration, "ms"));
}
/**
 * Log database operation
 */
function logDatabaseOperation(operation, collection, duration, recordCount, filter) {
    exports.logger.info({
        operation: operation,
        collection: collection,
        duration: duration,
        recordCount: recordCount,
        filter: filter,
    }, "Database: ".concat(operation, " on ").concat(collection, " - ").concat(duration, "ms"));
}
/**
 * Log GraphQL operation
 */
function logGraphQLOperation(operationName, operationType, duration, variables, errors) {
    var level = errors && errors.length > 0 ? 'error' : 'info';
    exports.logger[level]({
        operationName: operationName,
        operationType: operationType,
        duration: duration,
        variables: variables,
        errors: errors,
    }, "GraphQL: ".concat(operationType, " ").concat(operationName, " - ").concat(duration, "ms"));
}
exports.default = exports.logger;
