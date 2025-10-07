import { Connection, PublicKey, Keypair, VersionedTransaction } from '@solana/web3.js';
import { Metaplex, keypairIdentity, bundlrStorage } from '@metaplex-foundation/js';
import { config } from '../config';
import { createModuleLogger } from '../utils/logger';

const logger = createModuleLogger('solana-service');

export interface SolanaService {
  connection: Connection;
  metaplex: Metaplex;
  programId: PublicKey;
  serverKeypair?: Keypair;
}

let solanaServiceInstance: SolanaService | null = null;

/**
 * Initialize Solana connection and services
 */
export async function initializeSolana(): Promise<SolanaService> {
  if (solanaServiceInstance) {
    return solanaServiceInstance;
  }

  try {
    logger.info('Initializing Solana connection...');
    
    // Create connection with optimized settings
    const connection = new Connection(config.SOLANA_RPC_URL, {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 30000,
      wsEndpoint: config.SOLANA_RPC_URL.replace('https://', 'wss://').replace('http://', 'ws://'),
    });

    // Test connection
    const version = await connection.getVersion();
    logger.info(`Connected to Solana cluster: ${version['solana-core']}`);

    // Initialize program ID
    const programId = new PublicKey(config.NFTVERSE_PROGRAM_ID);
    logger.info(`NFTVerse Program ID: ${programId.toString()}`);

    // Initialize server keypair if private key is provided
    let serverKeypair: Keypair | undefined;
    if (config.WALLET_PRIVATE_KEY) {
      try {
        const privateKeyArray = JSON.parse(config.WALLET_PRIVATE_KEY);
        serverKeypair = Keypair.fromSecretKey(Uint8Array.from(privateKeyArray));
        logger.info(`Server wallet: ${serverKeypair.publicKey.toString()}`);
      } catch (error) {
        logger.warn('Invalid server wallet private key format');
      }
    }

    // Initialize Metaplex
    const metaplexBuilder = Metaplex.make(connection);
    
    if (serverKeypair) {
      metaplexBuilder.use(keypairIdentity(serverKeypair));
    }
    
    // Configure Bundlr for metadata storage
    metaplexBuilder.use(bundlrStorage({
      address: config.BUNDLR_URL,
      providerUrl: config.SOLANA_RPC_URL,
      timeout: 60000,
    }));

    const metaplex = metaplexBuilder;
    logger.info('Metaplex initialized successfully');

    solanaServiceInstance = {
      connection,
      metaplex,
      programId,
      serverKeypair,
    };

    logger.info('✅ Solana service initialized successfully');
    return solanaServiceInstance;

  } catch (error) {
    logger.error('Failed to initialize Solana service:', error);
    throw new Error(`Solana initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get existing Solana service instance
 */
export function getSolanaService(): SolanaService {
  if (!solanaServiceInstance) {
    throw new Error('Solana service not initialized. Call initializeSolana() first.');
  }
  return solanaServiceInstance;
}

/**
 * Create a connection with custom configuration
 */
export function createCustomConnection(
  rpcUrl: string,
  commitment: 'processed' | 'confirmed' | 'finalized' = 'confirmed'
): Connection {
  return new Connection(rpcUrl, {
    commitment,
    confirmTransactionInitialTimeout: 30000,
  });
}

/**
 * Get current network stats
 */
export async function getNetworkStats(): Promise<{
  slot: number;
  blockHeight: number;
  epochInfo: any;
  supply: number;
  version: any;
}> {
  const { connection } = getSolanaService();
  
  const [slot, blockHeight, epochInfo, supply, version] = await Promise.all([
    connection.getSlot(),
    connection.getBlockHeight(),
    connection.getEpochInfo(),
    connection.getTotalSupply(),
    connection.getVersion(),
  ]);

  return {
    slot,
    blockHeight,
    epochInfo,
    supply,
    version,
  };
}

/**
 * Get account info with error handling
 */
export async function getAccountInfo(publicKey: PublicKey | string) {
  try {
    const { connection } = getSolanaService();
    const pubkey = typeof publicKey === 'string' ? new PublicKey(publicKey) : publicKey;
    
    const accountInfo = await connection.getAccountInfo(pubkey);
    return accountInfo;
  } catch (error) {
    logger.error(`Failed to get account info for ${publicKey}:`, error);
    throw error;
  }
}

/**
 * Send and confirm transaction with retries
 */
export async function sendAndConfirmTransaction(
  transaction: VersionedTransaction,
  signers?: Keypair[],
  maxRetries: number = 3
): Promise<string> {
  const { connection } = getSolanaService();
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      logger.info(`Sending transaction (attempt ${attempt}/${maxRetries})`);
      
      // Send transaction
      const signature = await connection.sendTransaction(transaction, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });

      logger.info(`Transaction sent: ${signature}`);

      // Confirm transaction
      const confirmation = await connection.confirmTransaction({
        signature,
        blockhash: transaction.message.recentBlockhash!,
        lastValidBlockHeight: await connection.getBlockHeight() + 150,
      });

      if (confirmation.value.err) {
        throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
      }

      logger.info(`Transaction confirmed: ${signature}`);
      return signature;

    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown transaction error');
      logger.warn(`Transaction attempt ${attempt} failed:`, lastError.message);
      
      if (attempt < maxRetries) {
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  throw lastError || new Error('Transaction failed after all retries');
}

/**
 * Get balance in SOL
 */
export async function getBalance(publicKey: PublicKey | string): Promise<number> {
  const { connection } = getSolanaService();
  const pubkey = typeof publicKey === 'string' ? new PublicKey(publicKey) : publicKey;
  
  const balance = await connection.getBalance(pubkey);
  return balance / 1e9; // Convert lamports to SOL
}

/**
 * Validate Solana public key
 */
export function isValidPublicKey(publicKey: string): boolean {
  try {
    new PublicKey(publicKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get recent blockhash
 */
export async function getRecentBlockhash(): Promise<{ blockhash: string; lastValidBlockHeight: number }> {
  const { connection } = getSolanaService();
  
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  
  return {
    blockhash,
    lastValidBlockHeight,
  };
}
