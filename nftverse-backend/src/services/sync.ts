import { Connection, PublicKey, AccountInfo, ParsedInstruction, PartiallyDecodedInstruction } from '@solana/web3.js';
import { Metaplex } from '@metaplex-foundation/js';
import { NFT, Listing, Transaction, User, Collection, INFT, IListing, ITransaction } from '../models/db';
import { EventEmitter } from 'events';

interface SolanaEventData {
  signature: string;
  type: 'mint' | 'list' | 'delist' | 'buy' | 'bid' | 'transfer';
  mintAddress?: string;
  buyer?: string;
  seller?: string;
  amount?: number;
  timestamp: Date;
  blockTime: number;
  slot: number;
  metadata?: any;
}

interface ProgramAccount {
  pubkey: PublicKey;
  account: AccountInfo<Buffer>;
}

export class SolanaSyncService extends EventEmitter {
  private connection: Connection;
  private metaplex: Metaplex;
  private programIds: PublicKey[];
  private subscriptionIds: number[] = [];
  private isRunning = false;
  private lastProcessedSlot = 0;
  private processingQueue: SolanaEventData[] = [];
  private readonly MAX_QUEUE_SIZE = 1000;
  private readonly BATCH_SIZE = 50;

  constructor(
    rpcUrl: string,
    programIds: string[] = []
  ) {
    super();
    this.connection = new Connection(rpcUrl, {
      commitment: 'confirmed',
      wsEndpoint: rpcUrl.replace('https', 'wss'),
    });
    this.metaplex = Metaplex.make(this.connection);
    this.programIds = programIds.map(id => new PublicKey(id));
    
    // Set up error handling
    this.on('error', (error) => {
      console.error('SolanaSyncService error:', error);
    });
  }

  /**
   * Start synchronization service
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Sync service is already running');
      return;
    }

    try {
      this.isRunning = true;
      console.log('Starting Solana sync service...');

      // Get current slot
      this.lastProcessedSlot = await this.connection.getSlot();
      
      // Start listening to program account changes
      await this.subscribeToPrograms();
      
      // Start processing queue
      this.startQueueProcessor();
      
      // Start periodic slot monitoring
      this.startSlotMonitoring();

      console.log(`Sync service started. Monitoring ${this.programIds.length} programs from slot ${this.lastProcessedSlot}`);
      this.emit('started');
      
    } catch (error) {
      console.error('Error starting sync service:', error);
      this.isRunning = false;
      throw error;
    }
  }

  /**
   * Stop synchronization service
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    try {
      this.isRunning = false;
      console.log('Stopping Solana sync service...');

      // Unsubscribe from all accounts
      for (const subscriptionId of this.subscriptionIds) {
        await this.connection.removeAccountChangeListener(subscriptionId);
      }
      this.subscriptionIds = [];

      // Process remaining queue items
      await this.processQueueBatch();

      console.log('Sync service stopped');
      this.emit('stopped');
      
    } catch (error) {
      console.error('Error stopping sync service:', error);
      throw error;
    }
  }

  /**
   * Subscribe to program account changes
   */
  private async subscribeToPrograms(): Promise<void> {
    for (const programId of this.programIds) {
      try {
        const subscriptionId = this.connection.onProgramAccountChange(
          programId,
          (accountInfo: { accountId: PublicKey; accountInfo: AccountInfo<Buffer> }) => {
            this.handleAccountChange(accountInfo.accountId, accountInfo.accountInfo, programId);
          },
          'confirmed'
        );
        
        this.subscriptionIds.push(subscriptionId);
        console.log(`Subscribed to program ${programId.toString()}, subscription ID: ${subscriptionId}`);
        
      } catch (error) {
        console.error(`Error subscribing to program ${programId.toString()}:`, error);
      }
    }
  }

  /**
   * Handle account changes
   */
  private async handleAccountChange(
    accountId: PublicKey,
    accountInfo: AccountInfo<Buffer>,
    programId: PublicKey
  ): Promise<void> {
    try {
      // Parse account data based on program
      const eventData = await this.parseAccountData(accountId, accountInfo, programId);
      
      if (eventData) {
        // Add to processing queue
        this.addToQueue(eventData);
      }
      
    } catch (error) {
      console.error(`Error handling account change for ${accountId.toString()}:`, error);
      this.emit('error', error);
    }
  }

  /**
   * Parse account data to extract event information
   */
  private async parseAccountData(
    accountId: PublicKey,
    accountInfo: AccountInfo<Buffer>,
    programId: PublicKey
  ): Promise<SolanaEventData | null> {
    try {
      const slot = await this.connection.getSlot();
      const blockTime = await this.connection.getBlockTime(slot);
      
      // Check if this is an NFT mint account
      if (accountInfo.data.length === 82) {
        // Likely a token account
        return await this.parseTokenAccount(accountId, accountInfo, slot, blockTime || Date.now() / 1000);
      }
      
      // Check if this is metadata account
      if (accountInfo.owner.equals(new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s'))) {
        return await this.parseMetadataAccount(accountId, accountInfo, slot, blockTime || Date.now() / 1000);
      }
      
      // Parse instruction data for marketplace events
      return await this.parseMarketplaceEvent(accountId, accountInfo, programId, slot, blockTime || Date.now() / 1000);
      
    } catch (error) {
      console.error(`Error parsing account data for ${accountId.toString()}:`, error);
      return null;
    }
  }

  /**
   * Parse token account changes
   */
  private async parseTokenAccount(
    accountId: PublicKey,
    accountInfo: AccountInfo<Buffer>,
    slot: number,
    blockTime: number
  ): Promise<SolanaEventData | null> {
    try {
      // Parse token account data
      const tokenData = this.parseTokenAccountData(accountInfo.data);
      
      if (tokenData && tokenData.amount > 0) {
        return {
          signature: '', // Will be filled when processing
          type: 'transfer',
          mintAddress: tokenData.mint,
          buyer: tokenData.owner,
          amount: tokenData.amount,
          timestamp: new Date(blockTime * 1000),
          blockTime,
          slot,
          metadata: {
            accountId: accountId.toString(),
            programId: accountInfo.owner.toString()
          }
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing token account:', error);
      return null;
    }
  }

  /**
   * Parse metadata account changes
   */
  private async parseMetadataAccount(
    accountId: PublicKey,
    accountInfo: AccountInfo<Buffer>,
    slot: number,
    blockTime: number
  ): Promise<SolanaEventData | null> {
    try {
      // Use Metaplex to parse metadata
      const metadata = await this.metaplex.nfts().findByMint({ mintAddress: accountId });
      
      if (metadata) {
        return {
          signature: '',
          type: 'mint',
          mintAddress: metadata.address.toString(),
          timestamp: new Date(blockTime * 1000),
          blockTime,
          slot,
          metadata: {
            name: metadata.name,
            symbol: metadata.symbol,
            uri: metadata.uri,
            creators: metadata.creators
          }
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing metadata account:', error);
      return null;
    }
  }

  /**
   * Parse marketplace events
   */
  private async parseMarketplaceEvent(
    accountId: PublicKey,
    accountInfo: AccountInfo<Buffer>,
    programId: PublicKey,
    slot: number,
    blockTime: number
  ): Promise<SolanaEventData | null> {
    try {
      // This would be specific to your marketplace program
      // For now, return a generic marketplace event
      return {
        signature: '',
        type: 'list',
        timestamp: new Date(blockTime * 1000),
        blockTime,
        slot,
        metadata: {
          accountId: accountId.toString(),
          programId: programId.toString(),
          data: accountInfo.data.toString('base64')
        }
      };
    } catch (error) {
      console.error('Error parsing marketplace event:', error);
      return null;
    }
  }

  /**
   * Parse token account data buffer
   */
  private parseTokenAccountData(data: Buffer): any {
    try {
      if (data.length < 82) return null;
      
      // Token account layout:
      // mint: 32 bytes
      // owner: 32 bytes  
      // amount: 8 bytes
      // delegate: 32 bytes (optional)
      // state: 1 byte
      // isNative: 12 bytes (optional)
      // delegatedAmount: 8 bytes
      // closeAuthority: 32 bytes (optional)
      
      const mint = new PublicKey(data.slice(0, 32)).toString();
      const owner = new PublicKey(data.slice(32, 64)).toString();
      const amount = data.readBigUInt64LE(64);
      
      return {
        mint,
        owner,
        amount: Number(amount)
      };
    } catch (error) {
      console.error('Error parsing token account data:', error);
      return null;
    }
  }

  /**
   * Add event to processing queue
   */
  private addToQueue(eventData: SolanaEventData): void {
    if (this.processingQueue.length >= this.MAX_QUEUE_SIZE) {
      console.warn('Processing queue is full, dropping oldest events');
      this.processingQueue.shift();
    }
    
    this.processingQueue.push(eventData);
    this.emit('event', eventData);
  }

  /**
   * Start queue processor
   */
  private startQueueProcessor(): void {
    const processQueue = async () => {
      if (!this.isRunning) return;
      
      try {
        await this.processQueueBatch();
      } catch (error) {
        console.error('Error processing queue batch:', error);
      }
      
      // Schedule next processing
      setTimeout(processQueue, 1000); // Process every second
    };
    
    processQueue();
  }

  /**
   * Process a batch of events from the queue
   */
  private async processQueueBatch(): Promise<void> {
    const batch = this.processingQueue.splice(0, this.BATCH_SIZE);
    
    if (batch.length === 0) return;
    
    const promises = batch.map(event => this.processEvent(event));
    await Promise.allSettled(promises);
    
    console.log(`Processed ${batch.length} events`);
  }

  /**
   * Process individual event
   */
  private async processEvent(eventData: SolanaEventData): Promise<void> {
    try {
      switch (eventData.type) {
        case 'mint':
          await this.processMintEvent(eventData);
          break;
        case 'list':
          await this.processListEvent(eventData);
          break;
        case 'delist':
          await this.processDelistEvent(eventData);
          break;
        case 'buy':
          await this.processBuyEvent(eventData);
          break;
        case 'transfer':
          await this.processTransferEvent(eventData);
          break;
        case 'bid':
          await this.processBidEvent(eventData);
          break;
        default:
          console.log(`Unknown event type: ${eventData.type}`);
      }
      
      // Save transaction record
      await this.saveTransaction(eventData);
      
    } catch (error) {
      console.error(`Error processing ${eventData.type} event:`, error);
    }
  }

  /**
   * Process mint events
   */
  private async processMintEvent(eventData: SolanaEventData): Promise<void> {
    if (!eventData.mintAddress) return;
    
    try {
      // Check if NFT already exists
      const existingNFT = await NFT.findOne({ mint_address: eventData.mintAddress });
      if (existingNFT) {
        console.log(`NFT ${eventData.mintAddress} already exists`);
        return;
      }
      
      // Fetch metadata from chain
      const metadata = await this.metaplex.nfts().findByMint({ 
        mintAddress: new PublicKey(eventData.mintAddress) 
      });
      
      if (metadata) {
        // Create new NFT record
        const nft = new NFT({
          mint_address: eventData.mintAddress,
          metadata_uri: metadata.uri,
          owner: metadata.updateAuthorityAddress.toString(),
          name: metadata.name,
          symbol: metadata.symbol,
          description: metadata.json?.description,
          image: metadata.json?.image,
          attributes: metadata.json?.attributes || [],
          creators: metadata.creators.map(creator => ({
            address: creator.address.toString(),
            verified: creator.verified,
            share: creator.share
          })),
          seller_fee_basis_points: metadata.sellerFeeBasisPoints,
          is_mutable: metadata.isMutable,
          created_at: eventData.timestamp
        });
        
        await nft.save();
        console.log(`Created NFT record for ${eventData.mintAddress}`);
        
        // Emit event for real-time updates
        this.emit('nft_minted', nft);
      }
      
    } catch (error) {
      console.error(`Error processing mint event for ${eventData.mintAddress}:`, error);
    }
  }

  /**
   * Process list events
   */
  private async processListEvent(eventData: SolanaEventData): Promise<void> {
    if (!eventData.mintAddress || !eventData.seller || !eventData.amount) return;
    
    try {
      // Create new listing
      const listing = new Listing({
        mint_address: eventData.mintAddress,
        seller: eventData.seller,
        price: eventData.amount,
        currency: 'SOL',
        marketplace: 'nftverse',
        listing_type: 'fixed_price',
        active: true,
        created_at: eventData.timestamp
      });
      
      await listing.save();
      console.log(`Created listing for ${eventData.mintAddress} at ${eventData.amount} SOL`);
      
      // Emit event for real-time updates
      this.emit('nft_listed', listing);
      
    } catch (error) {
      console.error(`Error processing list event for ${eventData.mintAddress}:`, error);
    }
  }

  /**
   * Process delist events
   */
  private async processDelistEvent(eventData: SolanaEventData): Promise<void> {
    if (!eventData.mintAddress) return;
    
    try {
      // Deactivate listing
      await Listing.updateMany(
        { mint_address: eventData.mintAddress, active: true },
        { active: false, updated_at: eventData.timestamp }
      );
      
      console.log(`Delisted NFT ${eventData.mintAddress}`);
      
      // Emit event for real-time updates
      this.emit('nft_delisted', { mintAddress: eventData.mintAddress });
      
    } catch (error) {
      console.error(`Error processing delist event for ${eventData.mintAddress}:`, error);
    }
  }

  /**
   * Process buy events
   */
  private async processBuyEvent(eventData: SolanaEventData): Promise<void> {
    if (!eventData.mintAddress || !eventData.buyer || !eventData.seller || !eventData.amount) return;
    
    try {
      // Update NFT owner
      await NFT.findOneAndUpdate(
        { mint_address: eventData.mintAddress },
        { 
          owner: eventData.buyer,
          last_sale_price: eventData.amount,
          last_sale_date: eventData.timestamp,
          total_volume: { $inc: eventData.amount },
          updated_at: eventData.timestamp
        }
      );
      
      // Deactivate listing
      await Listing.updateMany(
        { mint_address: eventData.mintAddress, active: true },
        { active: false, updated_at: eventData.timestamp }
      );
      
      // Update user stats
      await User.findOneAndUpdate(
        { public_key: eventData.seller },
        { 
          $inc: { total_volume: eventData.amount, total_sales: 1 },
          updated_at: eventData.timestamp
        },
        { upsert: true }
      );
      
      console.log(`Processed sale: ${eventData.mintAddress} from ${eventData.seller} to ${eventData.buyer} for ${eventData.amount} SOL`);
      
      // Emit event for real-time updates
      this.emit('nft_sold', {
        mintAddress: eventData.mintAddress,
        buyer: eventData.buyer,
        seller: eventData.seller,
        amount: eventData.amount
      });
      
    } catch (error) {
      console.error(`Error processing buy event for ${eventData.mintAddress}:`, error);
    }
  }

  /**
   * Process transfer events
   */
  private async processTransferEvent(eventData: SolanaEventData): Promise<void> {
    if (!eventData.mintAddress || !eventData.buyer) return;
    
    try {
      // Update NFT owner
      await NFT.findOneAndUpdate(
        { mint_address: eventData.mintAddress },
        { 
          owner: eventData.buyer,
          updated_at: eventData.timestamp
        }
      );
      
      console.log(`Updated owner for ${eventData.mintAddress} to ${eventData.buyer}`);
      
      // Emit event for real-time updates
      this.emit('nft_transferred', {
        mintAddress: eventData.mintAddress,
        newOwner: eventData.buyer
      });
      
    } catch (error) {
      console.error(`Error processing transfer event for ${eventData.mintAddress}:`, error);
    }
  }

  /**
   * Process bid events
   */
  private async processBidEvent(eventData: SolanaEventData): Promise<void> {
    if (!eventData.mintAddress || !eventData.buyer || !eventData.amount) return;
    
    try {
      // Update auction listing with new bid
      await Listing.findOneAndUpdate(
        { 
          mint_address: eventData.mintAddress, 
          active: true,
          listing_type: 'auction'
        },
        {
          'auction_details.current_bid': eventData.amount,
          'auction_details.highest_bidder': eventData.buyer,
          $inc: { 'auction_details.bid_count': 1 },
          updated_at: eventData.timestamp
        }
      );
      
      console.log(`New bid on ${eventData.mintAddress}: ${eventData.amount} SOL from ${eventData.buyer}`);
      
      // Emit event for real-time updates
      this.emit('nft_bid', {
        mintAddress: eventData.mintAddress,
        bidder: eventData.buyer,
        amount: eventData.amount
      });
      
    } catch (error) {
      console.error(`Error processing bid event for ${eventData.mintAddress}:`, error);
    }
  }

  /**
   * Save transaction record
   */
  private async saveTransaction(eventData: SolanaEventData): Promise<void> {
    try {
      const transaction = new Transaction({
        signature: eventData.signature || 'pending',
        type: eventData.type,
        mint_address: eventData.mintAddress,
        buyer: eventData.buyer,
        seller: eventData.seller,
        amount: eventData.amount || 0,
        currency: 'SOL',
        timestamp: eventData.timestamp,
        block_time: eventData.blockTime,
        slot: eventData.slot,
        status: 'confirmed',
        metadata: eventData.metadata
      });
      
      await transaction.save();
    } catch (error) {
      console.error('Error saving transaction:', error);
    }
  }

  /**
   * Start slot monitoring for missed events
   */
  private startSlotMonitoring(): void {
    const monitorSlots = async () => {
      if (!this.isRunning) return;
      
      try {
        const currentSlot = await this.connection.getSlot();
        
        if (currentSlot > this.lastProcessedSlot + 1) {
          console.log(`Potential missed slots: ${this.lastProcessedSlot + 1} to ${currentSlot - 1}`);
          // Could implement backfill logic here
        }
        
        this.lastProcessedSlot = currentSlot;
      } catch (error) {
        console.error('Error monitoring slots:', error);
      }
      
      // Check every 30 seconds
      setTimeout(monitorSlots, 30000);
    };
    
    monitorSlots();
  }

  /**
   * Get service status
   */
  getStatus(): any {
    return {
      isRunning: this.isRunning,
      lastProcessedSlot: this.lastProcessedSlot,
      queueSize: this.processingQueue.length,
      programsMonitored: this.programIds.length,
      subscriptions: this.subscriptionIds.length
    };
  }

  /**
   * Manual sync for specific mint
   */
  async syncNFT(mintAddress: string): Promise<void> {
    try {
      const metadata = await this.metaplex.nfts().findByMint({ 
        mintAddress: new PublicKey(mintAddress) 
      });
      
      if (metadata) {
        await this.processMintEvent({
          signature: '',
          type: 'mint',
          mintAddress,
          timestamp: new Date(),
          blockTime: Date.now() / 1000,
          slot: await this.connection.getSlot(),
          metadata: {
            name: metadata.name,
            symbol: metadata.symbol,
            uri: metadata.uri
          }
        });
      }
    } catch (error) {
      console.error(`Error manually syncing NFT ${mintAddress}:`, error);
      throw error;
    }
  }
}

// Export singleton instance
let syncService: SolanaSyncService | null = null;

export const createSyncService = (rpcUrl: string, programIds: string[]): SolanaSyncService => {
  if (!syncService) {
    syncService = new SolanaSyncService(rpcUrl, programIds);
  }
  return syncService;
};

export const getSyncService = (): SolanaSyncService | null => {
  return syncService;
};
