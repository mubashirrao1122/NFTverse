'use client';

import React, { useState, useEffect } from 'react';
import Countdown from 'react-countdown';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { Transaction, SystemProgram } from '@solana/web3.js';
import { NFTData } from './NFTCard';
import toast from 'react-hot-toast';
import axios from 'axios';

interface Bid {
  id: string;
  bidder: string;
  bidderName?: string;
  amount: number;
  timestamp: string;
  signature?: string;
}

interface AuctionData {
  id: string;
  nft: NFTData;
  seller: string;
  sellerName?: string;
  startingPrice: number;
  reservePrice?: number;
  buyNowPrice?: number;
  currentBid?: number;
  topBidder?: string;
  bidCount: number;
  startTime: string;
  endTime: string;
  status: 'active' | 'ended' | 'cancelled';
  bids: Bid[];
}

interface AuctionProps {
  auction: AuctionData;
  onBidPlaced?: (auction: AuctionData) => void;
  onAuctionEnded?: (auction: AuctionData) => void;
  className?: string;
}

interface CountdownRendererProps {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  completed: boolean;
}

export default function Auction({ auction, onBidPlaced, onAuctionEnded, className = '' }: AuctionProps) {
  const { publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();
  const [bidAmount, setBidAmount] = useState<string>('');
  const [isSubmittingBid, setIsSubmittingBid] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [realtimeBids, setRealtimeBids] = useState<Bid[]>(auction.bids);
  const [currentHighestBid, setCurrentHighestBid] = useState(auction.currentBid || auction.startingPrice);

  const isOwner = publicKey?.toString() === auction.seller;
  const isTopBidder = publicKey?.toString() === auction.topBidder;
  const minimumBid = currentHighestBid * 1.05; // 5% increment
  const endTime = new Date(auction.endTime);
  const hasEnded = new Date() > endTime || auction.status === 'ended';

  // WebSocket connection for real-time bids
  useEffect(() => {
    // Mock WebSocket connection - replace with actual WebSocket
    const connectWebSocket = () => {
      // In a real implementation, you would connect to:
      // const ws = new WebSocket(`wss://your-api.com/auctions/${auction.id}/bids`);
      
      // Mock WebSocket events
      const mockWebSocket = {
        onopen: () => {
          setWsConnected(true);
          console.log('Connected to auction WebSocket');
        },
        onmessage: (event: any) => {
          try {
            const bid: Bid = JSON.parse(event.data);
            setRealtimeBids(prev => [bid, ...prev]);
            setCurrentHighestBid(bid.amount);
            toast.success(`New bid: ${bid.amount} SOL`);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        },
        onclose: () => {
          setWsConnected(false);
          console.log('Disconnected from auction WebSocket');
        },
        onerror: (error: any) => {
          console.error('WebSocket error:', error);
          setWsConnected(false);
        },
      };

      // Simulate connection
      setTimeout(() => mockWebSocket.onopen(), 1000);

      // Simulate periodic bid updates for demo
      const interval = setInterval(() => {
        if (Math.random() > 0.8 && !hasEnded) { // 20% chance every 30 seconds
          const mockBid: Bid = {
            id: `bid-${Date.now()}`,
            bidder: `bidder-${Math.random().toString(36).substr(2, 9)}`,
            bidderName: `Bidder ${Math.floor(Math.random() * 1000)}`,
            amount: currentHighestBid * (1 + Math.random() * 0.2), // Up to 20% increase
            timestamp: new Date().toISOString(),
          };
          mockWebSocket.onmessage({ data: JSON.stringify(mockBid) });
        }
      }, 30000);

      return () => {
        clearInterval(interval);
        mockWebSocket.onclose();
      };
    };

    const cleanup = connectWebSocket();
    return cleanup;
  }, [auction.id, currentHighestBid, hasEnded]);

  const handlePlaceBid = async () => {
    if (!publicKey || !signTransaction) {
      toast.error('Please connect your wallet');
      return;
    }

    const bid = parseFloat(bidAmount);
    if (isNaN(bid) || bid < minimumBid) {
      toast.error(`Minimum bid is ${minimumBid.toFixed(4)} SOL`);
      return;
    }

    if (hasEnded) {
      toast.error('Auction has ended');
      return;
    }

    setIsSubmittingBid(true);
    try {
      // Create bid transaction
      const { blockhash } = await connection.getRecentBlockhash();
      const transaction = new Transaction({
        recentBlockhash: blockhash,
        feePayer: publicKey,
      });

      // Add bid instruction (this would be marketplace-specific)
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey, // In reality, this would be the escrow account
          lamports: Math.floor(bid * 1000000000), // Convert SOL to lamports
        })
      );

      // Sign transaction
      const signedTransaction = await signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      await connection.confirmTransaction(signature);

      // Submit bid to backend
      const bidData = {
        auctionId: auction.id,
        bidder: publicKey.toString(),
        amount: bid,
        signature,
      };

      // Mock API call - replace with actual endpoint
      // await axios.post(`/api/auctions/${auction.id}/bids`, bidData);
      
      // Create mock bid for immediate feedback
      const newBid: Bid = {
        id: `bid-${Date.now()}`,
        bidder: publicKey.toString(),
        bidderName: 'You',
        amount: bid,
        timestamp: new Date().toISOString(),
        signature,
      };

      setRealtimeBids(prev => [newBid, ...prev]);
      setCurrentHighestBid(bid);
      setBidAmount('');
      
      toast.success('Bid placed successfully!');
      onBidPlaced?.(auction);

    } catch (error) {
      console.error('Error placing bid:', error);
      toast.error('Failed to place bid');
    } finally {
      setIsSubmittingBid(false);
    }
  };

  const handleBuyNow = async () => {
    if (!auction.buyNowPrice || !publicKey || !signTransaction) return;

    setIsSubmittingBid(true);
    try {
      // Similar to bid transaction but for immediate purchase
      const { blockhash } = await connection.getRecentBlockhash();
      const transaction = new Transaction({
        recentBlockhash: blockhash,
        feePayer: publicKey,
      });

      transaction.add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports: Math.floor(auction.buyNowPrice * 1000000000),
        })
      );

      const signedTransaction = await signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      await connection.confirmTransaction(signature);

      toast.success('NFT purchased successfully!');
      onAuctionEnded?.(auction);

    } catch (error) {
      console.error('Error buying NFT:', error);
      toast.error('Failed to purchase NFT');
    } finally {
      setIsSubmittingBid(false);
    }
  };

  const countdownRenderer = ({ days, hours, minutes, seconds, completed }: CountdownRendererProps) => {
    if (completed) {
      return (
        <div className="text-center">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            AUCTION ENDED
          </div>
        </div>
      );
    }

    return (
      <div className="flex justify-center items-center gap-4">
        {days > 0 && (
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {String(days).padStart(2, '0')}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">DAYS</div>
          </div>
        )}
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {String(hours).padStart(2, '0')}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">HRS</div>
        </div>
        <div className="text-2xl font-bold text-gray-500 dark:text-gray-400">:</div>
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {String(minutes).padStart(2, '0')}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">MIN</div>
        </div>
        <div className="text-2xl font-bold text-gray-500 dark:text-gray-400">:</div>
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {String(seconds).padStart(2, '0')}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">SEC</div>
        </div>
      </div>
    );
  };

  const formatSOL = (amount: number) => {
    return amount.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    });
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Live Auction
          </h2>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {wsConnected ? 'Live' : 'Disconnected'}
            </span>
          </div>
        </div>

        {/* Countdown */}
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-4">
          <div className="text-center mb-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {hasEnded ? 'Auction Ended' : 'Time Remaining'}
            </span>
          </div>
          <Countdown
            date={endTime}
            renderer={countdownRenderer}
            onComplete={() => onAuctionEnded?.(auction)}
          />
        </div>

        {/* Current Bid */}
        <div className="text-center">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            Current {realtimeBids.length > 0 ? 'Highest Bid' : 'Starting Price'}
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {formatSOL(currentHighestBid)} SOL
          </div>
          {auction.reservePrice && currentHighestBid < auction.reservePrice && (
            <div className="text-sm text-orange-600 dark:text-orange-400 mt-1">
              Reserve not met ({formatSOL(auction.reservePrice)} SOL)
            </div>
          )}
        </div>
      </div>

      {/* Bidding Section */}
      {!hasEnded && !isOwner && (
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="space-y-4">
            {/* Bid Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Place Bid (Minimum: {formatSOL(minimumBid)} SOL)
              </label>
              <div className="flex gap-3">
                <input
                  type="number"
                  step="0.001"
                  placeholder={minimumBid.toFixed(4)}
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  className="
                    flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                    bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                    focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  "
                />
                <button
                  onClick={handlePlaceBid}
                  disabled={isSubmittingBid || !publicKey}
                  className="
                    px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400
                    text-white font-medium rounded-lg transition-colors
                    flex items-center gap-2
                  "
                >
                  {isSubmittingBid ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      Bidding...
                    </>
                  ) : (
                    'Place Bid'
                  )}
                </button>
              </div>
            </div>

            {/* Buy Now */}
            {auction.buyNowPrice && (
              <button
                onClick={handleBuyNow}
                disabled={isSubmittingBid || !publicKey}
                className="
                  w-full px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-400
                  text-white font-medium rounded-lg transition-colors
                "
              >
                Buy Now for {formatSOL(auction.buyNowPrice)} SOL
              </button>
            )}
          </div>
        </div>
      )}

      {/* Status for Owner */}
      {isOwner && (
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="text-blue-800 dark:text-blue-200 font-medium">
              This is your auction
            </div>
            <div className="text-blue-600 dark:text-blue-300 text-sm mt-1">
              You cannot bid on your own NFT
            </div>
          </div>
        </div>
      )}

      {/* Top Bidder Status */}
      {isTopBidder && !hasEnded && (
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="text-green-800 dark:text-green-200 font-medium">
              🎉 You're the highest bidder!
            </div>
            <div className="text-green-600 dark:text-green-300 text-sm mt-1">
              You'll win this auction if no one outbids you
            </div>
          </div>
        </div>
      )}

      {/* Bid History */}
      <div className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Bid History ({realtimeBids.length})
        </h3>
        
        {realtimeBids.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No bids yet. Be the first to bid!
          </div>
        ) : (
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {realtimeBids.map((bid, index) => (
              <div
                key={bid.id}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  index === 0 
                    ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800' 
                    : 'bg-gray-50 dark:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {bid.bidderName?.charAt(0) || '?'}
                    </span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {bid.bidderName || formatAddress(bid.bidder)}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {new Date(bid.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-gray-900 dark:text-white">
                    {formatSOL(bid.amount)} SOL
                  </div>
                  {index === 0 && (
                    <div className="text-xs text-primary-600 dark:text-primary-400">
                      Highest Bid
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
