import { FastifyRequest } from 'fastify';
import { getSolanaService } from '../services/solana';

export interface GraphQLContext {
  request: FastifyRequest;
  solana: ReturnType<typeof getSolanaService>;
  db: any; // MongoDB database instance
}

export function createContext(request: FastifyRequest): GraphQLContext {
  return {
    request,
    solana: getSolanaService(),
    db: request.server.mongo.db,
  };
}
