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
exports.metricsPlugin = exports.MetricsService = void 0;
var prom_client_1 = require("prom-client");
var MetricsService = /** @class */ (function () {
    function MetricsService() {
        // Enable default metrics collection (CPU, memory, etc.)
        (0, prom_client_1.collectDefaultMetrics)({ register: prom_client_1.register });
        // HTTP Request metrics
        this.httpRequestsTotal = new prom_client_1.Counter({
            name: 'http_requests_total',
            help: 'Total number of HTTP requests',
            labelNames: ['method', 'route', 'status_code'],
            registers: [prom_client_1.register]
        });
        this.httpRequestDuration = new prom_client_1.Histogram({
            name: 'http_request_duration_seconds',
            help: 'HTTP request duration in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.1, 0.5, 1, 2, 5, 10],
            registers: [prom_client_1.register]
        });
        this.activeConnections = new prom_client_1.Gauge({
            name: 'active_connections_total',
            help: 'Total number of active connections',
            labelNames: ['type'],
            registers: [prom_client_1.register]
        });
        // NFT-specific metrics
        this.nftOperations = new prom_client_1.Counter({
            name: 'nft_operations_total',
            help: 'Total NFT operations performed',
            labelNames: ['operation', 'status'],
            registers: [prom_client_1.register]
        });
        this.blockchainSync = new prom_client_1.Gauge({
            name: 'blockchain_sync_status',
            help: 'Blockchain synchronization status',
            labelNames: ['network', 'status'],
            registers: [prom_client_1.register]
        });
        // Cache metrics
        this.cacheOperations = new prom_client_1.Counter({
            name: 'cache_operations_total',
            help: 'Total cache operations',
            labelNames: ['operation', 'result'],
            registers: [prom_client_1.register]
        });
        // Database metrics
        this.dbConnections = new prom_client_1.Gauge({
            name: 'database_connections_active',
            help: 'Active database connections',
            labelNames: ['database'],
            registers: [prom_client_1.register]
        });
    }
    /**
     * Record HTTP request metrics
     */
    MetricsService.prototype.recordHttpRequest = function (method, route, statusCode, duration) {
        this.httpRequestsTotal.inc({
            method: method,
            route: route,
            status_code: statusCode.toString()
        });
        this.httpRequestDuration.observe({
            method: method,
            route: route,
            status_code: statusCode.toString()
        }, duration);
    };
    /**
     * Record NFT operation metrics
     */
    MetricsService.prototype.recordNFTOperation = function (operation, status) {
        this.nftOperations.inc({
            operation: operation,
            status: status
        });
    };
    /**
     * Update blockchain sync status
     */
    MetricsService.prototype.updateBlockchainSync = function (network, status) {
        this.blockchainSync.set({
            network: network,
            status: status > 0 ? 'connected' : 'disconnected'
        }, status);
    };
    /**
     * Record cache operation
     */
    MetricsService.prototype.recordCacheOperation = function (operation, result) {
        this.cacheOperations.inc({
            operation: operation,
            result: result
        });
    };
    /**
     * Update active connections count
     */
    MetricsService.prototype.updateActiveConnections = function (type, count) {
        this.activeConnections.set({ type: type }, count);
    };
    /**
     * Update database connections count
     */
    MetricsService.prototype.updateDatabaseConnections = function (database, count) {
        this.dbConnections.set({ database: database }, count);
    };
    /**
     * Get metrics for Prometheus scraping
     */
    MetricsService.prototype.getMetrics = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, prom_client_1.register.metrics()];
            });
        });
    };
    /**
     * Clear all metrics (useful for testing)
     */
    MetricsService.prototype.clearMetrics = function () {
        prom_client_1.register.clear();
    };
    return MetricsService;
}());
exports.MetricsService = MetricsService;
/**
 * Fastify plugin for metrics collection
 */
var metricsPlugin = function (fastify) { return __awaiter(void 0, void 0, void 0, function () {
    var metricsService;
    return __generator(this, function (_a) {
        metricsService = new MetricsService();
        // Decorate fastify instance with metrics service
        fastify.decorate('metrics', metricsService);
        // Add metrics endpoint
        fastify.get('/metrics', function (request, reply) { return __awaiter(void 0, void 0, void 0, function () {
            var metrics;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, metricsService.getMetrics()];
                    case 1:
                        metrics = _a.sent();
                        reply.type('text/plain').send(metrics);
                        return [2 /*return*/];
                }
            });
        }); });
        // Add hook to measure request duration
        fastify.addHook('onRequest', function (request) { return __awaiter(void 0, void 0, void 0, function () {
            return __generator(this, function (_a) {
                request.startTime = Date.now();
                return [2 /*return*/];
            });
        }); });
        fastify.addHook('onResponse', function (request, reply) { return __awaiter(void 0, void 0, void 0, function () {
            var duration, route;
            var _a;
            return __generator(this, function (_b) {
                duration = (Date.now() - request.startTime) / 1000;
                route = ((_a = request.routeOptions) === null || _a === void 0 ? void 0 : _a.url) || request.url;
                metricsService.recordHttpRequest(request.method, route, reply.statusCode, duration);
                return [2 /*return*/];
            });
        }); });
        // Connection tracking
        fastify.addHook('onReady', function () { return __awaiter(void 0, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // Set initial connection counts
                metricsService.updateActiveConnections('http', 0);
                metricsService.updateActiveConnections('websocket', 0);
                metricsService.updateActiveConnections('database', 1);
                metricsService.updateDatabaseConnections('mongodb', 1);
                metricsService.updateBlockchainSync('solana', 1);
                return [2 /*return*/];
            });
        }); });
        return [2 /*return*/];
    });
}); };
exports.metricsPlugin = metricsPlugin;
exports.default = MetricsService;
