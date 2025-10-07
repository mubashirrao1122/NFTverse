'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CurrencyDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  CalendarIcon,
  HandRaisedIcon,
  ArrowTopRightOnSquareIcon,
  EyeIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import { formatDistanceToNow, addDays } from 'date-fns';

interface Offer {
  id: string;
  from: {
    address: string;
    name?: string;
    verified?: boolean;
    avatar?: string;
  };
  amount: number;
  currency: 'SOL';
  expiry_date: string;
  created_at: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired' | 'cancelled';
  transaction_hash?: string;
  floor_difference?: number; // percentage difference from floor price
}

interface NFTOfferData {
  id: string;
  name: string;
  image: string;
  collection?: {
    name: string;
    floor_price: number;
  };
  owner: {
    address: string;
    name?: string;
  };
  offers: Offer[];
  highest_offer?: number;
  total_offers: number;
}

interface OfferManagementProps {
  nft: NFTOfferData;
  currentUserAddress?: string;
  isOwner?: boolean;
  onMakeOffer: (amount: number, expiry: Date) => Promise<void>;
  onAcceptOffer: (offerId: string) => Promise<void>;
  onRejectOffer: (offerId: string) => Promise<void>;
  onCancelOffer: (offerId: string) => Promise<void>;
  className?: string;
  isLoading?: boolean;
}

interface OfferFormData {
  amount: string;
  expiry_days: string;
}

export default function OfferManagement({
  nft,
  currentUserAddress,
  isOwner = false,
  onMakeOffer,
  onAcceptOffer,
  onRejectOffer,
  onCancelOffer,
  className = '',
  isLoading = false
}: OfferManagementProps) {
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [showOfferHistory, setShowOfferHistory] = useState(false);
  const [formData, setFormData] = useState<OfferFormData>({
    amount: '',
    expiry_days: '7'
  });
  const [errors, setErrors] = useState<Partial<OfferFormData>>({});
  const [isSubmittingOffer, setIsSubmittingOffer] = useState(false);
  const [processingOfferId, setProcessingOfferId] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: Partial<OfferFormData> = {};

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    }

    const amount = parseFloat(formData.amount);
    if (nft.collection?.floor_price && amount > nft.collection.floor_price * 2) {
      newErrors.amount = 'Offer seems unusually high. Please verify the amount.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmittingOffer(true);
    try {
      const expiryDate = addDays(new Date(), parseInt(formData.expiry_days));
      await onMakeOffer(parseFloat(formData.amount), expiryDate);
      setFormData({ amount: '', expiry_days: '7' });
      setShowOfferForm(false);
    } catch (error) {
      console.error('Failed to make offer:', error);
    } finally {
      setIsSubmittingOffer(false);
    }
  };

  const handleAcceptOffer = async (offerId: string) => {
    setProcessingOfferId(offerId);
    try {
      await onAcceptOffer(offerId);
    } catch (error) {
      console.error('Failed to accept offer:', error);
    } finally {
      setProcessingOfferId(null);
    }
  };

  const handleRejectOffer = async (offerId: string) => {
    setProcessingOfferId(offerId);
    try {
      await onRejectOffer(offerId);
    } catch (error) {
      console.error('Failed to reject offer:', error);
    } finally {
      setProcessingOfferId(null);
    }
  };

  const handleCancelOffer = async (offerId: string) => {
    setProcessingOfferId(offerId);
    try {
      await onCancelOffer(offerId);
    } catch (error) {
      console.error('Failed to cancel offer:', error);
    } finally {
      setProcessingOfferId(null);
    }
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getOfferStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
      case 'accepted':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'rejected':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'expired':
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
      case 'cancelled':
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const getFloorDifferenceText = (offer: Offer) => {
    if (!nft.collection?.floor_price || !offer.floor_difference) return null;
    
    const isAbove = offer.floor_difference > 0;
    const percentage = Math.abs(offer.floor_difference);
    
    return {
      text: `${percentage.toFixed(1)}% ${isAbove ? 'above' : 'below'} floor`,
      color: isAbove ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
    };
  };

  const sortedOffers = [...nft.offers].sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (a.status !== 'pending' && b.status === 'pending') return 1;
    return b.amount - a.amount;
  });

  const activeOffers = sortedOffers.filter(offer => offer.status === 'pending');
  const userOffer = currentUserAddress ? 
    sortedOffers.find(offer => offer.from.address === currentUserAddress && offer.status === 'pending') : 
    null;

  const expiryOptions = [
    { value: '1', label: '1 day' },
    { value: '3', label: '3 days' },
    { value: '7', label: '1 week' },
    { value: '14', label: '2 weeks' },
    { value: '30', label: '1 month' }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Offers
          </h2>
          <p className="text-opensea-gray mt-1">
            {nft.total_offers} offer{nft.total_offers !== 1 ? 's' : ''}
            {nft.highest_offer && (
              <span className="ml-2">
                • Highest: {formatPrice(nft.highest_offer)} SOL
              </span>
            )}
          </p>
        </div>

        {/* Make Offer Button */}
        {currentUserAddress && !isOwner && !userOffer && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowOfferForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200"
          >
            <HandRaisedIcon className="w-5 h-5" />
            <span>Make Offer</span>
          </motion.button>
        )}
      </div>

      {/* User's Current Offer */}
      {userOffer && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-blue-900 dark:text-blue-100">
                Your Offer
              </div>
              <div className="text-blue-700 dark:text-blue-300">
                {formatPrice(userOffer.amount)} SOL
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">
                Expires {formatDistanceToNow(new Date(userOffer.expiry_date), { addSuffix: true })}
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleCancelOffer(userOffer.id)}
              disabled={processingOfferId === userOffer.id}
              className="px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors duration-200 disabled:opacity-50"
            >
              {processingOfferId === userOffer.id ? 'Cancelling...' : 'Cancel'}
            </motion.button>
          </div>
        </div>
      )}

      {/* Make Offer Form */}
      <AnimatePresence>
        {showOfferForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-6 overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Make an Offer
              </h3>
              <button
                onClick={() => setShowOfferForm(false)}
                className="p-1 text-opensea-gray hover:text-gray-900 dark:hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* NFT Summary */}
            <div className="flex items-center space-x-3 mb-6 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <Image
                src={nft.image}
                alt={nft.name}
                width={48}
                height={48}
                className="rounded-lg object-cover"
              />
              <div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {nft.name}
                </div>
                {nft.collection && (
                  <div className="text-sm text-opensea-gray">
                    {nft.collection.name}
                    {nft.collection.floor_price && (
                      <span className="ml-2">
                        Floor: {formatPrice(nft.collection.floor_price)} SOL
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmitOffer} className="space-y-4">
              {/* Offer Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Offer Amount
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <CurrencyDollarIcon className="h-5 w-5 text-opensea-gray" />
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    placeholder="0.00"
                    className={`
                      block w-full pl-10 pr-16 py-3 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary
                      ${errors.amount 
                        ? 'border-red-300 dark:border-red-600' 
                        : 'border-gray-300 dark:border-gray-600'
                      }
                      bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                    `}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-opensea-gray text-sm">SOL</span>
                  </div>
                </div>
                {errors.amount && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.amount}</p>
                )}
                {formData.amount && nft.collection?.floor_price && (
                  <p className="mt-1 text-sm text-opensea-gray">
                    {parseFloat(formData.amount) > nft.collection.floor_price ? (
                      <span className="text-green-600 dark:text-green-400">
                        {(((parseFloat(formData.amount) - nft.collection.floor_price) / nft.collection.floor_price) * 100).toFixed(1)}% above floor
                      </span>
                    ) : (
                      <span className="text-red-600 dark:text-red-400">
                        {(((nft.collection.floor_price - parseFloat(formData.amount)) / nft.collection.floor_price) * 100).toFixed(1)}% below floor
                      </span>
                    )}
                  </p>
                )}
              </div>

              {/* Expiry */}
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Offer Expiry
                </label>
                <select
                  value={formData.expiry_days}
                  onChange={(e) => setFormData(prev => ({ ...prev, expiry_days: e.target.value }))}
                  className="block w-full py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {expiryOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Warning */}
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-yellow-700 dark:text-yellow-300">
                    <div className="font-medium mb-1">Offer Guidelines</div>
                    <ul className="space-y-1">
                      <li>• Your offer will be binding if accepted</li>
                      <li>• You'll be charged a small fee to place the offer</li>
                      <li>• Offers can be cancelled before acceptance</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowOfferForm(false)}
                  className="flex-1 py-3 px-4 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  disabled={isSubmittingOffer || !formData.amount}
                  whileHover={{ scale: isSubmittingOffer ? 1 : 1.02 }}
                  whileTap={{ scale: isSubmittingOffer ? 1 : 0.98 }}
                  className="flex-1 py-3 px-4 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmittingOffer ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Making Offer...</span>
                    </>
                  ) : (
                    <>
                      <HandRaisedIcon className="w-5 h-5" />
                      <span>Make Offer</span>
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Offers List */}
      {activeOffers.length > 0 && (
        <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Active Offers ({activeOffers.length})
              </h3>
              {isOwner && (
                <span className="text-sm text-opensea-gray">
                  Click to accept or reject
                </span>
              )}
            </div>
          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {activeOffers.slice(0, showOfferHistory ? activeOffers.length : 5).map((offer) => {
              const floorDiff = getFloorDifferenceText(offer);
              const isExpired = new Date(offer.expiry_date) < new Date();
              
              return (
                <div key={offer.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {offer.from.avatar && (
                        <Image
                          src={offer.from.avatar}
                          alt="Offerer"
                          width={40}
                          height={40}
                          className="rounded-full"
                        />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/profile/${offer.from.address}`}
                            className="font-medium text-primary hover:text-primary-600"
                          >
                            {offer.from.name || formatAddress(offer.from.address)}
                          </Link>
                          <span className={`text-xs px-2 py-1 rounded-full ${getOfferStatusColor(offer.status)}`}>
                            {offer.status}
                          </span>
                        </div>
                        <div className="text-sm text-opensea-gray">
                          {formatDistanceToNow(new Date(offer.created_at), { addSuffix: true })}
                          {isExpired && (
                            <span className="ml-2 text-red-500">• Expired</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {formatPrice(offer.amount)} SOL
                        </div>
                        {floorDiff && (
                          <div className={`text-sm ${floorDiff.color}`}>
                            {floorDiff.text}
                          </div>
                        )}
                        <div className="text-sm text-opensea-gray">
                          Expires {formatDistanceToNow(new Date(offer.expiry_date), { addSuffix: true })}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {isOwner && offer.status === 'pending' && !isExpired && (
                        <div className="flex space-x-2">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleAcceptOffer(offer.id)}
                            disabled={processingOfferId === offer.id}
                            className="px-3 py-2 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg transition-colors duration-200 disabled:opacity-50"
                          >
                            {processingOfferId === offer.id ? 'Processing...' : 'Accept'}
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleRejectOffer(offer.id)}
                            disabled={processingOfferId === offer.id}
                            className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition-colors duration-200 disabled:opacity-50"
                          >
                            Reject
                          </motion.button>
                        </div>
                      )}

                      {offer.transaction_hash && (
                        <a
                          href={`https://explorer.solana.com/tx/${offer.transaction_hash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:text-primary-600"
                        >
                          <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Show More Button */}
          {activeOffers.length > 5 && (
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setShowOfferHistory(!showOfferHistory)}
                className="flex items-center justify-center w-full gap-2 text-primary hover:text-primary-600 font-medium"
              >
                <span>{showOfferHistory ? 'Show Less' : `Show All ${activeOffers.length} Offers`}</span>
                {showOfferHistory ? (
                  <ChevronUpIcon className="w-4 h-4" />
                ) : (
                  <ChevronDownIcon className="w-4 h-4" />
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* No Offers State */}
      {nft.total_offers === 0 && (
        <div className="bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl p-12 text-center">
          <HandRaisedIcon className="w-12 h-12 text-opensea-gray mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No offers yet
          </h3>
          <p className="text-opensea-gray mb-6">
            Be the first to make an offer on this NFT
          </p>
          {currentUserAddress && !isOwner && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowOfferForm(true)}
              className="px-6 py-3 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200"
            >
              Make First Offer
            </motion.button>
          )}
        </div>
      )}
    </div>
  );
}