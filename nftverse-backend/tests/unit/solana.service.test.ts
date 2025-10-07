import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Connection, PublicKey } from '@solana/web3.js';
import { SolanaService } from '../../src/services/solana';

// Mock Solana connection
jest.mock('@solana/web3.js');
jest.mock('@metaplex-foundation/js');

const MockedConnection = Connection as jest.MockedClass<typeof Connection>;
const MockedPublicKey = PublicKey as jest.MockedClass<typeof PublicKey>;

describe('SolanaService', () => {
  let solanaService: SolanaService;
  let mockConnection: jest.Mocked<Connection>;

  beforeEach(() => {
    mockConnection = {
      getAccountInfo: jest.fn(),
      getTokenAccountsByOwner: jest.fn(),
      getParsedAccountInfo: jest.fn(),
      sendTransaction: jest.fn(),
      confirmTransaction: jest.fn(),
      getBalance: jest.fn(),
      onLogs: jest.fn(),
      removeOnLogsListener: jest.fn()
    } as any;

    MockedConnection.mockImplementation(() => mockConnection);
    solanaService = new SolanaService();
  });

  describe('connection', () => {
    it('should initialize connection with correct RPC URL', () => {
      expect(MockedConnection).toHaveBeenCalledWith(
        process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
      );
    });

    it('should return connection instance', () => {
      const connection = solanaService.getConnection();
      expect(connection).toBe(mockConnection);
    });
  });

  describe('validateMintAddress', () => {
    it('should return true for valid mint address', () => {
      MockedPublicKey.prototype.constructor = jest.fn();
      MockedPublicKey.isOnCurve = jest.fn().mockReturnValue(true);

      const result = solanaService.validateMintAddress('valid_mint_address');
      expect(result).toBe(true);
    });

    it('should return false for invalid mint address', () => {
      MockedPublicKey.prototype.constructor = jest.fn().mockImplementation(() => {
        throw new Error('Invalid public key');
      });

      const result = solanaService.validateMintAddress('invalid_mint_address');
      expect(result).toBe(false);
    });
  });

  describe('getNFTMetadata', () => {
    it('should fetch NFT metadata successfully', async () => {
      const mockMetadata = {
        name: 'Test NFT',
        symbol: 'TEST',
        description: 'Test Description',
        image: 'https://example.com/image.png',
        attributes: []
      };

      mockConnection.getAccountInfo.mockResolvedValue({
        data: Buffer.from('mock_account_data'),
        executable: false,
        lamports: 1000000,
        owner: new PublicKey('11111111111111111111111111111111'),
      });

      // Mock Metaplex metadata parsing
      const result = await solanaService.getNFTMetadata('test_mint_address');
      expect(mockConnection.getAccountInfo).toHaveBeenCalled();
    });

    it('should handle metadata fetch errors', async () => {
      mockConnection.getAccountInfo.mockRejectedValue(new Error('Network error'));

      await expect(
        solanaService.getNFTMetadata('invalid_mint_address')
      ).rejects.toThrow('Network error');
    });
  });

  describe('getTokenBalance', () => {
    it('should return token balance for valid address', async () => {
      mockConnection.getTokenAccountsByOwner.mockResolvedValue({
        value: [{
          account: {
            data: {
              parsed: {
                info: {
                  tokenAmount: {
                    uiAmount: 1.5,
                    decimals: 9
                  }
                }
              }
            }
          },
          pubkey: new PublicKey('test_token_account')
        }]
      });

      const balance = await solanaService.getTokenBalance(
        'test_wallet_address',
        'test_mint_address'
      );

      expect(balance).toBe(1.5);
      expect(mockConnection.getTokenAccountsByOwner).toHaveBeenCalled();
    });

    it('should return 0 for wallet with no tokens', async () => {
      mockConnection.getTokenAccountsByOwner.mockResolvedValue({
        value: []
      });

      const balance = await solanaService.getTokenBalance(
        'test_wallet_address',
        'test_mint_address'
      );

      expect(balance).toBe(0);
    });
  });

  describe('getSolBalance', () => {
    it('should return SOL balance in SOL units', async () => {
      mockConnection.getBalance.mockResolvedValue(1500000000); // 1.5 SOL in lamports

      const balance = await solanaService.getSolBalance('test_wallet_address');

      expect(balance).toBe(1.5);
      expect(mockConnection.getBalance).toHaveBeenCalledWith(
        expect.any(MockedPublicKey)
      );
    });

    it('should handle balance fetch errors', async () => {
      mockConnection.getBalance.mockRejectedValue(new Error('RPC error'));

      await expect(
        solanaService.getSolBalance('invalid_wallet_address')
      ).rejects.toThrow('RPC error');
    });
  });

  describe('subscribeToLogs', () => {
    it('should subscribe to program logs', () => {
      const mockCallback = jest.fn();
      const mockSubscriptionId = 12345;
      
      mockConnection.onLogs.mockReturnValue(mockSubscriptionId);

      const subscriptionId = solanaService.subscribeToLogs(
        'test_program_id',
        mockCallback
      );

      expect(subscriptionId).toBe(mockSubscriptionId);
      expect(mockConnection.onLogs).toHaveBeenCalledWith(
        expect.any(MockedPublicKey),
        mockCallback,
        'confirmed'
      );
    });
  });

  describe('unsubscribeFromLogs', () => {
    it('should unsubscribe from program logs', async () => {
      mockConnection.removeOnLogsListener.mockResolvedValue(true);

      const result = await solanaService.unsubscribeFromLogs(12345);

      expect(result).toBe(true);
      expect(mockConnection.removeOnLogsListener).toHaveBeenCalledWith(12345);
    });
  });
});
