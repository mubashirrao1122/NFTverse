'use client';

import React from 'react';
import { FireIcon, ChartBarIcon, CubeIcon, ClockIcon } from '@heroicons/react/24/outline';

export interface CollectionStats {
  totalVolume: number;
  floorPrice: number;
  listedCount: number;
  totalSupply: number;
  owners: number;
  averagePrice: number;
  volume24h: number;
  priceChange24h: number;
}

interface CollectionStatsProps {
  stats: CollectionStats;
  loading?: boolean;
  className?: string;
}

export default function CollectionStatsComponent({ stats, loading = false, className = '' }: CollectionStatsProps) {
  const formatSOL = (amount: number) => {
    return amount.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    });
  };

  const formatPercent = (percent: number) => {
    const sign = percent >= 0 ? '+' : '';
    return `${sign}${percent.toFixed(2)}%`;
  };

  const statItems = [
    {
      label: 'Floor Price',
      value: `${formatSOL(stats.floorPrice)} SOL`,
      icon: ChartBarIcon,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-100 dark:bg-blue-900/20',
    },
    {
      label: 'Total Volume',
      value: `${formatSOL(stats.totalVolume)} SOL`,
      icon: FireIcon,
      color: 'text-orange-600 dark:text-orange-400',
      bgColor: 'bg-orange-100 dark:bg-orange-900/20',
    },
    {
      label: 'Listed',
      value: `${stats.listedCount.toLocaleString()}`,
      icon: CubeIcon,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-100 dark:bg-green-900/20',
    },
    {
      label: '24h Volume',
      value: `${formatSOL(stats.volume24h)} SOL`,
      icon: ClockIcon,
      color: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-100 dark:bg-purple-900/20',
      change: stats.priceChange24h,
    },
  ];

  const additionalStats = [
    { label: 'Total Supply', value: stats.totalSupply.toLocaleString() },
    { label: 'Owners', value: stats.owners.toLocaleString() },
    { label: 'Average Price', value: `${formatSOL(stats.averagePrice)} SOL` },
  ];

  if (loading) {
    return (
      <div className={`space-y-6 ${className}`}>
        {/* Main Stats Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="animate-pulse">
                <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-lg mb-3"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Stats Skeleton */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="animate-pulse">
            <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-32 mb-4"></div>
            <div className="grid grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i}>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={index}
              className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg ${item.bgColor} mb-3`}>
                    <Icon className={`h-5 w-5 ${item.color}`} />
                  </div>
                  
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    {item.label}
                  </p>
                  
                  <div className="flex items-baseline gap-2">
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {item.value}
                    </p>
                    
                    {item.change !== undefined && (
                      <span className={`text-sm font-medium ${
                        item.change >= 0 
                          ? 'text-green-600 dark:text-green-400' 
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {formatPercent(item.change)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Additional Stats */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Collection Details
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {additionalStats.map((stat, index) => (
            <div key={index} className="text-center md:text-left">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                {stat.label}
              </p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
