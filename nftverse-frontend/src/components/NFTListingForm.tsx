'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CurrencyDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  CalendarIcon,
  SparklesIcon,
  TagIcon,
  FireIcon
} from '@heroicons/react/24/outline';
import { formatDistanceToNow, addDays, addHours } from 'date-fns';

interface NFTListingData {
  id: string;
  name: string;
  image: string;
  collection?: {
    name: string;
    floor_price: number;
    royalty_percentage: number;
  };
  last_sale_price?: number;
  estimated_value?: number;
}

interface ListingFormData {
  type: 'fixed' | 'auction';
  price: string;
  starting_price?: string;
  reserve_price?: string;
  duration: string;
  end_date?: Date;
  quantity: number;
  include_fees: boolean;
  privacy: 'public' | 'private';
  specific_buyer?: string;
}

interface NFTListingFormProps {
  nft: NFTListingData;
  onSubmit: (data: ListingFormData) => Promise<void>;
  onCancel: () => void;
  className?: string;
  isLoading?: boolean;
}

export default function NFTListingForm({
  nft,
  onSubmit,
  onCancel,
  className = '',
  isLoading = false
}: NFTListingFormProps) {
  const [formData, setFormData] = useState<ListingFormData>({
    type: 'fixed',
    price: '',
    duration: '7',
    quantity: 1,
    include_fees: true,
    privacy: 'public'
  });

  const [errors, setErrors] = useState<Partial<ListingFormData>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [priceInUSD, setPriceInUSD] = useState(0);
  const [totalFees, setTotalFees] = useState(0);
  const [netReceive, setNetReceive] = useState(0);

  // Mock SOL to USD rate (in real app, fetch from API)
  const solToUSD = 150;
  const platformFee = 2.5; // 2.5%
  const royaltyFee = nft.collection?.royalty_percentage || 0;

  useEffect(() => {
    const price = parseFloat(formData.price) || 0;
    setPriceInUSD(price * solToUSD);
    
    const fees = price * (platformFee + royaltyFee) / 100;
    setTotalFees(fees);
    setNetReceive(price - fees);
  }, [formData.price, platformFee, royaltyFee, solToUSD]);

  useEffect(() => {
    if (formData.duration && formData.type === 'auction') {
      const days = parseInt(formData.duration);
      const endDate = addDays(new Date(), days);
      setFormData(prev => ({ ...prev, end_date: endDate }));
    }
  }, [formData.duration, formData.type]);

  const validateForm = (): boolean => {
    const newErrors: Partial<ListingFormData> = {};

    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = 'Price must be greater than 0';
    }

    if (formData.type === 'auction') {
      if (formData.starting_price && parseFloat(formData.starting_price) <= 0) {
        newErrors.starting_price = 'Starting price must be greater than 0';
      }
      if (formData.reserve_price && parseFloat(formData.reserve_price) <= 0) {
        newErrors.reserve_price = 'Reserve price must be greater than 0';
      }
      if (formData.starting_price && formData.reserve_price) {
        const start = parseFloat(formData.starting_price);
        const reserve = parseFloat(formData.reserve_price);
        if (reserve < start) {
          newErrors.reserve_price = 'Reserve price must be higher than starting price';
        }
      }
    }

    if (formData.privacy === 'private' && !formData.specific_buyer) {
      newErrors.specific_buyer = 'Buyer address is required for private listings';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Listing failed:', error);
    }
  };

  const getRecommendedPrice = () => {
    if (nft.collection?.floor_price) {
      return nft.collection.floor_price;
    }
    if (nft.last_sale_price) {
      return nft.last_sale_price * 1.1; // 10% above last sale
    }
    if (nft.estimated_value) {
      return nft.estimated_value;
    }
    return 1;
  };

  const durationOptions = [
    { value: '1', label: '1 day' },
    { value: '3', label: '3 days' },
    { value: '7', label: '1 week' },
    { value: '14', label: '2 weeks' },
    { value: '30', label: '1 month' },
    { value: 'custom', label: 'Custom' }
  ];

  return (
    <div className={`max-w-2xl mx-auto ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-opensea-dark-light rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            List NFT for Sale
          </h2>
          <p className="text-opensea-gray mt-1">
            Choose how you'd like to sell your item
          </p>
        </div>

        {/* NFT Preview */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center space-x-4">
            <Image
              src={nft.image}
              alt={nft.name}
              width={80}
              height={80}
              className="rounded-xl object-cover"
            />
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {nft.name}
              </h3>
              {nft.collection && (
                <p className="text-sm text-opensea-gray">
                  {nft.collection.name}
                </p>
              )}
              <div className="flex items-center gap-4 mt-1 text-sm text-opensea-gray">
                {nft.collection?.floor_price && (
                  <span>Floor: {nft.collection.floor_price.toFixed(2)} SOL</span>
                )}
                {nft.last_sale_price && (
                  <span>Last sale: {nft.last_sale_price.toFixed(2)} SOL</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Listing Type */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
              Choose Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFormData(prev => ({ ...prev, type: 'fixed' }))}
                className={`
                  p-4 rounded-xl border-2 transition-all duration-200 text-left
                  ${formData.type === 'fixed'
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }
                `}
              >
                <div className="flex items-center space-x-3">
                  <TagIcon className={`w-6 h-6 ${formData.type === 'fixed' ? 'text-primary' : 'text-opensea-gray'}`} />
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">Fixed Price</div>
                    <div className="text-sm text-opensea-gray">Sell at a fixed price</div>
                  </div>
                </div>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFormData(prev => ({ ...prev, type: 'auction' }))}
                className={`
                  p-4 rounded-xl border-2 transition-all duration-200 text-left
                  ${formData.type === 'auction'
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }
                `}
              >
                <div className="flex items-center space-x-3">
                  <FireIcon className={`w-6 h-6 ${formData.type === 'auction' ? 'text-primary' : 'text-opensea-gray'}`} />
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">Timed Auction</div>
                    <div className="text-sm text-opensea-gray">Auction to highest bidder</div>
                  </div>
                </div>
              </motion.button>
            </div>
          </div>

          {/* Price Fields */}
          <div className="space-y-4">
            {formData.type === 'fixed' ? (
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Price
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <CurrencyDollarIcon className="h-5 w-5 text-opensea-gray" />
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0.00"
                    className={`
                      block w-full pl-10 pr-16 py-3 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary
                      ${errors.price 
                        ? 'border-red-300 dark:border-red-600' 
                        : 'border-gray-300 dark:border-gray-600'
                      }
                      bg-white dark:bg-opensea-dark-light text-gray-900 dark:text-white
                    `}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-opensea-gray text-sm">SOL</span>
                  </div>
                </div>
                {errors.price && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.price}</p>
                )}
                {priceInUSD > 0 && (
                  <p className="mt-1 text-sm text-opensea-gray">
                    ≈ ${priceInUSD.toFixed(2)} USD
                  </p>
                )}
                
                {/* Price Suggestion */}
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, price: getRecommendedPrice().toString() }))}
                    className="text-sm text-primary hover:text-primary-600 font-medium"
                  >
                    Use suggested price: {getRecommendedPrice().toFixed(2)} SOL
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Starting Price */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Starting Price
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <CurrencyDollarIcon className="h-5 w-5 text-opensea-gray" />
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.starting_price || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, starting_price: e.target.value }))}
                      placeholder="0.00"
                      className={`
                        block w-full pl-10 pr-16 py-3 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary
                        ${errors.starting_price 
                          ? 'border-red-300 dark:border-red-600' 
                          : 'border-gray-300 dark:border-gray-600'
                        }
                        bg-white dark:bg-opensea-dark-light text-gray-900 dark:text-white
                      `}
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <span className="text-opensea-gray text-sm">SOL</span>
                    </div>
                  </div>
                  {errors.starting_price && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.starting_price}</p>
                  )}
                </div>

                {/* Reserve Price */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Reserve Price (Optional)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <CurrencyDollarIcon className="h-5 w-5 text-opensea-gray" />
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.reserve_price || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, reserve_price: e.target.value }))}
                      placeholder="0.00"
                      className={`
                        block w-full pl-10 pr-16 py-3 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary
                        ${errors.reserve_price 
                          ? 'border-red-300 dark:border-red-600' 
                          : 'border-gray-300 dark:border-gray-600'
                        }
                        bg-white dark:bg-opensea-dark-light text-gray-900 dark:text-white
                      `}
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <span className="text-opensea-gray text-sm">SOL</span>
                    </div>
                  </div>
                  {errors.reserve_price && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.reserve_price}</p>
                  )}
                  <p className="mt-1 text-sm text-opensea-gray">
                    Minimum price to accept. Hidden from bidders.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Duration (for auctions and fixed listings) */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              {formData.type === 'auction' ? 'Auction Duration' : 'Listing Duration'}
            </label>
            <select
              value={formData.duration}
              onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
              className="block w-full py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-opensea-dark-light text-gray-900 dark:text-white"
            >
              {durationOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {formData.end_date && (
              <p className="mt-1 text-sm text-opensea-gray">
                Ends {formatDistanceToNow(formData.end_date, { addSuffix: true })}
              </p>
            )}
          </div>

          {/* Fee Breakdown */}
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
              Fee Breakdown
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-opensea-gray">Listing Price</span>
                <span className="text-gray-900 dark:text-white">
                  {formData.price || '0'} SOL
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-opensea-gray">Platform Fee ({platformFee}%)</span>
                <span className="text-gray-900 dark:text-white">
                  {((parseFloat(formData.price) || 0) * platformFee / 100).toFixed(4)} SOL
                </span>
              </div>
              {royaltyFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-opensea-gray">Creator Royalty ({royaltyFee}%)</span>
                  <span className="text-gray-900 dark:text-white">
                    {((parseFloat(formData.price) || 0) * royaltyFee / 100).toFixed(4)} SOL
                  </span>
                </div>
              )}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
                <div className="flex justify-between font-semibold">
                  <span className="text-gray-900 dark:text-white">You'll receive</span>
                  <span className="text-green-600 dark:text-green-400">
                    {netReceive.toFixed(4)} SOL
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Advanced Options */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-primary hover:text-primary-600 font-medium"
            >
              <SparklesIcon className="w-5 h-5" />
              <span>Advanced Options</span>
            </button>

            <AnimatePresence>
              {showAdvanced && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 space-y-4 overflow-hidden"
                >
                  {/* Privacy Settings */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                      Privacy
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, privacy: 'public' }))}
                        className={`
                          p-3 rounded-lg border text-left transition-all duration-200
                          ${formData.privacy === 'public'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-gray-200 dark:border-gray-700 text-opensea-gray hover:border-gray-300'
                          }
                        `}
                      >
                        <div className="font-medium">Public</div>
                        <div className="text-xs">Anyone can buy</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, privacy: 'private' }))}
                        className={`
                          p-3 rounded-lg border text-left transition-all duration-200
                          ${formData.privacy === 'private'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-gray-200 dark:border-gray-700 text-opensea-gray hover:border-gray-300'
                          }
                        `}
                      >
                        <div className="font-medium">Private</div>
                        <div className="text-xs">Specific buyer only</div>
                      </button>
                    </div>
                  </div>

                  {/* Specific Buyer */}
                  {formData.privacy === 'private' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                        Buyer Address
                      </label>
                      <input
                        type="text"
                        value={formData.specific_buyer || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, specific_buyer: e.target.value }))}
                        placeholder="Enter wallet address"
                        className={`
                          block w-full py-3 px-4 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary
                          ${errors.specific_buyer 
                            ? 'border-red-300 dark:border-red-600' 
                            : 'border-gray-300 dark:border-gray-600'
                          }
                          bg-white dark:bg-opensea-dark-light text-gray-900 dark:text-white
                        `}
                      />
                      {errors.specific_buyer && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.specific_buyer}</p>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Warning Messages */}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-medium text-yellow-800 dark:text-yellow-200 mb-1">
                  Important Information
                </div>
                <ul className="text-yellow-700 dark:text-yellow-300 space-y-1">
                  <li>• You'll be charged a gas fee to list this item</li>
                  <li>• Listings cannot be edited once created</li>
                  <li>• {formData.type === 'auction' ? 'Auctions' : 'Listings'} can be canceled before any {formData.type === 'auction' ? 'bids' : 'purchases'}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-6">
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="flex-1 py-3 px-6 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <motion.button
              type="submit"
              disabled={isLoading || !formData.price}
              whileHover={{ scale: isLoading ? 1 : 1.02 }}
              whileTap={{ scale: isLoading ? 1 : 0.98 }}
              className="flex-1 py-3 px-6 bg-primary hover:bg-primary-600 text-white rounded-xl font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Creating Listing...</span>
                </>
              ) : (
                <>
                  <CheckCircleIcon className="w-5 h-5" />
                  <span>
                    {formData.type === 'auction' ? 'Start Auction' : 'List for Sale'}
                  </span>
                </>
              )}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
