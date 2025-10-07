'use client';

import React, { useState } from 'react';
import { FunnelIcon, XMarkIcon } from '@heroicons/react/24/outline';

export interface FilterState {
  priceRange: {
    min: number;
    max: number;
  };
  collections: string[];
  creators: string[];
  status: string[];
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface FiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  collections: Array<{ id: string; name: string; count: number }>;
  creators: Array<{ address: string; name: string; count: number }>;
}

export default function Filters({ filters, onFiltersChange, collections, creators }: FiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const statusOptions = [
    { value: 'listed', label: 'Listed for Sale' },
    { value: 'auction', label: 'On Auction' },
    { value: 'new', label: 'Recently Minted' },
  ];

  const sortOptions = [
    { value: 'price', label: 'Price' },
    { value: 'name', label: 'Name' },
    { value: 'created', label: 'Recently Created' },
    { value: 'updated', label: 'Recently Updated' },
  ];

  const handlePriceRangeChange = (field: 'min' | 'max', value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    onFiltersChange({
      ...filters,
      priceRange: {
        ...filters.priceRange,
        [field]: numValue,
      },
    });
  };

  const handleArrayFilter = (
    field: 'collections' | 'creators' | 'status',
    value: string,
    checked: boolean
  ) => {
    const currentArray = filters[field] as string[];
    const newArray = checked
      ? [...currentArray, value]
      : currentArray.filter((item) => item !== value);

    onFiltersChange({
      ...filters,
      [field]: newArray,
    });
  };

  const handleSortChange = (sortBy: string) => {
    onFiltersChange({
      ...filters,
      sortBy,
    });
  };

  const handleSortOrderChange = () => {
    onFiltersChange({
      ...filters,
      sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc',
    });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      priceRange: { min: 0, max: 0 },
      collections: [],
      creators: [],
      status: [],
      sortBy: 'created',
      sortOrder: 'desc',
    });
  };

  const hasActiveFilters = 
    filters.priceRange.min > 0 ||
    filters.priceRange.max > 0 ||
    filters.collections.length > 0 ||
    filters.creators.length > 0 ||
    filters.status.length > 0;

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
      {/* Mobile Filter Toggle */}
      <div className="lg:hidden p-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 text-gray-900 dark:text-white font-medium"
        >
          <FunnelIcon className="h-5 w-5" />
          Filters
          {hasActiveFilters && (
            <span className="bg-primary-600 text-white text-xs px-2 py-1 rounded-full">
              Active
            </span>
          )}
        </button>
      </div>

      {/* Filter Content */}
      <div className={`${isOpen ? 'block' : 'hidden'} lg:block`}>
        <div className="p-4 space-y-6">
          {/* Clear Filters */}
          {hasActiveFilters && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Filters Applied
              </span>
              <button
                onClick={clearAllFilters}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Sort Options */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
              Sort By
            </label>
            <div className="space-y-2">
              {sortOptions.map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="radio"
                    name="sortBy"
                    value={option.value}
                    checked={filters.sortBy === option.value}
                    onChange={() => handleSortChange(option.value)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    {option.label}
                  </span>
                </label>
              ))}
              <button
                onClick={handleSortOrderChange}
                className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 mt-2"
              >
                {filters.sortOrder === 'asc' ? '↑ Ascending' : '↓ Descending'}
              </button>
            </div>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
              Price Range (SOL)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min"
                value={filters.priceRange.min || ''}
                onChange={(e) => handlePriceRangeChange('min', e.target.value)}
                className="
                  block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 
                  rounded-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-primary-500 focus:border-primary-500
                "
              />
              <input
                type="number"
                placeholder="Max"
                value={filters.priceRange.max || ''}
                onChange={(e) => handlePriceRangeChange('max', e.target.value)}
                className="
                  block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 
                  rounded-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-primary-500 focus:border-primary-500
                "
              />
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
              Status
            </label>
            <div className="space-y-2">
              {statusOptions.map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.status.includes(option.value)}
                    onChange={(e) => handleArrayFilter('status', option.value, e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Collections */}
          {collections.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
                Collections
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {collections.map((collection) => (
                  <label key={collection.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.collections.includes(collection.id)}
                        onChange={(e) => handleArrayFilter('collections', collection.id, e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-gray-300 truncate">
                        {collection.name}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {collection.count}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Creators */}
          {creators.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
                Creators
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {creators.map((creator) => (
                  <label key={creator.address} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.creators.includes(creator.address)}
                        onChange={(e) => handleArrayFilter('creators', creator.address, e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-gray-300 truncate">
                        {creator.name || `${creator.address.slice(0, 6)}...${creator.address.slice(-4)}`}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {creator.count}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
