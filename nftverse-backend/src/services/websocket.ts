import WebSocket from 'ws';
import { EventEmitter } from 'events';
import mongoose from 'mongoose';
import { NFT, Listing, Transaction, User, Collection } from '../models/db';
import { getSyncService } from './sync';

interface WebSocketClient {
  id: string;
  socket: WebSocket;
  subscriptions: Set<string>;
  metadata: {
    userAgent?: string;
    ipAddress?: string;
    connectedAt: Date;
    lastActivity: Date;
  };
}

interface SubscriptionFilter {
  type: 'nft' | 'listing' | 'transaction' | 'user' | 'collection';
  filters?: {
    mintAddress?: string;
    collection?: string;
    owner?: string;
    seller?: string;
    priceRange?: { min: number; max: number };
    attributes?: Array<{ trait_type: string; value: string }>;
  };
}

interface WebSocketMessage {
  type: 'subscribe' | 'unsubscribe' | 'ping' | 'pong';
  id?: string;
  subscription?: SubscriptionFilter;
  data?: any;
}

interface ChangeStreamEvent {
  _id: any;
  operationType: 'insert' | 'update' | 'delete' | 'replace' | 'invalidate';
  clusterTime: any;
  documentKey: { _id: any };
  fullDocument?: any;
  updateDescription?: {
    updatedFields: any;
    removedFields: string[];
  };
}

export class WebSocketService extends EventEmitter {
  private wss: WebSocket.Server;
  private clients: Map<string, WebSocketClient> = new Map();
  private changeStreams: Map<string, mongoose.ChangeStream> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private clientCleanupInterval: NodeJS.Timeout | null = null;
  private readonly HEARTBEAT_INTERVAL = 30000; // 30 seconds
  private readonly CLIENT_TIMEOUT = 60000; // 60 seconds
  private readonly MAX_CLIENTS = 10000;

  constructor(port: number = 8081) {
    super();
    
    this.wss = new WebSocket.Server({ 
      port,
      perMessageDeflate: {
        zlibDeflateOptions: {
          chunkSize: 1024,
          windowBits: 13,
          level: 3,
        },
        threshold: 1024,
        concurrencyLimit: 10,
        deflateOnNoContextTakeover: false,
        inflateOnNoContextTakeover: false,
      }
    });

    this.setupWebSocketServer();
    this.setupChangeStreams();
    this.startHeartbeat();
    this.startClientCleanup();

    console.log(`WebSocket server started on port ${port}`);
  }

  /**
   * Setup WebSocket server event handlers
   */
  private setupWebSocketServer(): void {
    this.wss.on('connection', (socket: WebSocket, request: any) => {
      this.handleNewConnection(socket, request);
    });

    this.wss.on('error', (error: Error) => {
      console.error('WebSocket server error:', error);
      this.emit('error', error);
    });
  }

  /**
   * Handle new WebSocket connection
   */
  private handleNewConnection(socket: WebSocket, request: any): void {
    if (this.clients.size >= this.MAX_CLIENTS) {
      console.warn('Maximum client limit reached, rejecting connection');
      socket.close(1013, 'Server overloaded');
      return;
    }

    const clientId = this.generateClientId();
    const client: WebSocketClient = {
      id: clientId,
      socket,
      subscriptions: new Set(),
      metadata: {
        userAgent: request.headers['user-agent'],
        ipAddress: request.connection.remoteAddress,
        connectedAt: new Date(),
        lastActivity: new Date()
      }
    };

    this.clients.set(clientId, client);
    console.log(`New WebSocket connection: ${clientId} from ${client.metadata.ipAddress}`);

    // Setup client event handlers
    socket.on('message', (data: WebSocket.Data) => {
      this.handleClientMessage(clientId, data);
    });

    socket.on('close', (code: number, reason: string) => {
      this.handleClientDisconnect(clientId, code, reason);
    });

    socket.on('error', (error: Error) => {
      console.error(`WebSocket client error ${clientId}:`, error);
      this.removeClient(clientId);
    });

    socket.on('pong', () => {
      const client = this.clients.get(clientId);
      if (client) {
        client.metadata.lastActivity = new Date();
      }
    });

    // Send welcome message
    this.sendToClient(clientId, {
      type: 'connected',
      data: {
        clientId,
        serverTime: new Date().toISOString(),
        availableSubscriptions: ['nft', 'listing', 'transaction', 'user', 'collection']
      }
    });

    this.emit('client_connected', { clientId, client });
  }

  /**
   * Handle client message
   */
  private handleClientMessage(clientId: string, data: WebSocket.Data): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.metadata.lastActivity = new Date();

    try {
      const message: WebSocketMessage = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'subscribe':
          this.handleSubscription(clientId, message);
          break;
        case 'unsubscribe':
          this.handleUnsubscription(clientId, message);
          break;
        case 'ping':
          this.sendToClient(clientId, { type: 'pong' });
          break;
        default:
          console.warn(`Unknown message type from ${clientId}:`, message.type);
      }
    } catch (error) {
      console.error(`Error parsing message from ${clientId}:`, error);
      this.sendToClient(clientId, {
        type: 'error',
        data: { message: 'Invalid JSON format' }
      });
    }
  }

  /**
   * Handle client subscription
   */
  private handleSubscription(clientId: string, message: WebSocketMessage): void {
    const client = this.clients.get(clientId);
    if (!client || !message.subscription) return;

    const subscriptionKey = this.generateSubscriptionKey(message.subscription);
    client.subscriptions.add(subscriptionKey);

    console.log(`Client ${clientId} subscribed to ${subscriptionKey}`);

    this.sendToClient(clientId, {
      type: 'subscribed',
      id: message.id,
      data: {
        subscription: message.subscription,
        subscriptionKey
      }
    });

    this.emit('subscription_added', { clientId, subscription: message.subscription });
  }

  /**
   * Handle client unsubscription
   */
  private handleUnsubscription(clientId: string, message: WebSocketMessage): void {
    const client = this.clients.get(clientId);
    if (!client || !message.subscription) return;

    const subscriptionKey = this.generateSubscriptionKey(message.subscription);
    client.subscriptions.delete(subscriptionKey);

    console.log(`Client ${clientId} unsubscribed from ${subscriptionKey}`);

    this.sendToClient(clientId, {
      type: 'unsubscribed',
      id: message.id,
      data: {
        subscription: message.subscription,
        subscriptionKey
      }
    });

    this.emit('subscription_removed', { clientId, subscription: message.subscription });
  }

  /**
   * Handle client disconnect
   */
  private handleClientDisconnect(clientId: string, code: number, reason: string): void {
    console.log(`Client ${clientId} disconnected: ${code} - ${reason}`);
    this.removeClient(clientId);
  }

  /**
   * Remove client and cleanup
   */
  private removeClient(clientId: string): void {
    const client = this.clients.get(clientId);
    if (client) {
      client.socket.terminate();
      this.clients.delete(clientId);
      
      this.emit('client_disconnected', { clientId });
      console.log(`Removed client ${clientId}`);
    }
  }

  /**
   * Setup MongoDB change streams
   */
  private setupChangeStreams(): void {
    // NFT change stream
    const nftChangeStream = NFT.watch([], { fullDocument: 'updateLookup' });
    nftChangeStream.on('change', (change: ChangeStreamEvent) => {
      this.handleNFTChange(change);
    });
    this.changeStreams.set('nft', nftChangeStream);

    // Listing change stream
    const listingChangeStream = Listing.watch([], { fullDocument: 'updateLookup' });
    listingChangeStream.on('change', (change: ChangeStreamEvent) => {
      this.handleListingChange(change);
    });
    this.changeStreams.set('listing', listingChangeStream);

    // Transaction change stream
    const transactionChangeStream = Transaction.watch([], { fullDocument: 'updateLookup' });
    transactionChangeStream.on('change', (change: ChangeStreamEvent) => {
      this.handleTransactionChange(change);
    });
    this.changeStreams.set('transaction', transactionChangeStream);

    // User change stream
    const userChangeStream = User.watch([], { fullDocument: 'updateLookup' });
    userChangeStream.on('change', (change: ChangeStreamEvent) => {
      this.handleUserChange(change);
    });
    this.changeStreams.set('user', userChangeStream);

    // Collection change stream
    const collectionChangeStream = Collection.watch([], { fullDocument: 'updateLookup' });
    collectionChangeStream.on('change', (change: ChangeStreamEvent) => {
      this.handleCollectionChange(change);
    });
    this.changeStreams.set('collection', collectionChangeStream);

    console.log('MongoDB change streams initialized');
  }

  /**
   * Handle NFT changes
   */
  private handleNFTChange(change: ChangeStreamEvent): void {
    if (!change.fullDocument) return;

    const nft = change.fullDocument;
    const eventData = {
      type: 'nft_change',
      operation: change.operationType,
      data: nft,
      timestamp: new Date()
    };

    // Broadcast to interested clients
    this.broadcastToSubscribers('nft', eventData, (subscription) => {
      const filters = subscription.filters;
      if (!filters) return true;

      // Apply filters
      if (filters.mintAddress && filters.mintAddress !== nft.mint_address) return false;
      if (filters.collection && filters.collection !== nft.collection) return false;
      if (filters.owner && filters.owner !== nft.owner) return false;
      
      if (filters.priceRange && nft.last_sale_price) {
        if (nft.last_sale_price < filters.priceRange.min || 
            nft.last_sale_price > filters.priceRange.max) return false;
      }

      if (filters.attributes && filters.attributes.length > 0) {
        const hasMatchingAttribute = filters.attributes.some(filterAttr =>
          nft.attributes.some((nftAttr: any) =>
            nftAttr.trait_type === filterAttr.trait_type && 
            nftAttr.value === filterAttr.value
          )
        );
        if (!hasMatchingAttribute) return false;
      }

      return true;
    });
  }

  /**
   * Handle Listing changes
   */
  private handleListingChange(change: ChangeStreamEvent): void {
    if (!change.fullDocument) return;

    const listing = change.fullDocument;
    const eventData = {
      type: 'listing_change',
      operation: change.operationType,
      data: listing,
      timestamp: new Date()
    };

    this.broadcastToSubscribers('listing', eventData, (subscription) => {
      const filters = subscription.filters;
      if (!filters) return true;

      if (filters.mintAddress && filters.mintAddress !== listing.mint_address) return false;
      if (filters.seller && filters.seller !== listing.seller) return false;
      
      if (filters.priceRange) {
        if (listing.price < filters.priceRange.min || 
            listing.price > filters.priceRange.max) return false;
      }

      return true;
    });
  }

  /**
   * Handle Transaction changes
   */
  private handleTransactionChange(change: ChangeStreamEvent): void {
    if (!change.fullDocument) return;

    const transaction = change.fullDocument;
    const eventData = {
      type: 'transaction_change',
      operation: change.operationType,
      data: transaction,
      timestamp: new Date()
    };

    this.broadcastToSubscribers('transaction', eventData, (subscription) => {
      const filters = subscription.filters;
      if (!filters) return true;

      if (filters.mintAddress && filters.mintAddress !== transaction.mint_address) return false;
      if (filters.seller && filters.seller !== transaction.seller) return false;

      return true;
    });
  }

  /**
   * Handle User changes
   */
  private handleUserChange(change: ChangeStreamEvent): void {
    if (!change.fullDocument) return;

    const user = change.fullDocument;
    const eventData = {
      type: 'user_change',
      operation: change.operationType,
      data: user,
      timestamp: new Date()
    };

    this.broadcastToSubscribers('user', eventData);
  }

  /**
   * Handle Collection changes
   */
  private handleCollectionChange(change: ChangeStreamEvent): void {
    if (!change.fullDocument) return;

    const collection = change.fullDocument;
    const eventData = {
      type: 'collection_change',
      operation: change.operationType,
      data: collection,
      timestamp: new Date()
    };

    this.broadcastToSubscribers('collection', eventData, (subscription) => {
      const filters = subscription.filters;
      if (!filters) return true;

      if (filters.collection && filters.collection !== collection.symbol) return false;

      return true;
    });
  }

  /**
   * Broadcast to subscribers with optional filtering
   */
  private broadcastToSubscribers(
    type: string, 
    eventData: any, 
    filter?: (subscription: SubscriptionFilter) => boolean
  ): void {
    let sentCount = 0;

    for (const [clientId, client] of this.clients) {
      for (const subscriptionKey of client.subscriptions) {
        const subscription = this.parseSubscriptionKey(subscriptionKey);
        
        if (subscription && subscription.type === type) {
          if (!filter || filter(subscription)) {
            this.sendToClient(clientId, eventData);
            sentCount++;
            break; // Only send once per client
          }
        }
      }
    }

    if (sentCount > 0) {
      console.log(`Broadcasted ${type} event to ${sentCount} clients`);
    }
  }

  /**
   * Send message to specific client
   */
  private sendToClient(clientId: string, message: any): void {
    const client = this.clients.get(clientId);
    if (!client || client.socket.readyState !== WebSocket.OPEN) return;

    try {
      client.socket.send(JSON.stringify(message));
    } catch (error) {
      console.error(`Error sending message to client ${clientId}:`, error);
      this.removeClient(clientId);
    }
  }

  /**
   * Broadcast to all connected clients
   */
  public broadcast(message: any): void {
    const messageStr = JSON.stringify(message);
    let sentCount = 0;

    for (const [clientId, client] of this.clients) {
      if (client.socket.readyState === WebSocket.OPEN) {
        try {
          client.socket.send(messageStr);
          sentCount++;
        } catch (error) {
          console.error(`Error broadcasting to client ${clientId}:`, error);
          this.removeClient(clientId);
        }
      }
    }

    console.log(`Broadcasted message to ${sentCount} clients`);
  }

  /**
   * Generate unique client ID
   */
  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate subscription key
   */
  private generateSubscriptionKey(subscription: SubscriptionFilter): string {
    return JSON.stringify(subscription);
  }

  /**
   * Parse subscription key back to object
   */
  private parseSubscriptionKey(key: string): SubscriptionFilter | null {
    try {
      return JSON.parse(key);
    } catch (error) {
      return null;
    }
  }

  /**
   * Start heartbeat to keep connections alive
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      for (const [clientId, client] of this.clients) {
        if (client.socket.readyState === WebSocket.OPEN) {
          try {
            client.socket.ping();
          } catch (error) {
            console.error(`Error pinging client ${clientId}:`, error);
            this.removeClient(clientId);
          }
        } else {
          this.removeClient(clientId);
        }
      }
    }, this.HEARTBEAT_INTERVAL);
  }

  /**
   * Start client cleanup for inactive connections
   */
  private startClientCleanup(): void {
    this.clientCleanupInterval = setInterval(() => {
      const now = new Date();
      const clientsToRemove: string[] = [];

      for (const [clientId, client] of this.clients) {
        const timeSinceActivity = now.getTime() - client.metadata.lastActivity.getTime();
        
        if (timeSinceActivity > this.CLIENT_TIMEOUT) {
          clientsToRemove.push(clientId);
        }
      }

      for (const clientId of clientsToRemove) {
        console.log(`Removing inactive client: ${clientId}`);
        this.removeClient(clientId);
      }

      if (clientsToRemove.length > 0) {
        console.log(`Cleaned up ${clientsToRemove.length} inactive clients`);
      }
    }, this.CLIENT_TIMEOUT);
  }

  /**
   * Setup sync service integration
   */
  public setupSyncIntegration(): void {
    const syncService = getSyncService();
    if (!syncService) {
      console.warn('Sync service not available for WebSocket integration');
      return;
    }

    // Listen to sync service events
    syncService.on('nft_minted', (nft) => {
      this.broadcast({
        type: 'nft_minted',
        data: nft,
        timestamp: new Date()
      });
    });

    syncService.on('nft_listed', (listing) => {
      this.broadcast({
        type: 'nft_listed',
        data: listing,
        timestamp: new Date()
      });
    });

    syncService.on('nft_sold', (saleData) => {
      this.broadcast({
        type: 'nft_sold',
        data: saleData,
        timestamp: new Date()
      });
    });

    syncService.on('nft_bid', (bidData) => {
      this.broadcast({
        type: 'nft_bid',
        data: bidData,
        timestamp: new Date()
      });
    });

    console.log('WebSocket sync integration setup complete');
  }

  /**
   * Get service statistics
   */
  public getStats(): any {
    return {
      connectedClients: this.clients.size,
      activeChangeStreams: this.changeStreams.size,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      clients: Array.from(this.clients.values()).map(client => ({
        id: client.id,
        subscriptions: client.subscriptions.size,
        connectedAt: client.metadata.connectedAt,
        lastActivity: client.metadata.lastActivity,
        ipAddress: client.metadata.ipAddress
      }))
    };
  }

  /**
   * Graceful shutdown
   */
  public async shutdown(): Promise<void> {
    console.log('Shutting down WebSocket service...');

    // Clear intervals
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    if (this.clientCleanupInterval) {
      clearInterval(this.clientCleanupInterval);
    }

    // Close all client connections
    for (const [clientId, client] of this.clients) {
      client.socket.close(1001, 'Server shutdown');
    }
    this.clients.clear();

    // Close change streams
    for (const [name, stream] of this.changeStreams) {
      try {
        await stream.close();
        console.log(`Closed ${name} change stream`);
      } catch (error) {
        console.error(`Error closing ${name} change stream:`, error);
      }
    }
    this.changeStreams.clear();

    // Close WebSocket server
    this.wss.close((error) => {
      if (error) {
        console.error('Error closing WebSocket server:', error);
      } else {
        console.log('WebSocket server closed');
      }
    });

    this.emit('shutdown');
  }
}

// Export singleton instance
let wsService: WebSocketService | null = null;

export const createWebSocketService = (port?: number): WebSocketService => {
  if (!wsService) {
    wsService = new WebSocketService(port);
  }
  return wsService;
};

export const getWebSocketService = (): WebSocketService | null => {
  return wsService;
};
