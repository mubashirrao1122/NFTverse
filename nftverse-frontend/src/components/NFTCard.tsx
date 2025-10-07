'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  HeartIcon, 
  EyeIcon,
  CheckBadgeIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ShareIcon,
  Bars3Icon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { formatDistanceToNow } from 'date-fns';

export interface NFTData {
  id: string;
  mint: string;
  name: string;
  description: string;
  image: string;
  collection?: {
    id: string;
    name: string;
    verified: boolean;
    floor_price?: number;
  };
  creator: {
    address: string;
    name?: string;
    verified: boolean;
  };
  owner: {
    address: string;
    name?: string;
  };
  price?: {
    amount: number;
    currency: 'SOL';
  };
  lastSale?: {
    amount: number;
    currency: 'SOL';
    date: string;
  };
  rarity?: {
    rank: number;
    score: number;
  };
  status: 'listed' | 'auction' | 'not-for-sale';
  auction_end_time?: string;
  likes: number;
  views: number;
  isLiked: boolean;
  attributes: Array<{
    trait_type: string;
    value: string | number;
    rarity?: number;
  }>;
  metadata: {
    animation_url?: string;
    external_url?: string;
    attributes: Array<{
      trait_type: string;
      value: string | number;
    }>;
  };
}

interface NFTCardProps {
  nft: NFTData;
  onLike?: (nftId: string) => void;
  onUnlike?: (nftId: string) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showCollection?: boolean;
  showRarity?: boolean;
  showLastSale?: boolean;
  showQuickActions?: boolean;
}

export default function NFTCard({ 
  nft, 
  onLike, 
  onUnlike, 
  className = '',
  size = 'md',
  showCollection = true,
  showRarity = true,
  showLastSale = true,
  showQuickActions = true
}: NFTCardProps) {
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [liked, setLiked] = useState(nft.isLiked);
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (liked) {
      onUnlike?.(nft.id);
    } else {
      onLike?.(nft.id);
    }
    setLiked(!liked);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (navigator.share) {
      navigator.share({
        title: nft.name,
        text: `Check out this NFT: ${nft.name}`,
        url: `${window.location.origin}/nfts/${nft.id}`,
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/nfts/${nft.id}`);
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'w-64';
      case 'md':
        return 'w-80';
      case 'lg':
        return 'w-96';
      default:
        return 'w-80';
    }
  };

  const getImageHeight = () => {
    switch (size) {
      case 'sm':
        return 'h-64';
      case 'md':
        return 'h-80';
      case 'lg':
        return 'h-96';
      default:
        return 'h-80';
    }
  };

  const timeUntilAuctionEnd = nft.auction_end_time 
    ? formatDistanceToNow(new Date(nft.auction_end_time), { addSuffix: true })
    : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4 }}
      className={`
        ${getSizeClasses()}
        bg-white dark:bg-opensea-dark-light rounded-xl overflow-hidden 
        shadow-card hover:shadow-card-hover transition-all duration-300
        border border-gray-200 dark:border-gray-700 hover:border-primary dark:hover:border-primary
        card-hover group relative
        ${className}
      `}
    >
      <Link href={`/nfts/${nft.id}`}>
        <div className="relative">
          {/* Image Container */}
          <div className={`relative ${getImageHeight()} overflow-hidden bg-gray-100 dark:bg-gray-800`}>
            {!imageError ? (
              <Image
                src={nft.image}
                alt={`${nft.name} - NFT artwork${nft.collection ? ` from ${nft.collection.name} collection` : ''}`}
                fill
                className={`
                  object-cover transition-all duration-300 group-hover:scale-105
                  ${imageLoading ? 'opacity-0' : 'opacity-100'}
                `}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageError(true);
                  setImageLoading(false);
                }}
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                priority={false}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200 dark:bg-gray-700">
                <div className="text-gray-400 dark:text-gray-500 text-center">
                  <div className="w-16 h-16 mx-auto mb-2 bg-gray-300 dark:bg-gray-600 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">🖼️</span>
                  </div>
                  <p className="text-sm">Image unavailable</p>
                </div>
              </div>
            )}

            {/* Loading Shimmer */}
            {imageLoading && (
              <div className="absolute inset-0 shimmer" />
            )}

            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300" />

            {/* Top Left Status Badges */}
            <div className="absolute top-3 left-3 flex flex-col space-y-2">
              {nft.status === 'listed' && (
                <div className="flex items-center space-x-1 px-2 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                  <span>For Sale</span>
                </div>
              )}
              {nft.status === 'auction' && (
                <div className="flex items-center space-x-1 px-2 py-1 bg-orange-500 text-white text-xs font-medium rounded-full">
                  <ClockIcon className="w-3 h-3" />
                  <span>Auction</span>
                </div>
              )}
              {nft.creator.verified && (
                <div className="flex items-center space-x-1 px-2 py-1 bg-blue-500 text-white text-xs font-medium rounded-full">
                  <CheckBadgeIcon className="w-3 h-3" />
                  <span>Verified</span>
                </div>
              )}
            </div>

            {/* Top Right Actions */}
            {showQuickActions && (
              <div className="absolute top-3 right-3 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                {/* Like Button */}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleLike}
                  className={`
                    p-2 rounded-full backdrop-blur-sm transition-all duration-200
                    ${liked 
                      ? 'bg-red-500 text-white' 
                      : 'bg-white/80 dark:bg-black/80 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black'
                    }
                  `}
                >
                  {liked ? (
                    <HeartSolidIcon className="w-4 h-4" />
                  ) : (
                    <HeartIcon className="w-4 h-4" />
                  )}
                </motion.button>

                {/* Share Button */}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleShare}
                  className="p-2 rounded-full bg-white/80 dark:bg-black/80 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black backdrop-blur-sm transition-all duration-200"
                >
                  <ShareIcon className="w-4 h-4" />
                </motion.button>

                {/* Quick Menu */}
                <div className="relative">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowQuickMenu(!showQuickMenu);
                    }}
                    className="p-2 rounded-full bg-white/80 dark:bg-black/80 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black backdrop-blur-sm transition-all duration-200"
                  >
                    <Bars3Icon className="w-4 h-4" />
                  </motion.button>

                  {/* Quick Menu Dropdown */}
                  {showQuickMenu && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-opensea-dark-light rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-10"
                    >
                      <button className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
                        View Details
                      </button>
                      <button className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
                        View Collection
                      </button>
                      <button className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
                        View Owner
                      </button>
                    </motion.div>
                  )}
                </div>
              </div>
            )}

            {/* Rarity Badge */}
            {showRarity && nft.rarity && (
              <div className="absolute top-3 right-3 px-2 py-1 bg-purple-500 text-white text-xs font-medium rounded-full">
                #{nft.rarity.rank}
              </div>
            )}

            {/* Auction Timer */}
            {nft.status === 'auction' && timeUntilAuctionEnd && (
              <div className="absolute bottom-3 left-3 right-3">
                <div className="bg-black/80 text-white text-sm font-medium px-3 py-2 rounded-lg backdrop-blur-sm">
                  <div className="flex items-center space-x-2">
                    <ClockIcon className="w-4 h-4" />
                    <span>{timeUntilAuctionEnd}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-4">
            {/* Collection */}
            {showCollection && nft.collection && (
              <div className="flex items-center space-x-2 mb-2">
                <Link 
                  href={`/collections/${nft.collection.id}`}
                  className="text-sm text-opensea-gray hover:text-primary transition-colors duration-200"
                  onClick={(e) => e.stopPropagation()}
                >
                  {nft.collection.name}
                </Link>
                {nft.collection.verified && (
                  <CheckBadgeIcon className="w-4 h-4 text-blue-500" />
                )}
              </div>
            )}

            {/* Name */}
            <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-2 line-clamp-1 group-hover:text-primary transition-colors duration-200">
              {nft.name}
            </h3>

            {/* Creator */}
            <div className="flex items-center space-x-2 mb-3">
              <span className="text-sm text-opensea-gray">by</span>
              <Link
                href={`/profile/${nft.creator.address}`}
                className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-primary transition-colors duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                {nft.creator.name || formatAddress(nft.creator.address)}
              </Link>
              {nft.creator.verified && (
                <CheckBadgeIcon className="w-4 h-4 text-blue-500" />
              )}
            </div>

            {/* Price Section */}
            <div className="space-y-2">
              {/* Current Price */}
              {nft.price && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-opensea-gray">
                    {nft.status === 'auction' ? 'Current bid' : 'Price'}
                  </span>
                  <div className="flex items-center space-x-1">
                    <CurrencyDollarIcon className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {formatPrice(nft.price.amount)} {nft.price.currency}
                    </span>
                  </div>
                </div>
              )}

              {/* Last Sale */}
              {showLastSale && nft.lastSale && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-opensea-gray">Last sale</span>
                  <span className="text-sm text-opensea-gray">
                    {formatPrice(nft.lastSale.amount)} {nft.lastSale.currency}
                  </span>
                </div>
              )}

              {/* Floor Price Comparison */}
              {nft.collection?.floor_price && nft.price && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-opensea-gray">Floor</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-opensea-gray">
                      {formatPrice(nft.collection.floor_price)} SOL
                    </span>
                    {nft.price && (
                      <span className={`
                        text-xs px-2 py-1 rounded-full font-medium
                        ${nft.price.amount < nft.collection.floor_price 
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' 
                          : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                        }
                      `}>
                        {nft.price.amount < nft.collection.floor_price ? '↓' : '↑'}
                        {Math.abs(((nft.price.amount - nft.collection.floor_price) / nft.collection.floor_price) * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Rarity Score */}
            {showRarity && nft.rarity && (
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-opensea-gray">Rarity</span>
                  <div className="text-right">
                    <div className="text-sm font-medium text-purple-600 dark:text-purple-400">
                      Rank #{nft.rarity.rank}
                    </div>
                    <div className="text-xs text-opensea-gray">
                      Score: {nft.rarity.score.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-4 text-sm text-opensea-gray">
                <div className="flex items-center space-x-1">
                  <EyeIcon className="w-4 h-4" />
                  <span>{nft.views.toLocaleString()}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <HeartIcon className="w-4 h-4" />
                  <span>{nft.likes.toLocaleString()}</span>
                </div>
              </div>
              
              {/* Owner */}
              <Link
                href={`/profile/${nft.owner.address}`}
                className="text-sm text-opensea-gray hover:text-primary transition-colors duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                {nft.owner.name || formatAddress(nft.owner.address)}
              </Link>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
