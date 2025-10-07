import { Connection, PublicKey, Logs, ConfirmedSignatureInfo } from '@solana/web3.js';
import { Metaplex } from '@metaplex-foundation/js';
import { MongoClient, ChangeStream } from 'mongodb';
import { WebSocket, WebSocketServer } from 'ws';
import { logger } from '../utils/logger';
import { structuredConfig } from '../config';

export interface BlockchainEvent {
  type: 'mint' | 'list' | 'buy' | 'transfer' | 'update';
  mint_address: string;
  signature: string;
  block_time: number;
  data: any;
}

export class BlockchainService {
  private connection: Connection;
  private metaplex: Metaplex;
  private mongoClient: MongoClient;
  private wsServer: WebSocketServer;
  private logSubscriptions: Map<string, number> = new Map();
  private changeStreams: Map<string, ChangeStream> = new Map();

  constructor() {
    this.connection = new Connection(structuredConfig.solana.rpcUrl, 'confirmed');
    this.metaplex = Metaplex.make(this.connection);
    this.mongoClient = new MongoClient(structuredConfig.mongodb.uri);
    this.wsServer = new WebSocketServer({ port: structuredConfig.ws.port || 8081 });
    this.initialize();
  }

  private async initialize() {
    await this.mongoClient.connect();
    await this.setupIndexes();
    this.setupWebSocketServer();
    this.setupChangeStreams();
    this.subscribeToProgram();
    logger.info('Blockchain service initialized');
  }

  private async setupIndexes() {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    // Create indexes for fast queries
    await db.collection('nfts').createIndex({ mint_address: 1 }, { unique: true });
    await db.collection('listings').createIndex({ mint_address: 1 });
    await db.collection('transactions').createIndex({ signature: 1 }, { unique: true });
    await db.collection('transactions').createIndex({ mint_address: 1 });
    await db.collection('transactions').createIndex({ block_time: -1 });
    
    logger.info('Database indexes created');
  }

  private setupWebSocketServer() {
    this.wsServer.on('connection', (ws: WebSocket) => {
      logger.info('New WebSocket connection established');
      
      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message);
          this.handleWebSocketMessage(ws, data);
        } catch (error) {
          logger.error('Invalid WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        logger.info('WebSocket connection closed');
      });

      ws.on('error', (error) => {
        logger.error('WebSocket error:', error);
      });
    });

    logger.info(`WebSocket server listening on port ${structuredConfig.ws.port || 8081}`);
  }

  private handleWebSocketMessage(ws: WebSocket, data: any) {
    switch (data.type) {
      case 'subscribe':
        // Subscribe to specific events
        if (data.events) {
          ws.send(JSON.stringify({ type: 'subscribed', events: data.events }));
        }
        break;
      case 'unsubscribe':
        // Unsubscribe from events
        ws.send(JSON.stringify({ type: 'unsubscribed' }));
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }

  private setupChangeStreams() {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    // Watch NFTs collection
    const nftsStream = db.collection('nfts').watch([
      { $match: { 'fullDocument.mint_address': { $exists: true } } }
    ]);
    
    nftsStream.on('change', (change) => {
      this.broadcastEvent({
        type: 'nft_change',
        operation: change.operationType,
        data: change.fullDocument
      });
    });

    this.changeStreams.set('nfts', nftsStream);

    // Watch listings collection
    const listingsStream = db.collection('listings').watch([
      { $match: { 'fullDocument.mint_address': { $exists: true } } }
    ]);
    
    listingsStream.on('change', (change) => {
      this.broadcastEvent({
        type: 'listing_change',
        operation: change.operationType,
        data: change.fullDocument
      });
    });

    this.changeStreams.set('listings', listingsStream);

    // Watch transactions collection
    const transactionsStream = db.collection('transactions').watch([
      { $match: { 'fullDocument.signature': { $exists: true } } }
    ]);
    
    transactionsStream.on('change', (change) => {
      this.broadcastEvent({
        type: 'transaction_change',
        operation: change.operationType,
        data: change.fullDocument
      });
    });

    this.changeStreams.set('transactions', transactionsStream);

    logger.info('Change streams setup complete');
  }

  private subscribeToProgram() {
    if (!structuredConfig.solana.programId) {
      logger.warn('Program ID not configured, skipping program log subscription');
      return;
    }

    const programId = new PublicKey(structuredConfig.solana.programId);
    
    const subscriptionId = this.connection.onLogs(
      programId,
      (logs: Logs, context) => {
        this.handleProgramLogs(logs, context);
      },
      'confirmed'
    );

    this.logSubscriptions.set('main_program', subscriptionId);
    logger.info(`Subscribed to program logs: ${structuredConfig.solana.programId}`);
  }

  private async handleProgramLogs(logs: Logs, context: any) {
    try {
      const signature = logs.signature;
      const logMessages = logs.logs;

      // Parse log messages to extract event data
      const events = this.parseLogMessages(logMessages);
      
      for (const event of events) {
        await this.processBlockchainEvent({
          ...event,
          signature,
          block_time: context.slot || Date.now()
        });
      }
    } catch (error) {
      logger.error('Error handling program logs:', error);
    }
  }

  private parseLogMessages(logs: string[]): Partial<BlockchainEvent>[] {
    const events: Partial<BlockchainEvent>[] = [];

    for (const log of logs) {
      // Parse mint events
      if (log.includes('MintNFT')) {
        const mintMatch = log.match(/MintNFT: (\w+)/);
        if (mintMatch) {
          events.push({
            type: 'mint',
            mint_address: mintMatch[1],
            data: { log }
          });
        }
      }

      // Parse listing events
      if (log.includes('ListNFT')) {
        const listMatch = log.match(/ListNFT: (\w+) price: ([\d.]+)/);
        if (listMatch) {
          events.push({
            type: 'list',
            mint_address: listMatch[1],
            data: { price: parseFloat(listMatch[2]), log }
          });
        }
      }

      // Parse buy events
      if (log.includes('BuyNFT')) {
        const buyMatch = log.match(/BuyNFT: (\w+) buyer: (\w+) price: ([\d.]+)/);
        if (buyMatch) {
          events.push({
            type: 'buy',
            mint_address: buyMatch[1],
            data: { 
              buyer: buyMatch[2], 
              price: parseFloat(buyMatch[3]), 
              log 
            }
          });
        }
      }

      // Parse transfer events
      if (log.includes('Transfer')) {
        const transferMatch = log.match(/Transfer: (\w+) from: (\w+) to: (\w+)/);
        if (transferMatch) {
          events.push({
            type: 'transfer',
            mint_address: transferMatch[1],
            data: { 
              from: transferMatch[2], 
              to: transferMatch[3], 
              log 
            }
          });
        }
      }
    }

    return events;
  }

  private async processBlockchainEvent(event: BlockchainEvent) {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);

    try {
      // Store transaction
      await db.collection('transactions').insertOne({
        signature: event.signature,
        type: event.type,
        mint_address: event.mint_address,
        block_time: event.block_time,
        data: event.data,
        status: 'confirmed',
        created_at: new Date()
      });

      // Update specific collections based on event type
      switch (event.type) {
        case 'mint':
          await this.handleMintEvent(event);
          break;
        case 'list':
          await this.handleListEvent(event);
          break;
        case 'buy':
          await this.handleBuyEvent(event);
          break;
        case 'transfer':
          await this.handleTransferEvent(event);
          break;
      }

      logger.info(`Processed ${event.type} event for ${event.mint_address}`);
    } catch (error) {
      logger.error('Error processing blockchain event:', error);
    }
  }

  private async handleMintEvent(event: BlockchainEvent) {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    try {
      // Fetch NFT metadata from chain
      const nft = await this.metaplex.nfts().findByMint({
        mintAddress: new PublicKey(event.mint_address)
      });

      const metadata = nft.json || {};
      
      // Store NFT data
      await db.collection('nfts').insertOne({
        mint_address: event.mint_address,
        name: metadata.name || 'Unknown',
        symbol: metadata.symbol || '',
        description: metadata.description || '',
        image: metadata.image || '',
        collection: nft.collection?.address?.toString() || null,
        owner: nft.owners?.[0]?.address?.toString() || null,
        metadata_uri: nft.uri || '',
        attributes: metadata.attributes || [],
        verified: nft.collection?.verified || false,
        listed: false,
        created_at: new Date(),
        updated_at: new Date()
      });
    } catch (error) {
      logger.error(`Error handling mint event for ${event.mint_address}:`, error);
    }
  }

  private async handleListEvent(event: BlockchainEvent) {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    await db.collection('listings').insertOne({
      mint_address: event.mint_address,
      seller: event.data.seller || 'unknown',
      price: event.data.price,
      currency: 'SOL',
      marketplace: 'nftverse',
      active: true,
      signature: event.signature,
      created_at: new Date(),
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    });

    // Update NFT listing status
    await db.collection('nfts').updateOne(
      { mint_address: event.mint_address },
      { 
        $set: { 
          listed: true, 
          price: event.data.price,
          updated_at: new Date() 
        } 
      }
    );
  }

  private async handleBuyEvent(event: BlockchainEvent) {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    // Deactivate listing
    await db.collection('listings').updateMany(
      { mint_address: event.mint_address, active: true },
      { 
        $set: { 
          active: false, 
          buyer: event.data.buyer,
          sold_at: new Date() 
        } 
      }
    );

    // Update NFT ownership and listing status
    await db.collection('nfts').updateOne(
      { mint_address: event.mint_address },
      { 
        $set: { 
          owner: event.data.buyer,
          listed: false,
          last_sale_price: event.data.price,
          updated_at: new Date() 
        } 
      }
    );
  }

  private async handleTransferEvent(event: BlockchainEvent) {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    // Update NFT ownership
    await db.collection('nfts').updateOne(
      { mint_address: event.mint_address },
      { 
        $set: { 
          owner: event.data.to,
          updated_at: new Date() 
        } 
      }
    );

    // Deactivate any active listings if transferred
    await db.collection('listings').updateMany(
      { mint_address: event.mint_address, active: true },
      { $set: { active: false, transferred_at: new Date() } }
    );
  }

  private broadcastEvent(event: any) {
    const message = JSON.stringify(event);
    
    this.wsServer.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  public async getRecentTransactions(limit: number = 50): Promise<any[]> {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    return await db.collection('transactions')
      .find({})
      .sort({ block_time: -1 })
      .limit(limit)
      .toArray();
  }

  public async getTransactionsByMint(mintAddress: string): Promise<any[]> {
    const db = this.mongoClient.db(structuredConfig.mongodb.dbName);
    
    return await db.collection('transactions')
      .find({ mint_address: mintAddress })
      .sort({ block_time: -1 })
      .toArray();
  }

  public async subscribeToMint(mintAddress: string, callback: (event: any) => void): Promise<number> {
    const mintPubkey = new PublicKey(mintAddress);
    
    const subscriptionId = this.connection.onAccountChange(
      mintPubkey,
      (accountInfo, context) => {
        callback({
          mint_address: mintAddress,
          account_info: accountInfo,
          context
        });
      },
      'confirmed'
    );

    this.logSubscriptions.set(`mint_${mintAddress}`, subscriptionId);
    return subscriptionId;
  }

  public async unsubscribeFromMint(mintAddress: string): Promise<void> {
    const subscriptionId = this.logSubscriptions.get(`mint_${mintAddress}`);
    if (subscriptionId) {
      await this.connection.removeAccountChangeListener(subscriptionId);
      this.logSubscriptions.delete(`mint_${mintAddress}`);
    }
  }

  public async cleanup() {
    // Close all subscriptions
    for (const [key, subscriptionId] of this.logSubscriptions) {
      try {
        if (key.startsWith('mint_')) {
          await this.connection.removeAccountChangeListener(subscriptionId);
        } else {
          await this.connection.removeOnLogsListener(subscriptionId);
        }
      } catch (error) {
        logger.error(`Error removing subscription ${key}:`, error);
      }
    }

    // Close change streams
    for (const [key, stream] of this.changeStreams) {
      try {
        await stream.close();
      } catch (error) {
        logger.error(`Error closing change stream ${key}:`, error);
      }
    }

    // Close WebSocket server
    this.wsServer.close();

    // Close MongoDB connection
    await this.mongoClient.close();

    logger.info('Blockchain service cleanup completed');
  }
}

export default BlockchainService;
