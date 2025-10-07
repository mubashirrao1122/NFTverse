import pino from 'pino';
import { config } from '../config';

/**
 * Centralized logger configuration using Pino
 * Provides structured logging with different levels and formats
 */
export const logger = pino({
  name: 'nftverse-backend',
  level: config.LOG_LEVEL,
  
  // Development configuration
  ...(config.NODE_ENV === 'development' && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
        messageFormat: '{levelLabel} - {msg}',
      },
    },
  }),
  
  // Production configuration
  ...(config.NODE_ENV === 'production' && {
    formatters: {
      level: (label) => {
        return { level: label };
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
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
  }),
  
  // Base configuration
  base: {
    env: config.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
  },
  
  serializers: {
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
    err: pino.stdSerializers.err,
  },
});

/**
 * Create a child logger for specific modules
 */
export function createModuleLogger(module: string) {
  return logger.child({ module });
}

/**
 * Log performance metrics
 */
export function logPerformance(operation: string, startTime: number, metadata?: Record<string, any>) {
  const duration = Date.now() - startTime;
  logger.info({
    operation,
    duration,
    ...metadata,
  }, `Performance: ${operation} completed in ${duration}ms`);
}

/**
 * Log Solana transaction details
 */
export function logSolanaTransaction(
  signature: string,
  type: string,
  success: boolean,
  metadata?: Record<string, any>
) {
  logger.info({
    signature,
    type,
    success,
    ...metadata,
  }, `Solana Transaction: ${type} ${success ? 'succeeded' : 'failed'} - ${signature}`);
}

/**
 * Log API request details
 */
export function logApiRequest(
  method: string,
  path: string,
  statusCode: number,
  duration: number,
  userAgent?: string,
  ip?: string
) {
  logger.info({
    method,
    path,
    statusCode,
    duration,
    userAgent,
    ip,
  }, `API Request: ${method} ${path} ${statusCode} - ${duration}ms`);
}

/**
 * Log database operation
 */
export function logDatabaseOperation(
  operation: string,
  collection: string,
  duration: number,
  recordCount?: number,
  filter?: Record<string, any>
) {
  logger.info({
    operation,
    collection,
    duration,
    recordCount,
    filter,
  }, `Database: ${operation} on ${collection} - ${duration}ms`);
}

/**
 * Log GraphQL operation
 */
export function logGraphQLOperation(
  operationName: string,
  operationType: 'query' | 'mutation' | 'subscription',
  duration: number,
  variables?: Record<string, any>,
  errors?: any[]
) {
  const level = errors && errors.length > 0 ? 'error' : 'info';
  logger[level]({
    operationName,
    operationType,
    duration,
    variables,
    errors,
  }, `GraphQL: ${operationType} ${operationName} - ${duration}ms`);
}

export default logger;
