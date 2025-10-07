import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { MongoClient } from 'mongodb';
import { PublicKey } from '@solana/web3.js';
import * as crypto from 'crypto';
import * as nacl from 'tweetnacl';
import { structuredConfig } from '../config';
import { logger } from '../utils/logger';

export interface User {
  _id?: string;
  public_key: string;
  username?: string;
  twitter_handle?: string;
  twitter_id?: string;
  jwt_token?: string;
  nonce?: string;
  verified: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface AuthRequest extends FastifyRequest {
  body: {
    public_key?: string;
    signature?: string;
    message?: string;
    username?: string;
    twitter_token?: string;
    twitter_secret?: string;
  };
}

export interface SolanaSignInMessage {
  domain: string;
  address: string;
  statement: string;
  uri: string;
  version: string;
  chainId: number;
  nonce: string;
  issuedAt: string;
}

export class AuthService {
  private mongoClient: MongoClient;
  private fastify: FastifyInstance;

  constructor(fastify: FastifyInstance) {
    this.fastify = fastify;
    this.mongoClient = new MongoClient(structuredConfig.mongodb.uri);
    this.initialize();
  }

  private async initialize() {
    await this.mongoClient.connect();
    await this.setupIndexes();
    await this.registerRoutes();
    logger.info('Auth service initialized');
  }

  private async setupIndexes() {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    // Create indexes for users collection
    await db.collection('users').createIndex({ public_key: 1 }, { unique: true });
    await db.collection('users').createIndex({ username: 1 }, { unique: true, sparse: true });
    await db.collection('users').createIndex({ twitter_id: 1 }, { unique: true, sparse: true });
    
    logger.info('Auth indexes created');
  }

  private async registerRoutes() {
    // Register JWT plugin
    await this.fastify.register(require('@fastify/jwt'), {
      secret: structuredConfig.auth.jwtSecret,
      sign: {
        expiresIn: structuredConfig.auth.jwtExpiresIn
      }
    });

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

    logger.info('Auth routes registered');
  }

  private async handleLogin(request: AuthRequest, reply: FastifyReply) {
    try {
      const { username, password } = request.body as any;
      
      if (!username || !password) {
        return reply.status(400).send({
          error: 'Username and password are required'
        });
      }

      // This is a basic implementation - in production, use proper password hashing
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      const user = await db.collection('users').findOne({ username });

      if (!user) {
        return reply.status(401).send({
          error: 'Invalid credentials'
        });
      }

      // Generate JWT token
      const token = this.fastify.jwt.sign({
        user_id: user._id,
        public_key: user.public_key,
        username: user.username
      });

      // Update user's JWT token
      await db.collection('users').updateOne(
        { _id: user._id },
        { 
          $set: { 
            jwt_token: token,
            updated_at: new Date()
          }
        }
      );

      reply.send({
        success: true,
        token,
        user: {
          id: user._id,
          public_key: user.public_key,
          username: user.username,
          twitter_handle: user.twitter_handle,
          verified: user.verified
        }
      });

    } catch (error) {
      logger.error('Login error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private async handleSolanaChallenge(request: AuthRequest, reply: FastifyReply) {
    try {
      const { public_key } = request.body;

      if (!public_key) {
        return reply.status(400).send({
          error: 'Public key is required'
        });
      }

      // Validate public key format
      try {
        new PublicKey(public_key);
      } catch (error) {
        return reply.status(400).send({
          error: 'Invalid public key format'
        });
      }

      // Generate nonce
      const nonce = crypto.randomBytes(32).toString('base64');
      
      // Create Sign-In with Solana message
      const message: SolanaSignInMessage = {
        domain: request.hostname,
        address: public_key,
        statement: 'Sign in to NFTVerse with your Solana wallet',
        uri: `${request.protocol}://${request.hostname}`,
        version: '1',
        chainId: 101, // Mainnet
        nonce,
        issuedAt: new Date().toISOString()
      };

      // Store nonce temporarily (expires in 10 minutes)
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      await db.collection('auth_challenges').insertOne({
        public_key,
        nonce,
        message,
        expires_at: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      });

      const messageString = this.formatSolanaMessage(message);

      reply.send({
        success: true,
        message: messageString,
        nonce
      });

    } catch (error) {
      logger.error('Solana challenge error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private async handleSolanaVerify(request: AuthRequest, reply: FastifyReply) {
    try {
      const { public_key, signature, message } = request.body;

      if (!public_key || !signature || !message) {
        return reply.status(400).send({
          error: 'Public key, signature, and message are required'
        });
      }

      // Verify the challenge exists and is valid
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      const challenge = await db.collection('auth_challenges').findOne({
        public_key,
        expires_at: { $gt: new Date() }
      });

      if (!challenge) {
        return reply.status(400).send({
          error: 'Invalid or expired challenge'
        });
      }

      // Verify signature
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = new Uint8Array(Buffer.from(signature, 'base64'));
      const publicKeyBytes = new PublicKey(public_key).toBytes();

      const isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);

      if (!isValid) {
        return reply.status(401).send({
          error: 'Invalid signature'
        });
      }

      // Clean up challenge
      await db.collection('auth_challenges').deleteOne({ _id: challenge._id });

      // Find or create user
      let user = await db.collection('users').findOne({ public_key });

      if (!user) {
        // Create new user
        const newUser: User = {
          public_key,
          verified: true,
          created_at: new Date(),
          updated_at: new Date()
        };

        const result = await db.collection('users').insertOne(newUser);
        user = { ...newUser, _id: result.insertedId };
      } else {
        // Update existing user
        await db.collection('users').updateOne(
          { public_key },
          { 
            $set: { 
              verified: true,
              updated_at: new Date()
            }
          }
        );
      }

      // Generate JWT token
      const token = this.fastify.jwt.sign({
        user_id: user._id,
        public_key: user.public_key,
        username: user.username
      });

      // Update user's JWT token
      await db.collection('users').updateOne(
        { _id: user._id },
        { 
          $set: { 
            jwt_token: token,
            updated_at: new Date()
          }
        }
      );

      reply.send({
        success: true,
        token,
        user: {
          id: user._id,
          public_key: user.public_key,
          username: user.username,
          twitter_handle: user.twitter_handle,
          verified: user.verified
        }
      });

    } catch (error) {
      logger.error('Solana verify error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private async handleTwitterAuth(request: FastifyRequest, reply: FastifyReply) {
    try {
      // Redirect to Twitter OAuth
      const twitterAuthUrl = `https://api.twitter.com/oauth/authenticate?` +
        `oauth_consumer_key=${structuredConfig.auth.twitter.consumerKey}&` +
        `oauth_callback=${encodeURIComponent(structuredConfig.auth.twitter.callbackUrl)}`;

      reply.redirect(twitterAuthUrl);

    } catch (error) {
      logger.error('Twitter auth error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private async handleTwitterCallback(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { oauth_token, oauth_verifier } = request.query as any;

      if (!oauth_token || !oauth_verifier) {
        return reply.status(400).send({
          error: 'Missing OAuth parameters'
        });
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

    } catch (error) {
      logger.error('Twitter callback error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private async handleProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = (request as any).user;
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
      
      const userDoc = await db.collection('users').findOne({ _id: user.user_id });

      if (!userDoc) {
        return reply.status(404).send({ error: 'User not found' });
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

    } catch (error) {
      logger.error('Profile error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private async handleUpdateProfile(request: AuthRequest, reply: FastifyReply) {
    try {
      const user = (request as any).user;
      const { username, twitter_handle } = request.body;
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);

      const updateData: any = { updated_at: new Date() };
      
      if (username) {
        updateData.username = username;
      }
      
      if (twitter_handle) {
        updateData.twitter_handle = twitter_handle;
      }

      await db.collection('users').updateOne(
        { _id: user.user_id },
        { $set: updateData }
      );

      reply.send({
        success: true,
        message: 'Profile updated successfully'
      });

    } catch (error) {
      logger.error('Update profile error:', error);
      if (error.code === 11000) {
        reply.status(400).send({ error: 'Username already exists' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  }

  private async handleLogout(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = (request as any).user;
      const db = this.mongoClient.db(structuredConfig.mongodb.dbName);

      // Clear JWT token from database
      await db.collection('users').updateOne(
        { _id: user.user_id },
        { 
          $unset: { jwt_token: "" },
          $set: { updated_at: new Date() }
        }
      );

      reply.send({
        success: true,
        message: 'Logged out successfully'
      });

    } catch (error) {
      logger.error('Logout error:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  }

  private formatSolanaMessage(message: SolanaSignInMessage): string {
    return [
      `${message.domain} wants you to sign in with your Solana account:`,
      message.address,
      '',
      message.statement,
      '',
      `URI: ${message.uri}`,
      `Version: ${message.version}`,
      `Chain ID: ${message.chainId}`,
      `Nonce: ${message.nonce}`,
      `Issued At: ${message.issuedAt}`
    ].join('\n');
  }

  public async cleanup() {
    await this.mongoClient.close();
    logger.info('Auth service cleanup completed');
  }
}

export default AuthService;
