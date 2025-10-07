'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { NFTData } from './NFTCard';
import toast from 'react-hot-toast';
import axios from 'axios';

const listingSchema = z.object({
  nftId: z.string().min(1, 'Please select an NFT'),
  listingType: z.enum(['fixed', 'auction'], {
    required_error: 'Please select a listing type',
  }),
  price: z.number().min(0.001, 'Price must be at least 0.001 SOL'),
  duration: z.number().min(1, 'Duration must be at least 1 hour').max(720, 'Duration cannot exceed 30 days'),
  reservePrice: z.number().optional(),
  buyNowPrice: z.number().optional(),
});

type ListingFormData = z.infer<typeof listingSchema>;

interface ListingFormProps {
  userNFTs: NFTData[];
  onSuccess?: (listingId: string) => void;
  onCancel?: () => void;
  className?: string;
}

interface TransactionFees {
  networkFee: number;
  marketplaceFee: number;
  royaltyFee: number;
  totalFee: number;
}

export default function ListingForm({ userNFTs, onSuccess, onCancel, className = '' }: ListingFormProps) {
  const { connection } = useConnection();
  const { publicKey, signTransaction } = useWallet();
  const [selectedNFT, setSelectedNFT] = useState<NFTData | null>(null);
  const [fees, setFees] = useState<TransactionFees | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [estimatingFees, setEstimatingFees] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      listingType: 'fixed',
      duration: 168, // 7 days in hours
    },
  });

  const watchedValues = watch();
  const selectedNFTId = watch('nftId');
  const listingType = watch('listingType');
  const price = watch('price');

  // Update selected NFT when form value changes
  useEffect(() => {
    const nft = userNFTs.find(n => n.id === selectedNFTId);
    setSelectedNFT(nft || null);
  }, [selectedNFTId, userNFTs]);

  // Estimate transaction fees
  const estimateFees = async () => {
    if (!connection || !publicKey || !price) return;

    setEstimatingFees(true);
    try {
      // Get recent blockhash for fee estimation
      const { blockhash } = await connection.getRecentBlockhash();
      
      // Create a mock transaction to estimate fees
      const transaction = new Transaction({
        recentBlockhash: blockhash,
        feePayer: publicKey,
      });

      // Add a simple instruction for fee estimation
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports: 0,
        })
      );

      // Calculate fees
      const feeResponse = await connection.getFeeForMessage(transaction.compileMessage());
      const networkFeeValue = Number(feeResponse || 5000);
      const marketplaceFee = price * 0.025; // 2.5% marketplace fee
      const royaltyFee = selectedNFT?.collection ? price * 0.05 : 0; // 5% royalty if collection has royalties
      
      const fees: TransactionFees = {
        networkFee: networkFeeValue / LAMPORTS_PER_SOL,
        marketplaceFee,
        royaltyFee,
        totalFee: (networkFeeValue / LAMPORTS_PER_SOL) + marketplaceFee + royaltyFee,
      };

      setFees(fees);
    } catch (error) {
      console.error('Error estimating fees:', error);
      // Fallback fees if estimation fails
      setFees({
        networkFee: 0.005,
        marketplaceFee: price * 0.025,
        royaltyFee: selectedNFT?.collection ? price * 0.05 : 0,
        totalFee: 0.005 + (price * 0.025) + (selectedNFT?.collection ? price * 0.05 : 0),
      });
    } finally {
      setEstimatingFees(false);
    }
  };

  // Estimate fees when price or NFT changes
  useEffect(() => {
    if (price && selectedNFT && publicKey) {
      estimateFees();
    }
  }, [price, selectedNFT, publicKey]);

  const onSubmit = async (data: ListingFormData) => {
    if (!publicKey || !signTransaction || !selectedNFT) {
      toast.error('Please connect your wallet');
      return;
    }

    setIsSubmitting(true);
    try {
      // Create listing transaction
      const { blockhash } = await connection.getRecentBlockhash();
      const transaction = new Transaction({
        recentBlockhash: blockhash,
        feePayer: publicKey,
      });

      // Add listing instructions (this would be marketplace-specific)
      // For demo purposes, we'll just add a memo instruction
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports: 0,
        })
      );

      // Sign transaction
      const signedTransaction = await signTransaction(transaction);

      // Submit to blockchain and backend
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      await connection.confirmTransaction(signature);

      // Submit listing to backend
      const listingData = {
        nftId: data.nftId,
        nftMint: selectedNFT.mint,
        seller: publicKey.toString(),
        listingType: data.listingType,
        price: data.price,
        duration: data.duration,
        reservePrice: data.reservePrice,
        buyNowPrice: data.buyNowPrice,
        signature,
        fees,
      };

      // Mock API call - replace with actual endpoint
      // const response = await axios.post('/api/listings', listingData);
      
      // Mock response
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockListingId = `listing-${Date.now()}`;

      toast.success('NFT listed successfully!');
      onSuccess?.(mockListingId);
      reset();

    } catch (error) {
      console.error('Error creating listing:', error);
      toast.error('Failed to create listing');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDuration = (hours: number) => {
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''}`;
    const days = Math.floor(hours / 24);
    return `${days} day${days !== 1 ? 's' : ''}`;
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 ${className}`}>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        List NFT for Sale
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* NFT Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select NFT
          </label>
          <select
            {...register('nftId')}
            className="
              w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
              bg-white dark:bg-gray-700 text-gray-900 dark:text-white
              focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
            "
          >
            <option value="">Choose an NFT to list</option>
            {userNFTs.filter(nft => nft.status === 'not-for-sale').map((nft) => (
              <option key={nft.id} value={nft.id}>
                {nft.name}
              </option>
            ))}
          </select>
          {errors.nftId && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              {errors.nftId.message}
            </p>
          )}
        </div>

        {/* Selected NFT Preview */}
        {selectedNFT && (
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="flex items-center gap-4">
              <img
                src={selectedNFT.image}
                alt={selectedNFT.name}
                className="w-16 h-16 rounded-lg object-cover"
              />
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">
                  {selectedNFT.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedNFT.collection?.name}
                </p>
                {selectedNFT.rarity && (
                  <p className="text-sm text-purple-600 dark:text-purple-400">
                    Rank #{selectedNFT.rarity.rank}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Listing Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Listing Type
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="flex items-center p-3 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
              <input
                type="radio"
                value="fixed"
                {...register('listingType')}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500"
              />
              <div className="ml-3">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  Fixed Price
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Set a fixed price for immediate sale
                </div>
              </div>
            </label>

            <label className="flex items-center p-3 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
              <input
                type="radio"
                value="auction"
                {...register('listingType')}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500"
              />
              <div className="ml-3">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  Auction
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Let buyers bid on your NFT
                </div>
              </div>
            </label>
          </div>
          {errors.listingType && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              {errors.listingType.message}
            </p>
          )}
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {listingType === 'auction' ? 'Starting Price (SOL)' : 'Price (SOL)'}
          </label>
          <input
            type="number"
            step="0.001"
            placeholder="0.000"
            {...register('price', { valueAsNumber: true })}
            className="
              w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
              bg-white dark:bg-gray-700 text-gray-900 dark:text-white
              focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
            "
          />
          {errors.price && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              {errors.price.message}
            </p>
          )}
        </div>

        {/* Auction-specific fields */}
        {listingType === 'auction' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Reserve Price (SOL) - Optional
              </label>
              <input
                type="number"
                step="0.001"
                placeholder="Minimum price to accept"
                {...register('reservePrice', { valueAsNumber: true })}
                className="
                  w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                "
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Buy Now Price (SOL) - Optional
              </label>
              <input
                type="number"
                step="0.001"
                placeholder="Price for immediate purchase"
                {...register('buyNowPrice', { valueAsNumber: true })}
                className="
                  w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                "
              />
            </div>
          </>
        )}

        {/* Duration */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Duration: {formatDuration(watchedValues.duration || 168)}
          </label>
          <input
            type="range"
            min="1"
            max="720"
            step="1"
            {...register('duration', { valueAsNumber: true })}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
          />
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
            <span>1 hour</span>
            <span>30 days</span>
          </div>
          {errors.duration && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              {errors.duration.message}
            </p>
          )}
        </div>

        {/* Fee Breakdown */}
        {fees && (
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="font-medium text-gray-900 dark:text-white mb-3">
              Fee Breakdown
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Network Fee:</span>
                <span className="text-gray-900 dark:text-white">
                  {fees.networkFee.toFixed(6)} SOL
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Marketplace Fee (2.5%):</span>
                <span className="text-gray-900 dark:text-white">
                  {fees.marketplaceFee.toFixed(4)} SOL
                </span>
              </div>
              {fees.royaltyFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Creator Royalty (5%):</span>
                  <span className="text-gray-900 dark:text-white">
                    {fees.royaltyFee.toFixed(4)} SOL
                  </span>
                </div>
              )}
              <div className="border-t border-gray-300 dark:border-gray-600 pt-2 mt-2">
                <div className="flex justify-between font-medium">
                  <span className="text-gray-900 dark:text-white">Total Fees:</span>
                  <span className="text-gray-900 dark:text-white">
                    {fees.totalFee.toFixed(4)} SOL
                  </span>
                </div>
              </div>
            </div>
            {estimatingFees && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Updating fees...
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="
                flex-1 px-6 py-3 border border-gray-300 dark:border-gray-600 
                text-gray-700 dark:text-gray-300 font-medium rounded-lg
                hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors
              "
            >
              Cancel
            </button>
          )}
          
          <button
            type="submit"
            disabled={isSubmitting || !publicKey}
            className="
              flex-1 px-6 py-3 bg-primary-600 hover:bg-primary-700 
              disabled:bg-gray-400 text-white font-medium rounded-lg
              transition-colors flex items-center justify-center gap-2
            "
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Creating Listing...
              </>
            ) : (
              `List for ${price ? `${price} SOL` : 'Sale'}`
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
