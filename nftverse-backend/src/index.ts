import 'dotenv/config';
import Fastify, { FastifyInstance } from 'fastify';
import fastifyCors from 'fastify-cors';
import fastifyHelmet from 'fastify-helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyMongodb from '@fastify/mongodb';
import mercurius from 'mercurius';
import { config, validateConfig } from './config';
import { nftRoutes } from './routes/nfts';
import { graphqlSchema } from './graphql/schema';
import { logger } from './utils/logger';
import { initializeSolana } from './services/solana';
import { createContext } from './graphql/context';
import { metricsPlugin } from './services/metrics';
import { validationPlugin } from './utils/validation';

/**
 * Build and configure the Fastify server
 */
async function buildServer(): Promise<FastifyInstance> {
  // Validate configuration first
  validateConfig();

  // Initialize Fastify with custom logger
  const fastify = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      transport: config.NODE_ENV === 'development' ? {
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
  await fastify.register(fastifyHelmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net'],
        scriptSrc: ["'self'", 'cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
  });

  // CORS configuration
  await fastify.register(fastifyCors, {
    origin: config.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Enhanced rate limiting with better configuration
  await fastify.register(fastifyRateLimit, {
    max: 100, // 100 requests per minute as specified
    timeWindow: '1 minute',
    errorResponseBuilder: (request, context) => ({
      code: 429,
      error: 'Too Many Requests',
      message: `Rate limit exceeded (${context.max} requests per minute). Try again in ${context.after}ms.`,
      date: Date.now(),
      expiresIn: context.after,
    }),
    skipOnError: false,
    allowList: ['127.0.0.1', '::1'], // Skip rate limiting for localhost in development
    redis: config.REDIS_URL ? { url: config.REDIS_URL } : undefined, // Use Redis for distributed rate limiting if available
  });

  // Metrics plugin for Prometheus
  await fastify.register(metricsPlugin);

  // Input validation plugin
  await fastify.register(validationPlugin);

  // MongoDB connection
  await fastify.register(fastifyMongodb, {
    forceClose: true,
    url: config.MONGODB_URI,
    database: config.MONGODB_DB_NAME,
  });

  // GraphQL setup
  await fastify.register(mercurius, {
    schema: graphqlSchema,
    context: createContext,
    graphiql: config.NODE_ENV === 'development',
    ide: config.NODE_ENV === 'development',
    path: '/graphql',
    errorFormatter: (execution, context) => {
      fastify.log.error(execution.errors);
      return {
        statusCode: 200,
        response: execution,
      };
    },
  });

  // Health check endpoint
  fastify.get('/health', async (request, reply) => {
    try {
      // Check MongoDB connection
      await fastify.mongo.db?.admin().ping();
      
      // Check Solana connection
      const solanaService = await initializeSolana();
      const slot = await solanaService.connection.getSlot();
      
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0',
        uptime: process.uptime(),
        checks: {
          mongodb: 'connected',
          solana: 'connected',
          currentSlot: slot,
        },
      };
    } catch (error) {
      fastify.log.error({ error }, 'Health check failed');
      reply.code(503);
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });

  // API versioning
  await fastify.register(async (fastify) => {
    await fastify.register(nftRoutes, { prefix: '/nfts' });
  }, { prefix: '/api/v1' });

  // Global error handler
  fastify.setErrorHandler(async (error, request, reply) => {
    fastify.log.error(error);
    
    // Rate limit error
    if (error.statusCode === 429) {
      return reply.code(429).send({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded',
        timestamp: new Date().toISOString(),
      });
    }
    
    // Validation error
    if (error.validation) {
      return reply.code(400).send({
        error: 'Validation Error',
        message: 'Invalid request data',
        details: error.validation,
        timestamp: new Date().toISOString(),
      });
    }
    
    // Default error response
    const statusCode = error.statusCode || 500;
    return reply.code(statusCode).send({
      error: statusCode >= 500 ? 'Internal Server Error' : error.name || 'Error',
      message: statusCode >= 500 ? 'Something went wrong' : error.message,
      timestamp: new Date().toISOString(),
      ...(config.NODE_ENV === 'development' && { stack: error.stack }),
    });
  });

  // Graceful shutdown handler
  const gracefulShutdown = async (signal: string) => {
    fastify.log.info(`Received ${signal}, shutting down gracefully...`);
    
    try {
      await fastify.close();
      process.exit(0);
    } catch (error) {
      fastify.log.error({ error }, 'Error during graceful shutdown');
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  return fastify;
}

/**
 * Start the server
 */
async function start(): Promise<void> {
  try {
    const fastify = await buildServer();
    
    // Initialize Solana connection
    await initializeSolana();
    logger.info('Solana connection initialized');
    
    // Start server
    await fastify.listen({
      port: config.PORT,
      host: config.HOST,
    });
    
    logger.info(`🚀 NFTVerse Backend Server started`);
    logger.info(`📡 Server listening on http://${config.HOST}:${config.PORT}`);
    logger.info(`🔗 GraphQL Playground: http://${config.HOST}:${config.PORT}/graphql`);
    logger.info(`💚 Health Check: http://${config.HOST}:${config.PORT}/health`);
    logger.info(`🌐 Environment: ${config.NODE_ENV}`);
    logger.info(`🔧 Solana Network: ${config.SOLANA_NETWORK}`);
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server if this file is run directly
if (require.main === module) {
  start().catch((error) => {
    logger.error('Unhandled server startup error:', error);
    process.exit(1);
  });
}

export { buildServer, start };
export default buildServer;
