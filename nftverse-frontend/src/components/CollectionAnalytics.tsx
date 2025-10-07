'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarIcon,
  FireIcon,
  CurrencyDollarIcon,
  UsersIcon,
  EyeIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';

interface PricePoint {
  timestamp: string;
  floor_price: number;
  volume: number;
  sales: number;
  average_price: number;
}

interface TopSale {
  id: string;
  nft_name: string;
  nft_image: string;
  price: number;
  buyer: string;
  seller: string;
  timestamp: string;
  transaction_hash: string;
}

interface TopHolder {
  address: string;
  name?: string;
  verified: boolean;
  items_owned: number;
  total_value: number;
  percentage: number;
}

interface CollectionAnalyticsData {
  price_history: PricePoint[];
  top_sales: TopSale[];
  top_holders: TopHolder[];
  rarity_distribution: {
    [range: string]: number;
  };
  attribute_distribution: {
    [trait_type: string]: {
      [value: string]: {
        count: number;
        floor_price: number;
      };
    };
  };
  volume_by_day: {
    date: string;
    volume: number;
    sales: number;
  }[];
}

interface CollectionAnalyticsProps {
  collectionId: string;
  analytics: CollectionAnalyticsData;
  className?: string;
}

type TimeRange = '7d' | '30d' | '90d' | '1y' | 'all';
type ChartType = 'floor' | 'volume' | 'sales' | 'average';

export default function CollectionAnalytics({
  collectionId,
  analytics,
  className = ''
}: CollectionAnalyticsProps) {
  const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>('30d');
  const [selectedChartType, setSelectedChartType] = useState<ChartType>('floor');
  const [activeTab, setActiveTab] = useState<'overview' | 'sales' | 'holders' | 'traits'>('overview');

  const timeRanges = [
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
    { value: '90d', label: '90 days' },
    { value: '1y', label: '1 year' },
    { value: 'all', label: 'All time' }
  ];

  const chartTypes = [
    { value: 'floor', label: 'Floor Price', icon: CurrencyDollarIcon, color: 'primary' },
    { value: 'volume', label: 'Volume', icon: ChartBarIcon, color: 'green-500' },
    { value: 'sales', label: 'Sales', icon: FireIcon, color: 'orange-500' },
    { value: 'average', label: 'Avg Price', icon: ArrowTrendingUpIcon, color: 'purple-500' }
  ];

  const filteredData = useMemo(() => {
    const now = new Date();
    const days = selectedTimeRange === '7d' ? 7 : 
                 selectedTimeRange === '30d' ? 30 : 
                 selectedTimeRange === '90d' ? 90 : 
                 selectedTimeRange === '1y' ? 365 : 
                 Infinity;
    
    if (days === Infinity) return analytics.price_history;
    
    const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return analytics.price_history.filter(point => 
      new Date(point.timestamp) >= cutoffDate
    );
  }, [analytics.price_history, selectedTimeRange]);

  const chartData = useMemo(() => {
    return filteredData.map(point => ({
      ...point,
      value: point[selectedChartType === 'floor' ? 'floor_price' : 
                   selectedChartType === 'volume' ? 'volume' : 
                   selectedChartType === 'sales' ? 'sales' : 'average_price']
    }));
  }, [filteredData, selectedChartType]);

  const getChartStats = () => {
    if (chartData.length === 0) return { current: 0, change: 0, changePercent: 0 };
    
    const current = chartData[chartData.length - 1].value;
    const previous = chartData[0].value;
    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : 0;
    
    return { current, change, changePercent };
  };

  const formatValue = (value: number, type: ChartType) => {
    if (type === 'sales') return value.toLocaleString();
    return `${value.toFixed(2)} SOL`;
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - time.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return time.toLocaleDateString();
  };

  const { current, change, changePercent } = getChartStats();

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Chart Section */}
      <div className="bg-white dark:bg-opensea-dark-light rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        {/* Chart Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Price & Analytics
            </h2>
            <div className="flex items-center gap-4">
              <span className="text-3xl font-bold text-gray-900 dark:text-white">
                {formatValue(current, selectedChartType)}
              </span>
              <div className={`flex items-center gap-1 ${changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {changePercent >= 0 ? <ArrowTrendingUpIcon className="w-5 h-5" /> : <ArrowTrendingDownIcon className="w-5 h-5" />}
                <span className="font-semibold">
                  {changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%
                </span>
                <span className="text-opensea-gray">
                  ({selectedTimeRange})
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3">
            {/* Chart Type Selector */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              {chartTypes.map(type => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    onClick={() => setSelectedChartType(type.value as ChartType)}
                    className={`
                      flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200
                      ${selectedChartType === type.value
                        ? 'bg-white dark:bg-opensea-dark-light text-primary shadow-sm'
                        : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{type.label}</span>
                  </button>
                );
              })}
            </div>
            
            {/* Time Range Selector */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              {timeRanges.map(range => (
                <button
                  key={range.value}
                  onClick={() => setSelectedTimeRange(range.value as TimeRange)}
                  className={`
                    px-3 py-2 rounded-md text-sm font-medium transition-all duration-200
                    ${selectedTimeRange === range.value
                      ? 'bg-white dark:bg-opensea-dark-light text-primary shadow-sm'
                      : 'text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                    }
                  `}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Simple Chart Visualization */}
        <div className="h-64 bg-gray-50 dark:bg-gray-800 rounded-lg p-4 flex items-end justify-between">
          {chartData.slice(-20).map((point, index) => {
            const maxValue = Math.max(...chartData.map(p => p.value));
            const height = (point.value / maxValue) * 100;
            
            return (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ delay: index * 0.05 }}
                className="bg-primary rounded-t-sm flex-1 mx-px min-h-[4px] opacity-80 hover:opacity-100 transition-opacity"
                title={`${formatValue(point.value, selectedChartType)} on ${new Date(point.timestamp).toLocaleDateString()}`}
              />
            );
          })}
        </div>
      </div>

      {/* Analytics Tabs */}
      <div className="bg-white dark:bg-opensea-dark-light rounded-xl border border-gray-200 dark:border-gray-700">
        {/* Tab Headers */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex">
            {[
              { id: 'overview', label: 'Overview', icon: ChartBarIcon },
              { id: 'sales', label: 'Top Sales', icon: FireIcon },
              { id: 'holders', label: 'Top Holders', icon: UsersIcon },
              { id: 'traits', label: 'Traits', icon: EyeIcon }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`
                    flex items-center gap-2 px-6 py-4 font-medium transition-colors duration-200 border-b-2
                    ${activeTab === tab.id
                      ? 'border-primary text-primary'
                      : 'border-transparent text-opensea-gray hover:text-gray-900 dark:hover:text-white'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Volume Distribution */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Volume by Day
                </h3>
                <div className="space-y-3">
                  {analytics.volume_by_day.slice(-7).map((day, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm text-opensea-gray">
                        {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {day.volume.toFixed(2)} SOL
                        </div>
                        <div className="text-xs text-opensea-gray">
                          {day.sales} sales
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rarity Distribution */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Rarity Distribution
                </h3>
                <div className="space-y-3">
                  {Object.entries(analytics.rarity_distribution).map(([range, count]) => (
                    <div key={range} className="flex items-center justify-between">
                      <span className="text-sm text-opensea-gray">{range}</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Trends */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 md:col-span-2">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Price Trends
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {filteredData[filteredData.length - 1]?.floor_price.toFixed(2)} SOL
                    </div>
                    <div className="text-sm text-opensea-gray">Current Floor</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {filteredData[filteredData.length - 1]?.average_price.toFixed(2)} SOL
                    </div>
                    <div className="text-sm text-opensea-gray">Average Price</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sales' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Recent Top Sales
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 text-sm font-medium text-opensea-gray">Item</th>
                      <th className="text-left py-3 text-sm font-medium text-opensea-gray">Price</th>
                      <th className="text-left py-3 text-sm font-medium text-opensea-gray">From</th>
                      <th className="text-left py-3 text-sm font-medium text-opensea-gray">To</th>
                      <th className="text-left py-3 text-sm font-medium text-opensea-gray">Time</th>
                      <th className="text-left py-3 text-sm font-medium text-opensea-gray">Tx</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.top_sales.map((sale) => (
                      <tr key={sale.id} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={sale.nft_image}
                              alt={sale.nft_name}
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                            <span className="font-medium text-gray-900 dark:text-white">
                              {sale.nft_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-4">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {sale.price.toFixed(2)} SOL
                          </span>
                        </td>
                        <td className="py-4">
                          <span className="text-opensea-gray">
                            {formatAddress(sale.seller)}
                          </span>
                        </td>
                        <td className="py-4">
                          <span className="text-opensea-gray">
                            {formatAddress(sale.buyer)}
                          </span>
                        </td>
                        <td className="py-4">
                          <span className="text-opensea-gray">
                            {formatTimeAgo(sale.timestamp)}
                          </span>
                        </td>
                        <td className="py-4">
                          <a
                            href={`https://explorer.solana.com/tx/${sale.transaction_hash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:text-primary-600"
                          >
                            <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'holders' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Top Holders
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  {analytics.top_holders.slice(0, 5).map((holder, index) => (
                    <div key={holder.address} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-semibold">
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {holder.name || formatAddress(holder.address)}
                          </div>
                          <div className="text-sm text-opensea-gray">
                            {holder.percentage.toFixed(1)}% of supply
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {holder.items_owned} items
                        </div>
                        <div className="text-sm text-opensea-gray">
                          ~{holder.total_value.toFixed(2)} SOL
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-4">
                  {analytics.top_holders.slice(5, 10).map((holder, index) => (
                    <div key={holder.address} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-opensea-gray rounded-full flex items-center justify-center text-white font-semibold">
                          {index + 6}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {holder.name || formatAddress(holder.address)}
                          </div>
                          <div className="text-sm text-opensea-gray">
                            {holder.percentage.toFixed(1)}% of supply
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {holder.items_owned} items
                        </div>
                        <div className="text-sm text-opensea-gray">
                          ~{holder.total_value.toFixed(2)} SOL
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'traits' && (
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Trait Distribution
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(analytics.attribute_distribution).map(([traitType, values]) => (
                  <div key={traitType} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-4 capitalize">
                      {traitType.replace('_', ' ')}
                    </h4>
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {Object.entries(values)
                        .sort(([,a], [,b]) => b.count - a.count)
                        .slice(0, 10)
                        .map(([value, data]) => (
                        <div key={value} className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {value}
                            </div>
                            <div className="text-xs text-opensea-gray">
                              {data.count} items ({((data.count / Object.values(values).reduce((sum, v) => sum + v.count, 0)) * 100).toFixed(1)}%)
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.floor_price.toFixed(2)} SOL
                            </div>
                            <div className="text-xs text-opensea-gray">floor</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
