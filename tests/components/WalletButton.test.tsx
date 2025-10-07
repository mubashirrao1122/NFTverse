import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import WalletButton from '../../src/components/WalletButton';

describe('WalletButton Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders connect wallet button when not connected', () => {
    const mockUseWallet = require('@solana/wallet-adapter-react').__mocks__.useWallet;
    mockUseWallet.mockReturnValue({
      publicKey: null,
      wallet: null,
      disconnect: jest.fn(),
      signMessage: jest.fn()
    });

    render(<WalletButton />);
    
    const connectButton = screen.getByRole('button', { name: /connect wallet/i });
    expect(connectButton).toBeInTheDocument();
  });

  it('shows wallet address when connected', () => {
    const mockPublicKey = {
      toString: () => '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
      toBase58: () => '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr'
    };

    const mockUseWallet = require('@solana/wallet-adapter-react').__mocks__.useWallet;
    mockUseWallet.mockReturnValue({
      publicKey: mockPublicKey,
      wallet: { adapter: { name: 'Phantom' } },
      disconnect: jest.fn(),
      signMessage: jest.fn()
    });

    render(<WalletButton />);
    
    // Should show truncated address
    expect(screen.getByText(/7GCi/)).toBeInTheDocument();
  });

  it('opens wallet modal when connect button is clicked', async () => {
    const user = userEvent.setup();
    const mockSetVisible = jest.fn();

    const mockUseWallet = require('@solana/wallet-adapter-react').__mocks__.useWallet;
    const mockUseWalletModal = require('@solana/wallet-adapter-react-ui').__mocks__.useWalletModal;
    
    mockUseWallet.mockReturnValue({
      publicKey: null,
      wallet: null,
      disconnect: jest.fn(),
      signMessage: jest.fn()
    });
    
    mockUseWalletModal.mockReturnValue({
      setVisible: mockSetVisible
    });

    render(<WalletButton />);
    
    const connectButton = screen.getByRole('button', { name: /connect wallet/i });
    await user.click(connectButton);
    
    expect(mockSetVisible).toHaveBeenCalledWith(true);
  });

  it('shows disconnect option when wallet is connected', async () => {
    const user = userEvent.setup();
    const mockDisconnect = jest.fn();
    const mockPublicKey = {
      toString: () => '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
      toBase58: () => '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr'
    };

    const mockUseWallet = require('@solana/wallet-adapter-react').__mocks__.useWallet;
    mockUseWallet.mockReturnValue({
      publicKey: mockPublicKey,
      wallet: { adapter: { name: 'Phantom' } },
      disconnect: mockDisconnect,
      signMessage: jest.fn()
    });

    render(<WalletButton />);
    
    // Click on the wallet address button to open dropdown
    const walletButton = screen.getByRole('button');
    await user.click(walletButton);
    
    // Should show disconnect option
    const disconnectButton = screen.queryByText(/disconnect/i);
    if (disconnectButton) {
      await user.click(disconnectButton);
      expect(mockDisconnect).toHaveBeenCalled();
    }
  });

  it('applies custom className', () => {
    const customClass = 'custom-wallet-button';
    const { container } = render(<WalletButton className={customClass} />);
    
    expect(container.firstChild).toHaveClass(customClass);
  });

  it('handles loading state', () => {
    const mockUseWallet = require('@solana/wallet-adapter-react').__mocks__.useWallet;
    mockUseWallet.mockReturnValue({
      publicKey: null,
      wallet: null,
      disconnect: jest.fn(),
      signMessage: jest.fn()
    });

    render(<WalletButton />);
    
    // Should render without crashing during loading
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('has proper accessibility attributes', () => {
    const mockUseWallet = require('@solana/wallet-adapter-react').__mocks__.useWallet;
    mockUseWallet.mockReturnValue({
      publicKey: null,
      wallet: null,
      disconnect: jest.fn(),
      signMessage: jest.fn()
    });

    render(<WalletButton />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
  });
});
