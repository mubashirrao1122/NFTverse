'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import InfiniteScroll from 'react-infinite-scroll-component';
import { 
  FunnelIcon,
  Squares2X2Icon,
  ListBulletIcon,
  AdjustmentsHorizontalIcon,
  XMarkIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  ArrowsUpDownIcon
} from '@heroicons/react/24/outline';
import NFTCard, { NFTData } from './NFTCard';
import { debounce } from 'lodash';

type SortOption = 'recent' | 'price_low' | 'price_high' | 'rarity' | 'likes' | 'views';
type ViewMode = 'grid' | 'list';

interface FilterOptions {
  collections: string[];
  priceRange: {
    min: number | null;
    max: number | null;
  };
  status: ('listed' | 'auction' | 'not-for-sale')[];
  verified: boolean | null;
  hasRarity: boolean | null;
  attributes: {
    [trait_type: string]: string[];
  };
}

interface NFTGridProps {
  nfts: NFTData[];
  loading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onLike?: (nftId: string) => void;
  onUnlike?: (nftId: string) => void;
  showFilters?: boolean;
  showSearch?: boolean;
  showViewToggle?: boolean;
  defaultViewMode?: ViewMode;
  className?: string;
  itemsPerPage?: number;
  availableCollections?: Array<{ id: string; name: string; verified: boolean }>;
  availableAttributes?: Array<{ trait_type: string; values: string[] }>;
}

export default function NFTGrid({
  nfts,
  loading = false,
  hasMore = false,
  onLoadMore,
  onLike,
  onUnlike,
  showFilters = true,
  showSearch = true,
  showViewToggle = true,
  defaultViewMode = 'grid',
  className = '',
  itemsPerPage = 20,
  availableCollections = [],
  availableAttributes = []
}: NFTGridProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(defaultViewMode);
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    collections: [],
    priceRange: { min: null, max: null },
    status: [],
    verified: null,
    hasRarity: null,
    attributes: {}
  });

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((query: string) => {
      setSearchQuery(query);
    }, 300),
    []
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    debouncedSearch(e.target.value);
  };

  // Filter and sort NFTs
  const filteredAndSortedNFTs = useMemo(() => {
    let filtered = [...nfts];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(nft => 
        nft.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        nft.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        nft.collection?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        nft.creator.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Collection filter
    if (filters.collections.length > 0) {
      filtered = filtered.filter(nft => 
        nft.collection && filters.collections.includes(nft.collection.id)
      );
    }

    // Price range filter
    if (filters.priceRange.min !== null || filters.priceRange.max !== null) {
      filtered = filtered.filter(nft => {
        if (!nft.price) return false;
        const price = nft.price.amount;
        if (filters.priceRange.min !== null && price < filters.priceRange.min) return false;
        if (filters.priceRange.max !== null && price > filters.priceRange.max) return false;
        return true;
      });
    }

    // Status filter
    if (filters.status.length > 0) {
      filtered = filtered.filter(nft => filters.status.includes(nft.status));
    }

    // Verified filter
    if (filters.verified !== null) {
      filtered = filtered.filter(nft => 
        filters.verified ? (nft.creator.verified || nft.collection?.verified) : true
      );
    }

    // Rarity filter
    if (filters.hasRarity !== null) {
      filtered = filtered.filter(nft => 
        filters.hasRarity ? nft.rarity !== undefined : nft.rarity === undefined
      );
    }

    // Attribute filters
    Object.entries(filters.attributes).forEach(([trait_type, values]) => {
      if (values.length > 0) {
        filtered = filtered.filter(nft =>
          nft.attributes.some(attr => 
            attr.trait_type === trait_type && values.includes(String(attr.value))
          )
        );
      }
    });

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'price_low':
          return (a.price?.amount || 0) - (b.price?.amount || 0);
        case 'price_high':
          return (b.price?.amount || 0) - (a.price?.amount || 0);
        case 'rarity':
          return (a.rarity?.rank || Infinity) - (b.rarity?.rank || Infinity);
        case 'likes':
          return b.likes - a.likes;
        case 'views':
          return b.views - a.views;
        case 'recent':
        default:
          return new Date(b.metadata?.attributes?.[0]?.value || 0).getTime() - 
                 new Date(a.metadata?.attributes?.[0]?.value || 0).getTime();
      }
    });

    return filtered;
  }, [nfts, searchQuery, filters, sortBy]);

  const clearFilters = () => {
    setFilters({
      collections: [],
      priceRange: { min: null, max: null },
      status: [],
      verified: null,
      hasRarity: null,
      attributes: {}
    });
    setSearchQuery('');
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.collections.length > 0) count++;
    if (filters.priceRange.min !== null || filters.priceRange.max !== null) count++;
    if (filters.status.length > 0) count++;
    if (filters.verified !== null) count++;
    if (filters.hasRarity !== null) count++;
    count += Object.values(filters.attributes).filter(arr => arr.length > 0).length;
    return count;
  }, [filters]);

  const sortOptions = [
    { value: 'recent', label: 'Recently Added' },
    { value: 'price_low', label: 'Price: Low to High' },
    { value: 'price_high', label: 'Price: High to Low' },
    { value: 'rarity', label: 'Rarity Rank' },
    { value: 'likes', label: 'Most Liked' },
    { value: 'views', label: 'Most Viewed' }
  ];

  return (
    <div className={`w-full ${className}`}>
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        {/* Search */}
        {showSearch && (
          <div className="relative flex-1 max-w-md">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-opensea-gray" />
            <input
              type="text"
              placeholder="Search NFTs..."
              onChange={handleSearchChange}
              className="w-full pl-10 pr-4 py-3 bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 dark:text-white placeholder-opensea-gray"
            />
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-3">
          {/* Results count */}
          <span className="text-sm text-opensea-gray whitespace-nowrap">
            {filteredAndSortedNFTs.length} items
          </span>

          {/* Sort */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="appearance-none bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 pr-8 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ArrowsUpDownIcon className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-opensea-gray pointer-events-none" />
          </div>

          {/* Filter Toggle */}
          {showFilters && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className={`
                relative flex items-center gap-2 px-4 py-2 bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium transition-colors duration-200
                ${showFilterPanel 
                  ? 'text-primary border-primary' 
                  : 'text-gray-700 dark:text-gray-300 hover:border-primary'
                }
              `}
            >
              <FunnelIcon className="h-4 w-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-2 -right-2 h-5 w-5 bg-primary text-white text-xs rounded-full flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </motion.button>
          )}

          {/* View Toggle */}
          {showViewToggle && (
            <div className="flex items-center bg-gray-100 dark:bg-opensea-dark-light rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`
                  p-2 rounded-md transition-colors duration-200
                  ${viewMode === 'grid' 
                    ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' 
                    : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                  }
                `}
              >
                <Squares2X2Icon className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`
                  p-2 rounded-md transition-colors duration-200
                  ${viewMode === 'list' 
                    ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' 
                    : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                  }
                `}
              >
                <ListBulletIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter Panel */}
      <AnimatePresence>
        {showFilterPanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-6 mb-6 overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Filters
              </h3>
              <div className="flex items-center gap-2">
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-primary hover:text-primary-600 font-medium"
                  >
                    Clear all
                  </button>
                )}
                <button
                  onClick={() => setShowFilterPanel(false)}
                  className="p-1 text-opensea-gray hover:text-gray-900 dark:hover:text-white"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <div className="space-y-2">
                  {['listed', 'auction', 'not-for-sale'].map(status => (
                    <label key={status} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.status.includes(status as any)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFilters(prev => ({
                              ...prev,
                              status: [...prev.status, status as any]
                            }));
                          } else {
                            setFilters(prev => ({
                              ...prev,
                              status: prev.status.filter(s => s !== status)
                            }));
                          }
                        }}
                        className="rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-gray-300 capitalize">
                        {status === 'not-for-sale' ? 'Not for sale' : status}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Price (SOL)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.priceRange.min || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      priceRange: { ...prev.priceRange, min: e.target.value ? Number(e.target.value) : null }
                    }))}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.priceRange.max || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      priceRange: { ...prev.priceRange, max: e.target.value ? Number(e.target.value) : null }
                    }))}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                  />
                </div>
              </div>

              {/* Collections */}
              {availableCollections.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Collections
                  </label>
                  <div className="max-h-32 overflow-y-auto space-y-2">
                    {availableCollections.map(collection => (
                      <label key={collection.id} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filters.collections.includes(collection.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFilters(prev => ({
                                ...prev,
                                collections: [...prev.collections, collection.id]
                              }));
                            } else {
                              setFilters(prev => ({
                                ...prev,
                                collections: prev.collections.filter(id => id !== collection.id)
                              }));
                            }
                          }}
                          className="rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1">
                          {collection.name}
                          {collection.verified && <span className="text-blue-500">✓</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Other Filters */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Other
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.verified === true}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        verified: e.target.checked ? true : null
                      }))}
                      className="rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Verified only
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.hasRarity === true}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        hasRarity: e.target.checked ? true : null
                      }))}
                      className="rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Has rarity
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid/List Container */}
      <div id="nft-grid-container">
        <InfiniteScroll
          dataLength={filteredAndSortedNFTs.length}
          next={onLoadMore || (() => {})}
          hasMore={hasMore}
          loader={
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          }
          scrollableTarget="nft-grid-container"
          className={`
            ${viewMode === 'grid' 
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6' 
              : 'space-y-4'
            }
          `}
        >
          <AnimatePresence mode="popLayout">
            {filteredAndSortedNFTs.map((nft) => (
              <motion.div
                key={nft.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
              >
                <NFTCard
                  nft={nft}
                  onLike={onLike}
                  onUnlike={onUnlike}
                  size={viewMode === 'list' ? 'sm' : 'md'}
                  className={viewMode === 'list' ? 'flex flex-row' : ''}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </InfiniteScroll>

        {/* No Results */}
        {filteredAndSortedNFTs.length === 0 && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No NFTs found
            </h3>
            <p className="text-opensea-gray mb-4">
              Try adjusting your search or filter criteria
            </p>
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-600 transition-colors duration-200"
              >
                Clear all filters
              </button>
            )}
          </motion.div>
        )}

        {/* Loading State */}
        {loading && filteredAndSortedNFTs.length === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {Array.from({ length: itemsPerPage }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="bg-gray-300 dark:bg-gray-700 aspect-square rounded-xl mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-1/4"></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
