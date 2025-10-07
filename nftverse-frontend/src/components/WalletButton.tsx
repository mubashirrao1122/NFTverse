'use client';

import React, { useEffect, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useConnection } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { WalletIcon, ArrowRightOnRectangleIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import axios from 'axios';
import toast from 'react-hot-toast';

interface WalletButtonProps {
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

interface BalanceInfo {
  sol: number;
  usd: number;
}

interface AuthResponse {
  success: boolean;
  token?: string;
  message?: string;
}

interface CoinGeckoResponse {
  solana: {
    usd: number;
  };
}

export default function WalletButton({ 
  className = '', 
  variant = 'primary',
  size = 'md' 
}: WalletButtonProps) {
  const { publicKey, wallet, disconnect, signMessage, connected, connecting } = useWallet();
  const { setVisible } = useWalletModal();
  const { connection } = useConnection();
  const [balance, setBalance] = useState<BalanceInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [solPrice, setSolPrice] = useState<number>(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Fetch SOL price from CoinGecko (fallback if Chainlink isn't available)
  const fetchSolPrice = async () => {
    try {
      const response = await axios.get<CoinGeckoResponse>(
        'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd'
      );
      setSolPrice(response.data.solana.usd);
    } catch (error) {
      console.error('Error fetching SOL price:', error);
      // Fallback price if API fails
      setSolPrice(100);
    }
  };

  // Fetch wallet balance
  const fetchBalance = async () => {
    if (!publicKey || !connection) return;

    try {
      const balance = await connection.getBalance(publicKey);
      const solBalance = balance / LAMPORTS_PER_SOL;
      const usdBalance = solBalance * solPrice;

      setBalance({
        sol: solBalance,
        usd: usdBalance,
      });
    } catch (error) {
      console.error('Error fetching balance:', error);
      toast.error('Failed to fetch wallet balance');
    }
  };

  // SIWS (Sign In With Solana) authentication
  const signInWithSolana = async () => {
    if (!publicKey || !signMessage) {
      toast.error('Wallet not connected');
      return;
    }

    setIsLoading(true);
    try {
      const message = new TextEncoder().encode(
        `Sign in to NFTverse\n\nWallet: ${publicKey.toString()}\nTimestamp: ${Date.now()}`
      );

      const signature = await signMessage(message);
      
      // Send signature to backend for verification
      const response = await axios.post<AuthResponse>('/api/auth/solana', {
        publicKey: publicKey.toString(),
        signature: Array.from(signature),
        message: Array.from(message),
      });

      if (response.data.success && response.data.token) {
        localStorage.setItem('auth_token', response.data.token);
        setIsAuthenticated(true);
        toast.success('Successfully signed in!');
      } else {
        throw new Error(response.data.message || 'Authentication failed');
      }
    } catch (error) {
      console.error('SIWS error:', error);
      toast.error('Failed to sign in with Solana');
    } finally {
      setIsLoading(false);
    }
  };

  // Check if user is already authenticated
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token && publicKey) {
      setIsAuthenticated(true);
    }
  }, [publicKey]);

  // Fetch SOL price on component mount
  useEffect(() => {
    fetchSolPrice();
    const interval = setInterval(fetchSolPrice, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  // Fetch balance when wallet connects and price is available
  useEffect(() => {
    if (publicKey && solPrice > 0) {
      fetchBalance();
      const interval = setInterval(fetchBalance, 30000); // Update every 30 seconds
      return () => clearInterval(interval);
    }
  }, [publicKey, solPrice, connection]);

  // Format address for display
  // Helper functions
  const formatAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  const formatBalance = (amount: number, decimals: number = 2) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return 'bg-primary hover:bg-blue-600 text-white';
      case 'secondary':
        return 'bg-gray-100 dark:bg-opensea-dark-light hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-900 dark:text-white';
      case 'outline':
        return 'border-2 border-primary text-primary hover:bg-primary hover:text-white';
      default:
        return 'bg-primary hover:bg-blue-600 text-white';
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return 'px-3 py-2 text-sm';
      case 'md':
        return 'px-4 py-2 text-base';
      case 'lg':
        return 'px-6 py-3 text-lg';
      default:
        return 'px-4 py-2 text-base';
    }
  };

  const handleConnect = () => {
    setVisible(true);
  };

  const handleDisconnect = async () => {
    try {
      await disconnect();
      setBalance(null);
      setIsDropdownOpen(false);
      setIsAuthenticated(false);
      localStorage.removeItem('auth_token');
      toast.success('Wallet disconnected');
    } catch (error) {
      console.error('Failed to disconnect:', error);
      toast.error('Failed to disconnect wallet');
    }
  };

  // Not connected state
  if (!connected) {
    return (
      <motion.button
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleConnect}
        disabled={connecting}
        className={`
          ${getVariantStyles()}
          ${getSizeStyles()}
          font-medium rounded-full transition-all duration-300 
          focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
          shadow-opensea hover:shadow-opensea-hover
          disabled:opacity-50 disabled:cursor-not-allowed
          ${className}
        `}
      >
        <div className="flex items-center space-x-2">
          {connecting ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <WalletIcon className="w-5 h-5" />
          )}
          <span>
            {connecting ? 'Connecting...' : 'Connect Wallet'}
          </span>
        </div>
      </motion.button>
    );
  }

  // Connected state with dropdown
  return (
    <div className="relative">
      <motion.button
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.02 }}
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className={`
          flex items-center space-x-3 px-4 py-2 rounded-full
          bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-600
          hover:border-primary dark:hover:border-primary transition-all duration-300
          shadow-card hover:shadow-card-hover
          ${className}
        `}
      >
        {/* Wallet Icon */}
        <div className="flex items-center space-x-2">
          {wallet?.adapter.icon && (
            <Image
              src={wallet.adapter.icon}
              alt={wallet.adapter.name}
              width={24}
              height={24}
              className="rounded-full"
            />
          )}
          <div className="flex flex-col items-start">
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {formatAddress(publicKey?.toString() || '')}
            </span>
            {!isLoading && balance && (
              <span className="text-xs text-primary font-semibold">
                {formatBalance(balance.sol, 3)} SOL
                {solPrice > 0 && (
                  <span className="text-opensea-gray ml-1">
                    (${formatBalance(balance.usd)})
                  </span>
                )}
              </span>
            )}
            {isLoading && (
              <div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 animate-pulse rounded" />
            )}
          </div>
        </div>

        {/* Dropdown Arrow */}
        <motion.div
          animate={{ rotate: isDropdownOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDownIcon className="w-4 h-4 text-gray-500" />
        </motion.div>
      </motion.button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isDropdownOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setIsDropdownOpen(false)}
            />
            
            {/* Dropdown Content */}
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 mt-2 w-80 z-20"
            >
              <div className="bg-white dark:bg-opensea-dark-light rounded-xl shadow-xl border border-gray-200 dark:border-gray-600 overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-600">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {wallet?.adapter.icon && (
                        <Image
                          src={wallet.adapter.icon}
                          alt={wallet.adapter.name}
                          width={32}
                          height={32}
                          className="rounded-full"
                        />
                      )}
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {wallet?.adapter.name}
                        </h3>
                        <p className="text-sm text-opensea-gray">
                          {formatAddress(publicKey?.toString() || '')}
                        </p>
                      </div>
                    </div>
                    
                    {/* Authentication Status */}
                    {isAuthenticated ? (
                      <div className="flex items-center space-x-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-xs font-medium rounded-full">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Verified</span>
                      </div>
                    ) : (
                      <button
                        onClick={signInWithSolana}
                        disabled={isLoading}
                        className="px-3 py-1 bg-primary hover:bg-blue-600 disabled:bg-blue-400 text-white text-xs font-medium rounded-full transition-colors duration-200"
                      >
                        {isLoading ? 'Signing...' : 'Sign In'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Balance */}
                <div className="px-6 py-4 bg-gray-50 dark:bg-opensea-dark">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {isLoading || !balance ? (
                        <div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 animate-pulse rounded mx-auto" />
                      ) : (
                        `${formatBalance(balance.sol, 4)} SOL`
                      )}
                    </div>
                    {solPrice > 0 && !isLoading && balance && (
                      <div className="text-sm text-opensea-gray mt-1">
                        ≈ ${formatBalance(balance.usd)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-6 py-4 space-y-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(publicKey?.toString() || '');
                      toast.success('Address copied to clipboard');
                    }}
                    className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors duration-200"
                  >
                    Copy Address
                  </button>
                  
                  <button
                    onClick={handleDisconnect}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2 
                             bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30
                             text-red-600 dark:text-red-400 rounded-lg transition-colors duration-200"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    <span>Disconnect</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
