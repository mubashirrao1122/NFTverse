'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CurrencyDollarIcon,
  ClockIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XMarkIcon,
  CalendarIcon,
  TagIcon,
  FireIcon,
  BoltIcon,
  HeartIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { formatDistanceToNow, differenceInDays } from 'date-fns';

interface Listing {
  id: string;
  nft: {
    id: string;
    name: string;
    image: string;
    collection: {
      name: string;
      floor_price: number;
      volume_24h: number;
    };
  };
  type: 'fixed_price' | 'auction';
  price: number;
  currency: 'SOL';
  created_at: string;
  ends_at?: string; // For auctions
  status: 'active' | 'sold' | 'cancelled' | 'expired';
  views: number;
  favorites: number;
  offers_count: number;
  highest_offer?: number;
  last_sale_price?: number;
  price_history: Array<{
    price: number;
    date: string;
  }>;
  // Auction specific
  current_bid?: number;
  bid_count?: number;
  reserve_met?: boolean;
  // Analytics
  performance_score?: number; // 0-100 based on views, favorites, offers
  floor_difference?: number; // percentage difference from floor
  suggested_price?: number;
}

interface ListingDashboardProps {
  listings: Listing[];
  onUpdatePrice: (listingId: string, newPrice: number) => Promise<void>;
  onCancelListing: (listingId: string) => Promise<void>;
  onRelist: (listingId: string, price: number, type: 'fixed_price' | 'auction') => Promise<void>;
  className?: string;
  isLoading?: boolean;
}

type FilterType = 'all' | 'active' | 'auction' | 'fixed_price' | 'sold' | 'expired';
type SortType = 'date_desc' | 'date_asc' | 'price_desc' | 'price_asc' | 'views_desc' | 'performance_desc';

export default function ListingDashboard({
  listings,
  onUpdatePrice,
  onCancelListing,
  onRelist,
  className = '',
  isLoading = false
}: ListingDashboardProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('date_desc');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [newPrice, setNewPrice] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filterOptions = [
    { value: 'all', label: 'All Listings', count: listings.length },
    { value: 'active', label: 'Active', count: listings.filter(l => l.status === 'active').length },
    { value: 'auction', label: 'Auctions', count: listings.filter(l => l.type === 'auction').length },
    { value: 'fixed_price', label: 'Fixed Price', count: listings.filter(l => l.type === 'fixed_price').length },
    { value: 'sold', label: 'Sold', count: listings.filter(l => l.status === 'sold').length },
    { value: 'expired', label: 'Expired', count: listings.filter(l => l.status === 'expired').length }
  ];

  const sortOptions = [
    { value: 'date_desc', label: 'Newest First' },
    { value: 'date_asc', label: 'Oldest First' },
    { value: 'price_desc', label: 'Highest Price' },
    { value: 'price_asc', label: 'Lowest Price' },
    { value: 'views_desc', label: 'Most Views' },
    { value: 'performance_desc', label: 'Best Performance' }
  ];

  // Filter and sort listings
  const filteredListings = listings
    .filter(listing => {
      if (filter === 'all') return true;
      if (filter === 'active') return listing.status === 'active';
      if (filter === 'auction') return listing.type === 'auction';
      if (filter === 'fixed_price') return listing.type === 'fixed_price';
      return listing.status === filter;
    })
    .filter(listing => 
      searchQuery === '' || 
      listing.nft.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      listing.nft.collection.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sort) {
        case 'date_desc':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'date_asc':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'price_desc':
          return b.price - a.price;
        case 'price_asc':
          return a.price - b.price;
        case 'views_desc':
          return b.views - a.views;
        case 'performance_desc':
          return (b.performance_score || 0) - (a.performance_score || 0);
        default:
          return 0;
      }
    });

  const handleUpdatePrice = async () => {
    if (!selectedListing || !newPrice) return;
    
    setIsUpdating(true);
    try {
      await onUpdatePrice(selectedListing.id, parseFloat(newPrice));
      setShowPriceModal(false);
      setSelectedListing(null);
      setNewPrice('');
    } catch (error) {
      console.error('Failed to update price:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'sold':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      case 'cancelled':
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
      case 'expired':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    if (score >= 40) return 'text-orange-600 dark:text-orange-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getTimeRemaining = (endsAt: string) => {
    const now = new Date();
    const end = new Date(endsAt);
    const diff = end.getTime() - now.getTime();
    
    if (diff <= 0) return 'Ended';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  // Calculate summary stats
  const stats = {
    total_value: filteredListings.reduce((sum, listing) => sum + listing.price, 0),
    total_views: filteredListings.reduce((sum, listing) => sum + listing.views, 0),
    total_favorites: filteredListings.reduce((sum, listing) => sum + listing.favorites, 0),
    avg_performance: filteredListings.reduce((sum, listing) => sum + (listing.performance_score || 0), 0) / filteredListings.length || 0
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Listing Dashboard
          </h1>
          <p className="text-opensea-gray mt-1">
            Manage and track your NFT listings
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatPrice(stats.total_value)}
            </div>
            <div className="text-sm text-opensea-gray">Total Value (SOL)</div>
          </div>
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {stats.total_views.toLocaleString()}
            </div>
            <div className="text-sm text-opensea-gray">Total Views</div>
          </div>
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {stats.total_favorites.toLocaleString()}
            </div>
            <div className="text-sm text-opensea-gray">Total Favorites</div>
          </div>
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className={`text-2xl font-bold ${getPerformanceColor(stats.avg_performance)}`}>
              {stats.avg_performance.toFixed(0)}%
            </div>
            <div className="text-sm text-opensea-gray">Avg Performance</div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search NFTs or collections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
            {filterOptions.map(option => (
              <button
                key={option.value}
                onClick={() => setFilter(option.value as FilterType)}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200
                  ${filter === option.value
                    ? 'bg-white dark:bg-opensea-dark-light text-primary shadow-sm'
                    : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                  }
                `}
              >
                {option.label} ({option.count})
              </button>
            ))}
          </div>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortType)}
            className="px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            {sortOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Listings Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-6 animate-pulse">
              <div className="aspect-square bg-gray-200 dark:bg-gray-700 rounded-xl mb-4"></div>
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-12 text-center">
          <TagIcon className="w-12 h-12 text-opensea-gray mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No listings found
          </h3>
          <p className="text-opensea-gray">
            {searchQuery ? 'Try adjusting your search or filters' : 'Start by creating your first listing'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredListings.map((listing) => (
            <motion.div
              key={listing.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:shadow-lg transition-shadow duration-200"
            >
              {/* NFT Image */}
              <div className="relative aspect-square">
                <Image
                  src={listing.nft.image}
                  alt={listing.nft.name}
                  fill
                  className="object-cover"
                />
                
                {/* Status Badge */}
                <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(listing.status)}`}>
                  {listing.status.charAt(0).toUpperCase() + listing.status.slice(1)}
                </div>

                {/* Type Badge */}
                <div className="absolute top-4 right-4 px-3 py-1 bg-white/90 dark:bg-gray-900/90 rounded-full text-xs font-medium text-gray-900 dark:text-white flex items-center gap-1">
                  {listing.type === 'auction' ? (
                    <>
                      <ClockIcon className="w-3 h-3" />
                      Auction
                    </>
                  ) : (
                    <>
                      <TagIcon className="w-3 h-3" />
                      Fixed
                    </>
                  )}
                </div>

                {/* Performance Score */}
                {listing.performance_score && (
                  <div className={`absolute bottom-4 left-4 px-2 py-1 bg-white/90 dark:bg-gray-900/90 rounded-lg text-xs font-medium ${getPerformanceColor(listing.performance_score)}`}>
                    {listing.performance_score}% Score
                  </div>
                )}
              </div>

              <div className="p-6 space-y-4">
                {/* NFT Info */}
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                    {listing.nft.name}
                  </h3>
                  <p className="text-sm text-opensea-gray">
                    {listing.nft.collection.name}
                  </p>
                </div>

                {/* Price Info */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white">
                        {formatPrice(listing.price)} SOL
                      </div>
                      {listing.floor_difference && (
                        <div className={`text-sm ${listing.floor_difference > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {Math.abs(listing.floor_difference).toFixed(1)}% {listing.floor_difference > 0 ? 'above' : 'below'} floor
                        </div>
                      )}
                    </div>
                    {listing.suggested_price && listing.suggested_price !== listing.price && (
                      <div className="text-right">
                        <div className="text-sm text-opensea-gray">Suggested</div>
                        <div className="text-sm font-medium text-primary">
                          {formatPrice(listing.suggested_price)} SOL
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Auction Info */}
                  {listing.type === 'auction' && listing.ends_at && (
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-opensea-gray">
                          {listing.current_bid ? 'Current Bid' : 'Starting Bid'}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {listing.current_bid ? formatPrice(listing.current_bid) : formatPrice(listing.price)} SOL
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm mt-1">
                        <span className="text-opensea-gray">Time Remaining</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {getTimeRemaining(listing.ends_at)}
                        </span>
                      </div>
                      {listing.bid_count && (
                        <div className="flex items-center justify-between text-sm mt-1">
                          <span className="text-opensea-gray">Bids</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {listing.bid_count}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Engagement Stats */}
                <div className="flex items-center justify-between text-sm text-opensea-gray">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      <EyeIcon className="w-4 h-4" />
                      <span>{listing.views}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <HeartIcon className="w-4 h-4" />
                      <span>{listing.favorites}</span>
                    </div>
                    {listing.offers_count > 0 && (
                      <div className="flex items-center gap-1">
                        <span>{listing.offers_count} offer{listing.offers_count !== 1 ? 's' : ''}</span>
                        {listing.highest_offer && (
                          <span className="text-primary font-medium">
                            (up to {formatPrice(listing.highest_offer)} SOL)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-xs">
                    {formatDistanceToNow(new Date(listing.created_at), { addSuffix: true })}
                  </div>
                </div>

                {/* Action Buttons */}
                {listing.status === 'active' && (
                  <div className="flex gap-2">
                    <Link
                      href={`/nft/${listing.nft.id}`}
                      className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200 text-center"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => {
                        setSelectedListing(listing);
                        setNewPrice(listing.price.toString());
                        setShowPriceModal(true);
                      }}
                      className="flex-1 px-4 py-2 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200 flex items-center justify-center gap-2"
                    >
                      <PencilIcon className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={() => onCancelListing(listing.id)}
                      className="px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors duration-200"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {(listing.status === 'expired' || listing.status === 'cancelled') && (
                  <button
                    onClick={() => onRelist(listing.id, listing.suggested_price || listing.price, listing.type)}
                    className="w-full px-4 py-2 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200"
                  >
                    Relist
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Price Update Modal */}
      <AnimatePresence>
        {showPriceModal && selectedListing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowPriceModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-opensea-dark-light rounded-xl p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Update Price
                </h3>
                <button
                  onClick={() => setShowPriceModal(false)}
                  className="p-1 text-opensea-gray hover:text-gray-900 dark:hover:text-white"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Image
                    src={selectedListing.nft.image}
                    alt={selectedListing.nft.name}
                    width={48}
                    height={48}
                    className="rounded-lg object-cover"
                  />
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {selectedListing.nft.name}
                    </div>
                    <div className="text-sm text-opensea-gray">
                      Current: {formatPrice(selectedListing.price)} SOL
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    New Price
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="0.00"
                      className="block w-full pl-4 pr-16 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <span className="text-opensea-gray text-sm">SOL</span>
                    </div>
                  </div>
                  {selectedListing.suggested_price && (
                    <button
                      onClick={() => setNewPrice(selectedListing.suggested_price!.toString())}
                      className="mt-2 text-sm text-primary hover:text-primary-600"
                    >
                      Use suggested price: {formatPrice(selectedListing.suggested_price)} SOL
                    </button>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPriceModal(false)}
                    className="flex-1 py-3 px-4 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpdatePrice}
                    disabled={isUpdating || !newPrice || parseFloat(newPrice) <= 0}
                    className="flex-1 py-3 px-4 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUpdating ? 'Updating...' : 'Update Price'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
