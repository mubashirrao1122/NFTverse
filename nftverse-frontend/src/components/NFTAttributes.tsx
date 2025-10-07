'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  ChartBarIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  SparklesIcon,
  TagIcon
} from '@heroicons/react/24/outline';

interface NFTAttribute {
  trait_type: string;
  value: string | number;
  display_type?: string;
  max_value?: number;
  rarity_percentage?: number;
  floor_price?: number;
  count?: number;
  total_supply?: number;
}

interface NFTAttributesProps {
  attributes: NFTAttribute[];
  collectionId?: string;
  className?: string;
  showRarity?: boolean;
  showFloorPrice?: boolean;
  showCount?: boolean;
}

export default function NFTAttributes({
  attributes,
  collectionId,
  className = '',
  showRarity = true,
  showFloorPrice = true,
  showCount = true
}: NFTAttributesProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rarity' | 'alphabetical' | 'floor_price'>('rarity');

  const filteredAndSortedAttributes = React.useMemo(() => {
    let filtered = attributes.filter(attr => 
      attr.trait_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(attr.value).toLowerCase().includes(searchQuery.toLowerCase())
    );

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'rarity':
          return (a.rarity_percentage || 100) - (b.rarity_percentage || 100);
        case 'floor_price':
          return (b.floor_price || 0) - (a.floor_price || 0);
        case 'alphabetical':
        default:
          return a.trait_type.localeCompare(b.trait_type);
      }
    });
  }, [attributes, searchQuery, sortBy]);

  const formatValue = (value: string | number, displayType?: string) => {
    if (displayType === 'boost_percentage') {
      return `+${value}%`;
    }
    if (displayType === 'boost_number') {
      return `+${value}`;
    }
    if (displayType === 'number') {
      return Number(value).toLocaleString();
    }
    return String(value);
  };

  const getAttributeIcon = (traitType: string) => {
    const type = traitType.toLowerCase();
    if (type.includes('rare') || type.includes('legendary')) return SparklesIcon;
    if (type.includes('stat') || type.includes('level')) return ChartBarIcon;
    return TagIcon;
  };

  const getRarityColor = (percentage?: number) => {
    if (!percentage) return 'text-opensea-gray';
    if (percentage < 1) return 'text-purple-500 dark:text-purple-400';
    if (percentage < 5) return 'text-blue-500 dark:text-blue-400';
    if (percentage < 10) return 'text-green-500 dark:text-green-400';
    if (percentage < 25) return 'text-yellow-500 dark:text-yellow-400';
    return 'text-opensea-gray';
  };

  const getRarityLabel = (percentage?: number) => {
    if (!percentage) return 'Common';
    if (percentage < 1) return 'Legendary';
    if (percentage < 5) return 'Epic';
    if (percentage < 10) return 'Rare';
    if (percentage < 25) return 'Uncommon';
    return 'Common';
  };

  if (attributes.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <TagIcon className="w-12 h-12 text-opensea-gray mx-auto mb-3" />
        <p className="text-opensea-gray">No attributes available</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Attributes
          </h2>
          <p className="text-opensea-gray mt-1">
            {attributes.length} trait{attributes.length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-opensea-gray" />
            <input
              type="text"
              placeholder="Search attributes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-sm text-gray-900 dark:text-white placeholder-opensea-gray w-full sm:w-48"
            />
          </div>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="appearance-none bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 pr-8 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="rarity">Sort by Rarity</option>
            <option value="alphabetical">Sort A-Z</option>
            <option value="floor_price">Sort by Floor Price</option>
          </select>
        </div>
      </div>

      {/* Attributes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredAndSortedAttributes.map((attribute, index) => {
          const Icon = getAttributeIcon(attribute.trait_type);
          const rarityColor = getRarityColor(attribute.rarity_percentage);
          const rarityLabel = getRarityLabel(attribute.rarity_percentage);
          
          return (
            <motion.div
              key={`${attribute.trait_type}-${attribute.value}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4 hover:border-primary dark:hover:border-primary transition-all duration-200 group"
            >
              {/* Attribute Type */}
              <div className="flex items-center gap-2 mb-2">
                <Icon className="w-4 h-4 text-opensea-gray" />
                <span className="text-sm font-medium text-opensea-gray uppercase tracking-wide">
                  {attribute.trait_type.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Attribute Value */}
              <div className="mb-3">
                <span className="text-lg font-bold text-gray-900 dark:text-white block">
                  {formatValue(attribute.value, attribute.display_type)}
                </span>
                {attribute.max_value && (
                  <span className="text-sm text-opensea-gray">
                    / {attribute.max_value}
                  </span>
                )}
              </div>

              {/* Stats */}
              <div className="space-y-2">
                {/* Rarity */}
                {showRarity && attribute.rarity_percentage !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-opensea-gray">Rarity</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${rarityColor}`}>
                        {rarityLabel}
                      </span>
                      <span className="text-xs text-opensea-gray">
                        {attribute.rarity_percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}

                {/* Count */}
                {showCount && attribute.count !== undefined && attribute.total_supply && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-opensea-gray">Count</span>
                    <span className="text-xs text-opensea-gray">
                      {attribute.count} / {attribute.total_supply}
                    </span>
                  </div>
                )}

                {/* Floor Price */}
                {showFloorPrice && attribute.floor_price !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-opensea-gray">Floor</span>
                    <span className="text-xs font-medium text-gray-900 dark:text-white">
                      {attribute.floor_price.toFixed(2)} SOL
                    </span>
                  </div>
                )}
              </div>

              {/* Filter Link */}
              {collectionId && (
                <Link
                  href={`/collections/${collectionId}?trait_${attribute.trait_type}=${encodeURIComponent(String(attribute.value))}`}
                  className="mt-3 flex items-center justify-center gap-2 w-full py-2 bg-gray-50 dark:bg-gray-800 hover:bg-primary hover:text-white text-opensea-gray text-sm font-medium rounded-lg transition-all duration-200 group-hover:bg-primary group-hover:text-white"
                  onClick={(e) => e.stopPropagation()}
                >
                  <FunnelIcon className="w-4 h-4" />
                  <span>Filter Collection</span>
                </Link>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* No Results */}
      {filteredAndSortedAttributes.length === 0 && searchQuery && (
        <div className="text-center py-8">
          <MagnifyingGlassIcon className="w-12 h-12 text-opensea-gray mx-auto mb-3" />
          <p className="text-opensea-gray">
            No attributes found matching "{searchQuery}"
          </p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-2 text-primary hover:text-primary-600 text-sm font-medium"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Summary Stats */}
      {attributes.length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Attribute Summary
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {attributes.length}
              </div>
              <div className="text-sm text-opensea-gray">Total Traits</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {attributes.filter(attr => (attr.rarity_percentage || 100) < 10).length}
              </div>
              <div className="text-sm text-opensea-gray">Rare Traits</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {attributes.filter(attr => attr.display_type === 'boost_percentage' || attr.display_type === 'boost_number').length}
              </div>
              <div className="text-sm text-opensea-gray">Boost Traits</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
