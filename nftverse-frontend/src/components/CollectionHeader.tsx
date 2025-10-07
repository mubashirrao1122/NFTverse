'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  CheckBadgeIcon,
  HeartIcon,
  EyeIcon,
  ShareIcon,
  EllipsisHorizontalIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  FireIcon,
  UsersIcon,
  GlobeAltIcon,
  CalendarIcon,
  TrophyIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { formatDistanceToNow } from 'date-fns';

interface CollectionStats {
  floor_price: number;
  total_volume: number;
  volume_24h: number;
  volume_change_24h: number;
  total_sales: number;
  sales_24h: number;
  total_supply: number;
  owners: number;
  owner_percentage: number;
  average_price: number;
  market_cap: number;
  listed_count: number;
  listed_percentage: number;
}

interface CollectionData {
  id: string;
  name: string;
  symbol: string;
  description: string;
  image: string;
  banner_image?: string;
  verified: boolean;
  featured: boolean;
  created_at: string;
  creator: {
    address: string;
    name?: string;
    verified: boolean;
  };
  stats: CollectionStats;
  social_links?: {
    website?: string;
    twitter?: string;
    discord?: string;
    instagram?: string;
  };
  royalty_percentage: number;
  category: string;
  blockchain: 'solana' | 'ethereum' | 'polygon';
  is_following: boolean;
  followers_count: number;
}

interface CollectionHeaderProps {
  collection: CollectionData;
  onFollow?: (collectionId: string) => void;
  onUnfollow?: (collectionId: string) => void;
  className?: string;
}

export default function CollectionHeader({
  collection,
  onFollow,
  onUnfollow,
  className = ''
}: CollectionHeaderProps) {
  const [isFollowing, setIsFollowing] = useState(collection.is_following);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const handleFollow = () => {
    if (isFollowing) {
      onUnfollow?.(collection.id);
      setIsFollowing(false);
    } else {
      onFollow?.(collection.id);
      setIsFollowing(true);
    }
  };

  const handleShare = (platform?: string) => {
    const url = `${window.location.origin}/collections/${collection.id}`;
    const text = `Check out ${collection.name} collection on NFTVerse`;

    if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      setShowShareMenu(false);
    } else if (navigator.share) {
      navigator.share({ title: collection.name, text, url });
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

  const createdDate = formatDistanceToNow(new Date(collection.created_at), { addSuffix: true });

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Banner Image */}
      <div className="relative h-64 md:h-80 lg:h-96">
        {collection.banner_image ? (
          <Image
            src={collection.banner_image}
            alt={`${collection.name} banner`}
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 via-purple-500/20 to-pink-500/20">
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </div>
        )}
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        
        {/* Featured Badge */}
        {collection.featured && (
          <div className="absolute top-6 left-6 flex items-center space-x-2 px-3 py-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-black text-sm font-bold rounded-full">
            <TrophyIcon className="w-4 h-4" />
            <span>Featured</span>
          </div>
        )}
      </div>

      {/* Content Container */}
      <div className="relative -mt-16 md:-mt-20 px-6 md:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          {/* Profile Section */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
            {/* Left Side - Image & Info */}
            <div className="flex flex-col md:flex-row md:items-end gap-6">
              {/* Collection Image */}
              <div className="relative">
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl overflow-hidden bg-white dark:bg-opensea-dark-light p-2 shadow-2xl">
                  <Image
                    src={collection.image}
                    alt={collection.name}
                    width={160}
                    height={160}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                
                {/* Verified Badge */}
                {collection.verified && (
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center shadow-lg">
                    <CheckBadgeIcon className="w-6 h-6 text-white" />
                  </div>
                )}
              </div>

              {/* Collection Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white">
                    {collection.name}
                  </h1>
                  {collection.verified && (
                    <CheckBadgeIcon className="w-8 h-8 text-blue-500 flex-shrink-0" />
                  )}
                </div>
                
                <div className="flex items-center gap-4 mb-4">
                  <Link
                    href={`/profile/${collection.creator.address}`}
                    className="text-opensea-gray hover:text-white transition-colors duration-200"
                  >
                    Created by {collection.creator.name || `${collection.creator.address.slice(0, 4)}...${collection.creator.address.slice(-4)}`}
                    {collection.creator.verified && (
                      <CheckBadgeIcon className="w-4 h-4 text-blue-500 inline ml-1" />
                    )}
                  </Link>
                  <span className="text-opensea-gray">•</span>
                  <span className="text-opensea-gray">Created {createdDate}</span>
                </div>

                <p className="text-gray-300 text-lg max-w-2xl leading-relaxed line-clamp-3">
                  {collection.description}
                </p>
              </div>
            </div>

            {/* Right Side - Actions */}
            <div className="flex items-center gap-3 md:flex-shrink-0">
              {/* Follow Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleFollow}
                className={`
                  flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200
                  ${isFollowing
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-primary hover:bg-primary-600 text-white'
                  }
                `}
              >
                {isFollowing ? (
                  <>
                    <HeartSolidIcon className="w-5 h-5" />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <HeartIcon className="w-5 h-5" />
                    <span>Follow</span>
                  </>
                )}
              </motion.button>

              {/* Share Button */}
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-xl transition-all duration-200"
                >
                  <ShareIcon className="w-5 h-5" />
                </motion.button>

                {/* Share Menu */}
                {showShareMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-opensea-dark-light rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 py-2 z-10"
                  >
                    <button
                      onClick={() => handleShare('twitter')}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Share on Twitter
                    </button>
                    <button
                      onClick={() => handleShare('copy')}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Copy Link
                    </button>
                  </motion.div>
                )}
              </div>

              {/* More Options */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-xl transition-all duration-200"
              >
                <EllipsisHorizontalIcon className="w-5 h-5" />
              </motion.button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 md:gap-6">
            {/* Floor Price */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <CurrencyDollarIcon className="w-5 h-5 text-primary" />
                <span className="text-sm text-gray-300">Floor Price</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {formatPrice(collection.stats.floor_price)} SOL
              </div>
            </motion.div>

            {/* Total Volume */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <ChartBarIcon className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-300">Total Volume</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {formatNumber(collection.stats.total_volume)} SOL
              </div>
            </motion.div>

            {/* 24h Volume */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <FireIcon className="w-5 h-5 text-orange-500" />
                <span className="text-sm text-gray-300">24h Volume</span>
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {formatNumber(collection.stats.volume_24h)} SOL
              </div>
              <div className={`text-sm font-medium ${getVolumeChangeColor(collection.stats.volume_change_24h)}`}>
                {getVolumeChangeIcon(collection.stats.volume_change_24h)} {Math.abs(collection.stats.volume_change_24h).toFixed(1)}%
              </div>
            </motion.div>

            {/* Owners */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <UsersIcon className="w-5 h-5 text-purple-500" />
                <span className="text-sm text-gray-300">Owners</span>
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {formatNumber(collection.stats.owners, 0)}
              </div>
              <div className="text-sm text-gray-400">
                {collection.stats.owner_percentage.toFixed(1)}% unique
              </div>
            </motion.div>

            {/* Items */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm text-gray-300">Items</span>
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {formatNumber(collection.stats.total_supply, 0)}
              </div>
              <div className="text-sm text-gray-400">
                {collection.stats.listed_count} ({collection.stats.listed_percentage.toFixed(1)}%) listed
              </div>
            </motion.div>

            {/* Sales */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm text-gray-300">Total Sales</span>
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {formatNumber(collection.stats.total_sales, 0)}
              </div>
              <div className="text-sm text-gray-400">
                {collection.stats.sales_24h} today
              </div>
            </motion.div>

            {/* Followers */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6"
            >
              <div className="flex items-center gap-2 mb-2">
                <HeartIcon className="w-5 h-5 text-red-500" />
                <span className="text-sm text-gray-300">Followers</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {formatNumber(collection.followers_count, 0)}
              </div>
            </motion.div>
          </div>

          {/* Social Links */}
          {collection.social_links && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="flex items-center gap-4 mt-6 pb-6"
            >
              {collection.social_links.website && (
                <a
                  href={collection.social_links.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition-all duration-200"
                >
                  <GlobeAltIcon className="w-4 h-4" />
                  <span>Website</span>
                </a>
              )}
              {collection.social_links.twitter && (
                <a
                  href={`https://twitter.com/${collection.social_links.twitter}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition-all duration-200"
                >
                  <span>🐦</span>
                  <span>Twitter</span>
                </a>
              )}
              {collection.social_links.discord && (
                <a
                  href={collection.social_links.discord}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition-all duration-200"
                >
                  <span>💬</span>
                  <span>Discord</span>
                </a>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
