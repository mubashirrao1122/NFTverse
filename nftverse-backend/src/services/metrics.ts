import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { register, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';

export class MetricsService {
  private httpRequestsTotal: Counter<string>;
  private httpRequestDuration: Histogram<string>;
  private activeConnections: Gauge<string>;
  private nftOperations: Counter<string>;
  private blockchainSync: Gauge<string>;
  private cacheOperations: Counter<string>;
  private dbConnections: Gauge<string>;

  constructor() {
    // Enable default metrics collection (CPU, memory, etc.)
    collectDefaultMetrics({ register });

    // HTTP Request metrics
    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      registers: [register]
    });

    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
      registers: [register]
    });

    this.activeConnections = new Gauge({
      name: 'active_connections_total',
      help: 'Total number of active connections',
      labelNames: ['type'],
      registers: [register]
    });

    // NFT-specific metrics
    this.nftOperations = new Counter({
      name: 'nft_operations_total',
      help: 'Total NFT operations performed',
      labelNames: ['operation', 'status'],
      registers: [register]
    });

    this.blockchainSync = new Gauge({
      name: 'blockchain_sync_status',
      help: 'Blockchain synchronization status',
      labelNames: ['network', 'status'],
      registers: [register]
    });

    // Cache metrics
    this.cacheOperations = new Counter({
      name: 'cache_operations_total',
      help: 'Total cache operations',
      labelNames: ['operation', 'result'],
      registers: [register]
    });

    // Database metrics
    this.dbConnections = new Gauge({
      name: 'database_connections_active',
      help: 'Active database connections',
      labelNames: ['database'],
      registers: [register]
    });
  }

  /**
   * Record HTTP request metrics
   */
  recordHttpRequest(method: string, route: string, statusCode: number, duration: number) {
    this.httpRequestsTotal.inc({
      method,
      route,
      status_code: statusCode.toString()
    });

    this.httpRequestDuration.observe({
      method,
      route,
      status_code: statusCode.toString()
    }, duration);
  }

  /**
   * Record NFT operation metrics
   */
  recordNFTOperation(operation: string, status: 'success' | 'error') {
    this.nftOperations.inc({
      operation,
      status
    });
  }

  /**
   * Update blockchain sync status
   */
  updateBlockchainSync(network: string, status: number) {
    this.blockchainSync.set({
      network,
      status: status > 0 ? 'connected' : 'disconnected'
    }, status);
  }

  /**
   * Record cache operation
   */
  recordCacheOperation(operation: 'hit' | 'miss' | 'set' | 'delete', result: 'success' | 'error') {
    this.cacheOperations.inc({
      operation,
      result
    });
  }

  /**
   * Update active connections count
   */
  updateActiveConnections(type: 'http' | 'websocket' | 'database', count: number) {
    this.activeConnections.set({ type }, count);
  }

  /**
   * Update database connections count
   */
  updateDatabaseConnections(database: string, count: number) {
    this.dbConnections.set({ database }, count);
  }

  /**
   * Get metrics for Prometheus scraping
   */
  async getMetrics(): Promise<string> {
    return register.metrics();
  }

  /**
   * Clear all metrics (useful for testing)
   */
  clearMetrics() {
    register.clear();
  }
}

/**
 * Fastify plugin for metrics collection
 */
export const metricsPlugin = async (fastify: FastifyInstance) => {
  const metricsService = new MetricsService();

  // Decorate fastify instance with metrics service
  fastify.decorate('metrics', metricsService);

  // Add metrics endpoint
  fastify.get('/metrics', async (request: FastifyRequest, reply: FastifyReply) => {
    const metrics = await metricsService.getMetrics();
    reply.type('text/plain').send(metrics);
  });

  // Add hook to measure request duration
  fastify.addHook('onRequest', async (request: FastifyRequest) => {
    (request as any).startTime = Date.now();
  });

  fastify.addHook('onResponse', async (request: FastifyRequest, reply: FastifyReply) => {
    const duration = (Date.now() - (request as any).startTime) / 1000;
    const route = request.routeOptions?.url || request.url;
    
    metricsService.recordHttpRequest(
      request.method,
      route,
      reply.statusCode,
      duration
    );
  });

  // Connection tracking
  fastify.addHook('onReady', async () => {
    // Set initial connection counts
    metricsService.updateActiveConnections('http', 0);
    metricsService.updateActiveConnections('websocket', 0);
    metricsService.updateActiveConnections('database', 1);
    metricsService.updateDatabaseConnections('mongodb', 1);
    metricsService.updateBlockchainSync('solana', 1);
  });
};

export default MetricsService;
