'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ClockIcon,
  CurrencyDollarIcon,
  FireIcon,
  UserIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowTopRightOnSquareIcon,
  HeartIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { formatDistanceToNow, isPast } from 'date-fns';

interface Bid {
  id: string;
  bidder: {
    address: string;
    name?: string;
    verified?: boolean;
    avatar?: string;
  };
  amount: number;
  currency: 'SOL';
  timestamp: string;
  transaction_hash: string;
  status: 'active' | 'outbid' | 'winning';
}

interface AuctionData {
  id: string;
  nft: {
    id: string;
    name: string;
    image: string;
    collection?: {
      name: string;
      verified: boolean;
    };
  };
  seller: {
    address: string;
    name?: string;
    verified?: boolean;
    avatar?: string;
  };
  starting_price: number;
  current_bid?: number;
  reserve_price?: number;
  minimum_bid_increment: number;
  end_time: string;
  bid_count: number;
  bids: Bid[];
  status: 'active' | 'ended' | 'cancelled';
  winner?: {
    address: string;
    name?: string;
    amount: number;
  };
  views: number;
  watchers: number;
  is_watching: boolean;
}

interface AuctionInterfaceProps {
  auction: AuctionData;
  currentUserAddress?: string;
  onPlaceBid: (amount: number) => Promise<void>;
  onWatchAuction: (auctionId: string) => void;
  onUnwatchAuction: (auctionId: string) => void;
  className?: string;
  isLoading?: boolean;
}

export default function AuctionInterface({
  auction,
  currentUserAddress,
  onPlaceBid,
  onWatchAuction,
  onUnwatchAuction,
  className = '',
  isLoading = false
}: AuctionInterfaceProps) {
  const [bidAmount, setBidAmount] = useState('');
  const [showBidHistory, setShowBidHistory] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');
  const [isEnded, setIsEnded] = useState(false);
  const [isWatching, setIsWatching] = useState(auction.is_watching);
  const [bidError, setBidError] = useState('');
  const [isSubmittingBid, setIsSubmittingBid] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Calculate minimum next bid
  const getMinimumBid = () => {
    const currentBid = auction.current_bid || auction.starting_price;
    return currentBid + auction.minimum_bid_increment;
  };

  // Update countdown timer
  useEffect(() => {
    const updateTimer = () => {
      const endTime = new Date(auction.end_time);
      const now = new Date();
      
      if (isPast(endTime)) {
        setIsEnded(true);
        setTimeLeft('Auction ended');
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
        return;
      }

      const distance = endTime.getTime() - now.getTime();
      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      } else if (minutes > 0) {
        setTimeLeft(`${minutes}m ${seconds}s`);
      } else {
        setTimeLeft(`${seconds}s`);
      }
    };

    updateTimer();
    intervalRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [auction.end_time]);

  // WebSocket connection for real-time updates
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Mock WebSocket connection (replace with real implementation)
    const connectWebSocket = () => {
      // wsRef.current = new WebSocket(`wss://api.nftverse.com/auctions/${auction.id}`);
      
      // wsRef.current.onmessage = (event) => {
      //   const data = JSON.parse(event.data);
      //   if (data.type === 'new_bid') {
      //     // Update auction data with new bid
      //     // This would typically update the parent component's state
      //   }
      // };
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [auction.id]);

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBidError('');

    const amount = parseFloat(bidAmount);
    const minimumBid = getMinimumBid();

    if (isNaN(amount) || amount <= 0) {
      setBidError('Please enter a valid bid amount');
      return;
    }

    if (amount < minimumBid) {
      setBidError(`Minimum bid is ${minimumBid.toFixed(4)} SOL`);
      return;
    }

    if (isEnded) {
      setBidError('This auction has ended');
      return;
    }

    setIsSubmittingBid(true);

    try {
      await onPlaceBid(amount);
      setBidAmount('');
      setNotification({ type: 'success', message: 'Bid placed successfully!' });
      setTimeout(() => setNotification(null), 5000);
    } catch (error) {
      setBidError('Failed to place bid. Please try again.');
      setNotification({ type: 'error', message: 'Failed to place bid' });
      setTimeout(() => setNotification(null), 5000);
    } finally {
      setIsSubmittingBid(false);
    }
  };

  const handleWatchToggle = () => {
    if (isWatching) {
      onUnwatchAuction(auction.id);
      setIsWatching(false);
    } else {
      onWatchAuction(auction.id);
      setIsWatching(true);
    }
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getStatusColor = () => {
    if (isEnded) return 'text-red-500';
    if (auction.current_bid) return 'text-green-500';
    return 'text-orange-500';
  };

  const getStatusText = () => {
    if (isEnded) return 'Ended';
    if (auction.current_bid) return 'Active';
    return 'No bids yet';
  };

  const isCurrentUserHighestBidder = () => {
    if (!currentUserAddress || !auction.bids.length) return false;
    const highestBid = auction.bids[0];
    return highestBid.bidder.address === currentUserAddress;
  };

  const getCurrentUserBid = () => {
    if (!currentUserAddress) return null;
    return auction.bids.find(bid => bid.bidder.address === currentUserAddress);
  };

  const sortedBids = [...auction.bids].sort((a, b) => b.amount - a.amount);

  return (
    <div className={`max-w-4xl mx-auto ${className}`}>
      {/* Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`
              fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg border
              ${notification.type === 'success' 
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200'
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
              }
            `}
          >
            <div className="flex items-center gap-2">
              {notification.type === 'success' ? (
                <CheckCircleIcon className="w-5 h-5" />
              ) : (
                <ExclamationTriangleIcon className="w-5 h-5" />
              )}
              <span className="font-medium">{notification.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - NFT Display */}
        <div className="lg:col-span-2 space-y-6">
          {/* NFT Image */}
          <div className="relative aspect-square bg-gray-100 dark:bg-gray-800 rounded-2xl overflow-hidden">
            <Image
              src={auction.nft.image}
              alt={auction.nft.name}
              fill
              className="object-cover"
              priority
            />
            
            {/* Status Overlay */}
            <div className="absolute top-4 left-4">
              <div className={`
                px-3 py-2 rounded-full text-sm font-medium backdrop-blur-sm
                ${isEnded 
                  ? 'bg-red-500/90 text-white' 
                  : 'bg-orange-500/90 text-white'
                }
              `}>
                <div className="flex items-center gap-2">
                  <ClockIcon className="w-4 h-4" />
                  <span>{isEnded ? 'Ended' : timeLeft}</span>
                </div>
              </div>
            </div>

            {/* Watch Button */}
            <div className="absolute top-4 right-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleWatchToggle}
                className={`
                  p-3 rounded-full backdrop-blur-sm transition-all duration-200
                  ${isWatching 
                    ? 'bg-red-500/90 text-white' 
                    : 'bg-white/90 text-gray-700 hover:bg-white'
                  }
                `}
              >
                {isWatching ? (
                  <HeartSolidIcon className="w-5 h-5" />
                ) : (
                  <HeartIcon className="w-5 h-5" />
                )}
              </motion.button>
            </div>
          </div>

          {/* NFT Details */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                {auction.nft.collection && (
                  <Link
                    href={`/collections/${auction.nft.collection.name}`}
                    className="text-primary hover:text-primary-600 text-sm font-medium mb-1 block"
                  >
                    {auction.nft.collection.name}
                  </Link>
                )}
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {auction.nft.name}
                </h1>
              </div>
              
              <div className="text-right">
                <div className="flex items-center gap-4 text-sm text-opensea-gray mb-2">
                  <div className="flex items-center gap-1">
                    <EyeIcon className="w-4 h-4" />
                    <span>{auction.views}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <HeartIcon className="w-4 h-4" />
                    <span>{auction.watchers}</span>
                  </div>
                </div>
                <div className={`text-sm font-medium ${getStatusColor()}`}>
                  {getStatusText()}
                </div>
              </div>
            </div>

            <div className="text-opensea-gray">
              <span>Owned by </span>
              <Link
                href={`/profile/${auction.seller.address}`}
                className="text-primary hover:text-primary-600 font-medium"
              >
                {auction.seller.name || formatAddress(auction.seller.address)}
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column - Bidding Interface */}
        <div className="space-y-6">
          {/* Current Price */}
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
            <div className="text-center mb-6">
              <div className="text-sm text-opensea-gray mb-2">
                {auction.current_bid ? 'Current bid' : 'Starting price'}
              </div>
              <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                {formatPrice(auction.current_bid || auction.starting_price)} SOL
              </div>
              <div className="text-sm text-opensea-gray">
                ${formatPrice((auction.current_bid || auction.starting_price) * 150)} USD
              </div>
            </div>

            {/* Reserve Price */}
            {auction.reserve_price && (
              <div className="text-center mb-6 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <div className="text-sm text-blue-600 dark:text-blue-400">
                  Reserve price: {formatPrice(auction.reserve_price)} SOL
                </div>
                {auction.current_bid && auction.current_bid >= auction.reserve_price && (
                  <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                    ✓ Reserve met
                  </div>
                )}
              </div>
            )}

            {/* User Status */}
            {currentUserAddress && (
              <div className="mb-6">
                {isCurrentUserHighestBidder() ? (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                      <CheckCircleIcon className="w-5 h-5" />
                      <span className="font-medium">You're the highest bidder!</span>
                    </div>
                  </div>
                ) : getCurrentUserBid() ? (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
                      <ExclamationTriangleIcon className="w-5 h-5" />
                      <span className="font-medium">You've been outbid</span>
                    </div>
                    <div className="text-sm mt-1">
                      Your bid: {formatPrice(getCurrentUserBid()!.amount)} SOL
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Bid Form */}
            {!isEnded && currentUserAddress && (
              <form onSubmit={handleBidSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Your bid
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <CurrencyDollarIcon className="h-5 w-5 text-opensea-gray" />
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      min={getMinimumBid()}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      placeholder={getMinimumBid().toFixed(4)}
                      className={`
                        block w-full pl-10 pr-16 py-3 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary
                        ${bidError 
                          ? 'border-red-300 dark:border-red-600' 
                          : 'border-gray-300 dark:border-gray-600'
                        }
                        bg-white dark:bg-opensea-dark-light text-gray-900 dark:text-white
                      `}
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <span className="text-opensea-gray text-sm">SOL</span>
                    </div>
                  </div>
                  {bidError && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{bidError}</p>
                  )}
                  <p className="mt-1 text-sm text-opensea-gray">
                    Minimum: {formatPrice(getMinimumBid())} SOL
                  </p>
                </div>

                <motion.button
                  type="submit"
                  disabled={isSubmittingBid || !bidAmount}
                  whileHover={{ scale: isSubmittingBid ? 1 : 1.02 }}
                  whileTap={{ scale: isSubmittingBid ? 1 : 0.98 }}
                  className="w-full py-3 bg-primary hover:bg-primary-600 text-white rounded-xl font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmittingBid ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Placing Bid...</span>
                    </>
                  ) : (
                    <>
                      <FireIcon className="w-5 h-5" />
                      <span>Place Bid</span>
                    </>
                  )}
                </motion.button>
              </form>
            )}

            {/* Auction Info */}
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-opensea-gray">Bids</div>
                  <div className="font-semibold text-gray-900 dark:text-white">
                    {auction.bid_count}
                  </div>
                </div>
                <div>
                  <div className="text-opensea-gray">Time left</div>
                  <div className={`font-semibold ${getStatusColor()}`}>
                    {timeLeft}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bid History */}
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
            <button
              onClick={() => setShowBidHistory(!showBidHistory)}
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200"
            >
              <div className="flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-opensea-gray" />
                <span className="font-semibold text-gray-900 dark:text-white">
                  Bid History
                </span>
                <span className="text-sm text-opensea-gray">
                  ({auction.bid_count})
                </span>
              </div>
              {showBidHistory ? (
                <ChevronUpIcon className="w-5 h-5 text-opensea-gray" />
              ) : (
                <ChevronDownIcon className="w-5 h-5 text-opensea-gray" />
              )}
            </button>

            <AnimatePresence>
              {showBidHistory && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-t border-gray-200 dark:border-gray-700 overflow-hidden"
                >
                  <div className="max-h-64 overflow-y-auto">
                    {sortedBids.length > 0 ? (
                      <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {sortedBids.map((bid, index) => (
                          <div key={bid.id} className="px-6 py-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {bid.bidder.avatar && (
                                  <Image
                                    src={bid.bidder.avatar}
                                    alt="Bidder"
                                    width={32}
                                    height={32}
                                    className="rounded-full"
                                  />
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <Link
                                      href={`/profile/${bid.bidder.address}`}
                                      className="font-medium text-primary hover:text-primary-600"
                                    >
                                      {bid.bidder.name || formatAddress(bid.bidder.address)}
                                    </Link>
                                    {index === 0 && (
                                      <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-1 rounded-full">
                                        Highest
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm text-opensea-gray">
                                    {formatDistanceToNow(new Date(bid.timestamp), { addSuffix: true })}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold text-gray-900 dark:text-white">
                                  {formatPrice(bid.amount)} SOL
                                </div>
                                <a
                                  href={`https://explorer.solana.com/tx/${bid.transaction_hash}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary hover:text-primary-600"
                                >
                                  <ArrowTopRightOnSquareIcon className="w-3 h-3 inline" />
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="px-6 py-8 text-center text-opensea-gray">
                        No bids yet
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
