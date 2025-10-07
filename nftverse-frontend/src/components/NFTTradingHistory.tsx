'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  ArrowTopRightOnSquareIcon,
  ClockIcon,
  CurrencyDollarIcon,
  HeartIcon,
  EyeIcon,
  ArrowRightIcon,
  ChartBarIcon,
  CalendarIcon,
  FunnelIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon
} from '@heroicons/react/24/outline';
import { formatDistanceToNow } from 'date-fns';

interface TradingActivity {
  id: string;
  type: 'sale' | 'transfer' | 'mint' | 'listing' | 'bid' | 'offer' | 'cancel';
  price?: {
    amount: number;
    currency: 'SOL' | 'ETH';
    usd_value?: number;
  };
  from?: {
    address: string;
    name?: string;
    verified?: boolean;
    avatar?: string;
  };
  to?: {
    address: string;
    name?: string;
    verified?: boolean;
    avatar?: string;
  };
  timestamp: string;
  transaction_hash?: string;
  marketplace?: string;
  gas_fee?: number;
}

interface PriceHistoryPoint {
  timestamp: string;
  price: number;
  event_type: 'sale' | 'listing' | 'offer';
  transaction_hash?: string;
}

interface NFTTradingHistoryProps {
  activities: TradingActivity[];
  priceHistory: PriceHistoryPoint[];
  className?: string;
  showChart?: boolean;
  itemsPerPage?: number;
}

type ActivityFilter = 'all' | 'sale' | 'transfer' | 'listing' | 'bid' | 'offer';
type TimeFilter = '24h' | '7d' | '30d' | '90d' | 'all';

export default function NFTTradingHistory({
  activities,
  priceHistory,
  className = '',
  showChart = true,
  itemsPerPage = 10
}: NFTTradingHistoryProps) {
  const [activeTab, setActiveTab] = useState<'activity' | 'history'>('activity');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'sale':
        return '💰';
      case 'transfer':
        return '↔️';
      case 'mint':
        return '🎨';
      case 'listing':
        return '🏷️';
      case 'bid':
        return '📈';
      case 'offer':
        return '💬';
      case 'cancel':
        return '❌';
      default:
        return '📝';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'sale':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'transfer':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      case 'mint':
        return 'text-purple-600 bg-purple-50 dark:bg-purple-900/20';
      case 'listing':
        return 'text-orange-600 bg-orange-50 dark:bg-orange-900/20';
      case 'bid':
        return 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20';
      case 'offer':
        return 'text-pink-600 bg-pink-50 dark:bg-pink-900/20';
      case 'cancel':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const filteredActivities = useMemo(() => {
    let filtered = activities;

    // Filter by activity type
    if (activityFilter !== 'all') {
      filtered = filtered.filter(activity => activity.type === activityFilter);
    }

    // Filter by time
    if (timeFilter !== 'all') {
      const now = new Date();
      const days = timeFilter === '24h' ? 1 : 
                   timeFilter === '7d' ? 7 : 
                   timeFilter === '30d' ? 30 : 
                   timeFilter === '90d' ? 90 : 
                   Infinity;
      
      if (days !== Infinity) {
        const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(activity => 
          new Date(activity.timestamp) >= cutoffDate
        );
      }
    }

    return filtered.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [activities, activityFilter, timeFilter]);

  const paginatedActivities = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredActivities.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredActivities, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredActivities.length / itemsPerPage);

  const priceStats = useMemo(() => {
    if (priceHistory.length === 0) return null;

    const prices = priceHistory.map(point => point.price);
    const current = prices[prices.length - 1] || 0;
    const previous = prices[prices.length - 2] || 0;
    const highest = Math.max(...prices);
    const lowest = Math.min(...prices);
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : 0;

    return {
      current,
      previous,
      highest,
      lowest,
      average,
      change,
      changePercent
    };
  }, [priceHistory]);

  const activityFilters = [
    { value: 'all', label: 'All Activity' },
    { value: 'sale', label: 'Sales' },
    { value: 'transfer', label: 'Transfers' },
    { value: 'listing', label: 'Listings' },
    { value: 'bid', label: 'Bids' },
    { value: 'offer', label: 'Offers' }
  ];

  const timeFilters = [
    { value: 'all', label: 'All Time' },
    { value: '24h', label: '24 Hours' },
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '90d', label: '90 Days' }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Trading History
          </h2>
          <p className="text-opensea-gray mt-1">
            {filteredActivities.length} activit{filteredActivities.length !== 1 ? 'ies' : 'y'}
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('activity')}
            className={`
              px-4 py-2 rounded-md text-sm font-medium transition-all duration-200
              ${activeTab === 'activity'
                ? 'bg-white dark:bg-opensea-dark-light text-primary shadow-sm'
                : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
              }
            `}
          >
            Activity
          </button>
          {showChart && (
            <button
              onClick={() => setActiveTab('history')}
              className={`
                px-4 py-2 rounded-md text-sm font-medium transition-all duration-200
                ${activeTab === 'history'
                  ? 'bg-white dark:bg-opensea-dark-light text-primary shadow-sm'
                  : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                }
              `}
            >
              Price History
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {activeTab === 'activity' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={activityFilter}
              onChange={(e) => {
                setActivityFilter(e.target.value as ActivityFilter);
                setCurrentPage(1);
              }}
              className="appearance-none bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
            >
              {activityFilters.map(filter => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            <select
              value={timeFilter}
              onChange={(e) => {
                setTimeFilter(e.target.value as TimeFilter);
                setCurrentPage(1);
              }}
              className="appearance-none bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
            >
              {timeFilters.map(filter => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
          </div>

          {/* Activities List */}
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
            {paginatedActivities.length > 0 ? (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {paginatedActivities.map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-6 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {/* Activity Icon */}
                        <div className={`
                          w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                          ${getActivityColor(activity.type)}
                        `}>
                          {getActivityIcon(activity.type)}
                        </div>

                        {/* Activity Details */}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-gray-900 dark:text-white capitalize">
                              {activity.type}
                            </span>
                            {activity.price && (
                              <span className="text-opensea-gray">
                                for {formatPrice(activity.price.amount)} {activity.price.currency}
                                {activity.price.usd_value && (
                                  <span className="text-xs ml-1">
                                    (${formatPrice(activity.price.usd_value)})
                                  </span>
                                )}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-opensea-gray">
                            {activity.from && (
                              <div className="flex items-center space-x-2">
                                <span>From</span>
                                <Link
                                  href={`/profile/${activity.from.address}`}
                                  className="flex items-center space-x-1 text-primary hover:text-primary-600"
                                >
                                  {activity.from.avatar && (
                                    <Image
                                      src={activity.from.avatar}
                                      alt="Profile"
                                      width={16}
                                      height={16}
                                      className="rounded-full"
                                    />
                                  )}
                                  <span>{activity.from.name || formatAddress(activity.from.address)}</span>
                                </Link>
                              </div>
                            )}

                            {activity.to && (
                              <div className="flex items-center space-x-2">
                                <ArrowRightIcon className="w-3 h-3" />
                                <Link
                                  href={`/profile/${activity.to.address}`}
                                  className="flex items-center space-x-1 text-primary hover:text-primary-600"
                                >
                                  {activity.to.avatar && (
                                    <Image
                                      src={activity.to.avatar}
                                      alt="Profile"
                                      width={16}
                                      height={16}
                                      className="rounded-full"
                                    />
                                  )}
                                  <span>{activity.to.name || formatAddress(activity.to.address)}</span>
                                </Link>
                              </div>
                            )}

                            {activity.marketplace && (
                              <div className="flex items-center space-x-1">
                                <span>on</span>
                                <span className="font-medium">{activity.marketplace}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Time and Transaction */}
                      <div className="flex items-center space-x-3 text-sm text-opensea-gray">
                        <span>{formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}</span>
                        {activity.transaction_hash && (
                          <a
                            href={`https://explorer.solana.com/tx/${activity.transaction_hash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:text-primary-600"
                          >
                            <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center">
                <ClockIcon className="w-12 h-12 text-opensea-gray mx-auto mb-3" />
                <p className="text-opensea-gray">No activity found</p>
                {(activityFilter !== 'all' || timeFilter !== 'all') && (
                  <button
                    onClick={() => {
                      setActivityFilter('all');
                      setTimeFilter('all');
                      setCurrentPage(1);
                    }}
                    className="mt-2 text-primary hover:text-primary-600 text-sm font-medium"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:border-primary transition-colors duration-200"
              >
                Previous
              </button>
              
              <span className="text-sm text-opensea-gray">
                Page {currentPage} of {totalPages}
              </span>
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm bg-white dark:bg-opensea-dark-light border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:border-primary transition-colors duration-200"
              >
                Next
              </button>
            </div>
          )}
        </div>
      ) : (
        // Price History Tab
        <div className="space-y-6">
          {/* Price Stats */}
          {priceStats && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-sm text-opensea-gray mb-1">Current Price</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">
                  {formatPrice(priceStats.current)} SOL
                </div>
                <div className={`text-sm flex items-center gap-1 ${priceStats.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {priceStats.changePercent >= 0 ? (
                    <ArrowTrendingUpIcon className="w-4 h-4" />
                  ) : (
                    <ArrowTrendingDownIcon className="w-4 h-4" />
                  )}
                  <span>{Math.abs(priceStats.changePercent).toFixed(1)}%</span>
                </div>
              </div>

              <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-sm text-opensea-gray mb-1">Highest</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">
                  {formatPrice(priceStats.highest)} SOL
                </div>
              </div>

              <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-sm text-opensea-gray mb-1">Lowest</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">
                  {formatPrice(priceStats.lowest)} SOL
                </div>
              </div>

              <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-sm text-opensea-gray mb-1">Average</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">
                  {formatPrice(priceStats.average)} SOL
                </div>
              </div>

              <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-sm text-opensea-gray mb-1">Sales</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">
                  {priceHistory.length}
                </div>
              </div>
            </div>
          )}

          {/* Simple Price Chart */}
          <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Price History
            </h3>
            {priceHistory.length > 0 ? (
              <div className="h-64 flex items-end justify-between space-x-1">
                {priceHistory.slice(-20).map((point, index) => {
                  const maxPrice = Math.max(...priceHistory.map(p => p.price));
                  const height = (point.price / maxPrice) * 100;
                  
                  return (
                    <motion.div
                      key={index}
                      initial={{ height: 0 }}
                      animate={{ height: `${height}%` }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-primary rounded-t-sm flex-1 min-h-[4px] opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                      title={`${formatPrice(point.price)} SOL on ${new Date(point.timestamp).toLocaleDateString()}`}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-opensea-gray">
                <div className="text-center">
                  <ChartBarIcon className="w-12 h-12 mx-auto mb-3" />
                  <p>No price history available</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
