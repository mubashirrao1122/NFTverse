'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  CheckBadgeIcon,
  HeartIcon,
  EyeIcon,
  FireIcon,
  CurrencyDollarIcon,
  UsersIcon,
  ChartBarIcon,
  TrophyIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';

interface CollectionCardData {
  id: string;
  name: string;
  symbol: string;
  description: string;
  image: string;
  banner_image?: string;
  verified: boolean;
  featured: boolean;
  creator: {
    address: string;
    name?: string;
    verified: boolean;
  };
  stats: {
    floor_price: number;
    total_volume: number;
    volume_24h: number;
    volume_change_24h: number;
    total_supply: number;
    owners: number;
    listed_count: number;
  };
  is_following: boolean;
  followers_count: number;
  category: string;
  blockchain: 'solana' | 'ethereum' | 'polygon';
}

interface CollectionCardProps {
  collection: CollectionCardData;
  onFollow?: (collectionId: string) => void;
  onUnfollow?: (collectionId: string) => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showStats?: boolean;
  showDescription?: boolean;
}

export default function CollectionCard({
  collection,
  onFollow,
  onUnfollow,
  size = 'md',
  className = '',
  showStats = true,
  showDescription = true
}: CollectionCardProps) {
  const [isFollowing, setIsFollowing] = useState(collection.is_following);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const handleFollow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isFollowing) {
      onUnfollow?.(collection.id);
      setIsFollowing(false);
    } else {
      onFollow?.(collection.id);
      setIsFollowing(true);
    }
  };

  const formatNumber = (num: number, decimals = 2) => {
    if (num >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
    return num.toFixed(decimals);
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return 'w-72';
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
        return 'h-48';
      case 'md':
        return 'h-56';
      case 'lg':
        return 'h-64';
      default:
        return 'h-56';
    }
  };

  const getVolumeChangeColor = (change: number) => {
    if (change > 0) return 'text-green-500';
    if (change < 0) return 'text-red-500';
    return 'text-opensea-gray';
  };

  const getVolumeChangeIcon = (change: number) => {
    if (change > 0) return '↗';
    if (change < 0) return '↘';
    return '→';
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4 }}
      className={`
        ${getSizeStyles()}
        bg-white dark:bg-opensea-dark-light rounded-xl overflow-hidden 
        shadow-card hover:shadow-card-hover transition-all duration-300
        border border-gray-200 dark:border-gray-700 hover:border-primary dark:hover:border-primary
        card-hover group relative
        ${className}
      `}
    >
      <Link href={`/collections/${collection.id}`}>
        <div className="relative">
          {/* Banner/Cover Image */}
          <div className={`relative ${getImageHeight()} overflow-hidden bg-gradient-to-br from-primary/20 via-purple-500/20 to-pink-500/20`}>
            {collection.banner_image && !imageError ? (
              <Image
                src={collection.banner_image}
                alt={`${collection.name} banner`}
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
              <div className="w-full h-full bg-gradient-to-br from-primary/30 via-purple-500/30 to-pink-500/30" />
            )}

            {/* Loading Shimmer */}
            {imageLoading && (
              <div className="absolute inset-0 shimmer" />
            )}

            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

            {/* Top Badges */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              {collection.featured && (
                <div className="flex items-center space-x-1 px-2 py-1 bg-gradient-to-r from-yellow-400 to-orange-500 text-black text-xs font-bold rounded-full">
                  <TrophyIcon className="w-3 h-3" />
                  <span>Featured</span>
                </div>
              )}
              {collection.verified && (
                <div className="flex items-center space-x-1 px-2 py-1 bg-blue-500 text-white text-xs font-medium rounded-full">
                  <CheckBadgeIcon className="w-3 h-3" />
                  <span>Verified</span>
                </div>
              )}
            </div>

            {/* Follow Button */}
            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleFollow}
                className={`
                  p-2 rounded-full backdrop-blur-sm transition-all duration-200
                  ${isFollowing 
                    ? 'bg-red-500 text-white' 
                    : 'bg-white/80 dark:bg-black/80 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black'
                  }
                `}
              >
                {isFollowing ? (
                  <HeartSolidIcon className="w-4 h-4" />
                ) : (
                  <HeartIcon className="w-4 h-4" />
                )}
              </motion.button>
            </div>

            {/* Collection Profile Image */}
            <div className="absolute -bottom-8 left-4">
              <div className="w-16 h-16 bg-white dark:bg-opensea-dark-light rounded-xl p-1 shadow-lg">
                <Image
                  src={collection.image}
                  alt={collection.name}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="pt-12 px-4 pb-4">
            {/* Collection Info */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-gray-900 dark:text-white text-lg line-clamp-1 group-hover:text-primary transition-colors duration-200">
                  {collection.name}
                </h3>
                {collection.verified && (
                  <CheckBadgeIcon className="w-5 h-5 text-blue-500 flex-shrink-0" />
                )}
              </div>
              
              <div className="flex items-center gap-2 mb-2">
                <Link
                  href={`/profile/${collection.creator.address}`}
                  className="text-sm text-opensea-gray hover:text-primary transition-colors duration-200"
                  onClick={(e) => e.stopPropagation()}
                >
                  by {collection.creator.name || formatAddress(collection.creator.address)}
                </Link>
                {collection.creator.verified && (
                  <CheckBadgeIcon className="w-3 h-3 text-blue-500" />
                )}
              </div>

              {showDescription && (
                <p className="text-sm text-opensea-gray line-clamp-2 leading-relaxed">
                  {collection.description}
                </p>
              )}
            </div>

            {/* Stats */}
            {showStats && (
              <div className="space-y-3">
                {/* Floor Price & Volume */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <CurrencyDollarIcon className="w-4 h-4 text-primary" />
                      <span className="text-xs text-opensea-gray">Floor</span>
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {formatPrice(collection.stats.floor_price)} SOL
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <ChartBarIcon className="w-4 h-4 text-green-500" />
                      <span className="text-xs text-opensea-gray">Volume</span>
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {formatNumber(collection.stats.total_volume)} SOL
                    </div>
                  </div>
                </div>

                {/* 24h Volume Change & Supply */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <FireIcon className="w-4 h-4 text-orange-500" />
                      <span className="text-xs text-opensea-gray">24h</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatNumber(collection.stats.volume_24h)} SOL
                      </span>
                      <span className={`text-xs font-medium ${getVolumeChangeColor(collection.stats.volume_change_24h)}`}>
                        {getVolumeChangeIcon(collection.stats.volume_change_24h)}{Math.abs(collection.stats.volume_change_24h).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <UsersIcon className="w-4 h-4 text-purple-500" />
                      <span className="text-xs text-opensea-gray">Items</span>
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {formatNumber(collection.stats.total_supply, 0)}
                    </div>
                  </div>
                </div>

                {/* Bottom Stats */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-4 text-sm text-opensea-gray">
                    <div className="flex items-center gap-1">
                      <UsersIcon className="w-4 h-4" />
                      <span>{formatNumber(collection.stats.owners, 0)} owners</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <HeartIcon className="w-4 h-4" />
                      <span>{formatNumber(collection.followers_count, 0)}</span>
                    </div>
                  </div>
                  
                  <div className="text-xs text-opensea-gray">
                    {collection.stats.listed_count} listed
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
