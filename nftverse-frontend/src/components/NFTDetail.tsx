'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  HeartIcon,
  ShareIcon,
  EllipsisHorizontalIcon,
  EyeIcon,
  CheckBadgeIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ArrowTopRightOnSquareIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassPlusIcon,
  PlayIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ArrowsPointingOutIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { formatDistanceToNow } from 'date-fns';

interface NFTAttribute {
  trait_type: string;
  value: string | number;
  display_type?: string;
  max_value?: number;
  rarity_percentage?: number;
}

interface NFTDetailData {
  id: string;
  mint_address: string;
  token_id: string;
  name: string;
  description: string;
  image: string;
  animation_url?: string;
  external_url?: string;
  attributes: NFTAttribute[];
  collection?: {
    id: string;
    name: string;
    symbol: string;
    verified: boolean;
    floor_price: number;
    total_supply: number;
    image: string;
  };
  creator: {
    address: string;
    name?: string;
    verified: boolean;
    avatar?: string;
  };
  owner: {
    address: string;
    name?: string;
    verified: boolean;
    avatar?: string;
  };
  price?: {
    amount: number;
    currency: 'SOL';
    usd_value?: number;
  };
  last_sale?: {
    amount: number;
    currency: 'SOL';
    date: string;
    from: string;
    to: string;
    transaction_hash: string;
  };
  rarity?: {
    rank: number;
    score: number;
    total_supply: number;
  };
  status: 'listed' | 'auction' | 'not-for-sale';
  auction_end_time?: string;
  highest_bid?: {
    amount: number;
    bidder: string;
    date: string;
  };
  likes: number;
  views: number;
  is_liked: boolean;
  royalty_percentage: number;
  blockchain: 'solana' | 'ethereum' | 'polygon';
  contract_address: string;
  metadata_uri: string;
  created_at: string;
  updated_at: string;
}

interface NFTDetailProps {
  nft: NFTDetailData;
  onLike?: (nftId: string) => void;
  onUnlike?: (nftId: string) => void;
  onMakeOffer?: (nftId: string, amount: number) => void;
  onBuyNow?: (nftId: string) => void;
  onPlaceBid?: (nftId: string, amount: number) => void;
  className?: string;
}

export default function NFTDetail({
  nft,
  onLike,
  onUnlike,
  onMakeOffer,
  onBuyNow,
  onPlaceBid,
  className = ''
}: NFTDetailProps) {
  const [isLiked, setIsLiked] = useState(nft.is_liked);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Get all media URLs (main image + animation if available)
  const mediaUrls = [
    nft.image,
    ...(nft.animation_url ? [nft.animation_url] : [])
  ];

  const handleLike = () => {
    if (isLiked) {
      onUnlike?.(nft.id);
      setIsLiked(false);
    } else {
      onLike?.(nft.id);
      setIsLiked(true);
    }
  };

  const handleShare = (platform?: string) => {
    const url = `${window.location.origin}/nfts/${nft.id}`;
    const text = `Check out ${nft.name} on NFTVerse`;

    if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      setShowShareMenu(false);
    } else if (navigator.share) {
      navigator.share({ title: nft.name, text, url });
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

  const timeUntilAuctionEnd = nft.auction_end_time 
    ? formatDistanceToNow(new Date(nft.auction_end_time), { addSuffix: true })
    : null;

  const isVideo = (url: string) => {
    return url.includes('.mp4') || url.includes('.webm') || url.includes('.mov');
  };

  const isAudio = (url: string) => {
    return url.includes('.mp3') || url.includes('.wav') || url.includes('.ogg');
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % mediaUrls.length);
  };

  const previousImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + mediaUrls.length) % mediaUrls.length);
  };

  const currentMedia = mediaUrls[currentImageIndex];

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${className}`}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Left Side - Media */}
        <div className="space-y-4">
          {/* Main Media Display */}
          <div className="relative bg-gray-100 dark:bg-gray-800 rounded-2xl overflow-hidden aspect-square">
            {isVideo(currentMedia) ? (
              <video
                className="w-full h-full object-cover"
                autoPlay
                loop
                muted={isMuted}
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              >
                <source src={currentMedia} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            ) : isAudio(currentMedia) ? (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-purple-500/20">
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center">
                    <SpeakerWaveIcon className="w-12 h-12 text-white" />
                  </div>
                  <audio
                    className="w-full max-w-md"
                    controls
                    src={currentMedia}
                  />
                </div>
              </div>
            ) : (
              <Image
                src={currentMedia}
                alt={nft.name}
                fill
                className={`object-cover transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                onLoad={() => setImageLoading(false)}
                priority
              />
            )}

            {/* Loading State */}
            {imageLoading && (
              <div className="absolute inset-0 shimmer" />
            )}

            {/* Media Navigation */}
            {mediaUrls.length > 1 && (
              <>
                <button
                  onClick={previousImage}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all duration-200"
                >
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all duration-200"
                >
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Media Controls */}
            <div className="absolute top-4 right-4 flex space-x-2">
              {(isVideo(currentMedia) || isAudio(currentMedia)) && (
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all duration-200"
                >
                  {isMuted ? <SpeakerXMarkIcon className="w-5 h-5" /> : <SpeakerWaveIcon className="w-5 h-5" />}
                </button>
              )}
              <button
                onClick={() => setIsFullscreen(true)}
                className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all duration-200"
              >
                <ArrowsPointingOutIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Media Indicators */}
            {mediaUrls.length > 1 && (
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                {mediaUrls.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all duration-200 ${
                      index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Media Thumbnails */}
          {mediaUrls.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {mediaUrls.map((url, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                    index === currentImageIndex 
                      ? 'border-primary' 
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  {isVideo(url) ? (
                    <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                      <PlayIcon className="w-6 h-6 text-gray-400" />
                    </div>
                  ) : isAudio(url) ? (
                    <div className="w-full h-full bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
                      <SpeakerWaveIcon className="w-6 h-6 text-primary" />
                    </div>
                  ) : (
                    <Image
                      src={url}
                      alt={`${nft.name} media ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* External Link */}
          {nft.external_url && (
            <a
              href={nft.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-primary hover:text-primary-600 transition-colors duration-200"
            >
              <ArrowTopRightOnSquareIcon className="w-5 h-5" />
              <span>View on external site</span>
            </a>
          )}
        </div>

        {/* Right Side - Details */}
        <div className="space-y-6">
          {/* Collection & Title */}
          <div>
            {nft.collection && (
              <Link
                href={`/collections/${nft.collection.id}`}
                className="inline-flex items-center gap-2 text-primary hover:text-primary-600 transition-colors duration-200 mb-2"
              >
                <Image
                  src={nft.collection.image}
                  alt={nft.collection.name}
                  width={24}
                  height={24}
                  className="rounded-full"
                />
                <span className="font-medium">{nft.collection.name}</span>
                {nft.collection.verified && (
                  <CheckBadgeIcon className="w-5 h-5 text-blue-500" />
                )}
              </Link>
            )}
            
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-2">
              {nft.name}
            </h1>

            <div className="flex items-center gap-4 text-opensea-gray">
              <div className="flex items-center gap-2">
                <span>Owned by</span>
                <Link
                  href={`/profile/${nft.owner.address}`}
                  className="flex items-center gap-2 text-primary hover:text-primary-600 transition-colors duration-200"
                >
                  {nft.owner.avatar && (
                    <Image
                      src={nft.owner.avatar}
                      alt={nft.owner.name || 'Owner'}
                      width={20}
                      height={20}
                      className="rounded-full"
                    />
                  )}
                  <span>{nft.owner.name || formatAddress(nft.owner.address)}</span>
                  {nft.owner.verified && (
                    <CheckBadgeIcon className="w-4 h-4 text-blue-500" />
                  )}
                </Link>
              </div>
            </div>
          </div>

          {/* Engagement Stats */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <EyeIcon className="w-5 h-5 text-opensea-gray" />
              <span className="text-sm text-opensea-gray">{nft.views.toLocaleString()} views</span>
            </div>
            <div className="flex items-center gap-2">
              <HeartIcon className="w-5 h-5 text-opensea-gray" />
              <span className="text-sm text-opensea-gray">{nft.likes.toLocaleString()} likes</span>
            </div>
            {nft.rarity && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-purple-600 dark:text-purple-400 font-medium">
                  Rank #{nft.rarity.rank} / {nft.rarity.total_supply}
                </span>
              </div>
            )}
          </div>

          {/* Description */}
          {nft.description && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Description
              </h3>
              <p className="text-opensea-gray leading-relaxed">
                {nft.description}
              </p>
            </div>
          )}

          {/* Price & Actions */}
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6">
            {nft.status === 'auction' && timeUntilAuctionEnd && (
              <div className="flex items-center gap-2 mb-4 text-orange-600 dark:text-orange-400">
                <ClockIcon className="w-5 h-5" />
                <span className="font-medium">Auction ends {timeUntilAuctionEnd}</span>
              </div>
            )}

            {nft.price && (
              <div className="mb-4">
                <div className="text-sm text-opensea-gray mb-1">
                  {nft.status === 'auction' ? 'Current bid' : 'Current price'}
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">
                    {formatPrice(nft.price.amount)} {nft.price.currency}
                  </span>
                  {nft.price.usd_value && (
                    <span className="text-lg text-opensea-gray">
                      ${formatPrice(nft.price.usd_value)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {nft.highest_bid && nft.status === 'auction' && (
              <div className="mb-4">
                <div className="text-sm text-opensea-gray mb-1">Highest bid by</div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatAddress(nft.highest_bid.bidder)}
                  </span>
                  <span className="text-sm text-opensea-gray">
                    {formatDistanceToNow(new Date(nft.highest_bid.date), { addSuffix: true })}
                  </span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              {nft.status === 'listed' && onBuyNow && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onBuyNow(nft.id)}
                  className="flex-1 bg-primary hover:bg-primary-600 text-white font-semibold py-3 px-6 rounded-xl transition-colors duration-200"
                >
                  Buy Now
                </motion.button>
              )}

              {nft.status === 'auction' && onPlaceBid && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onPlaceBid(nft.id, (nft.highest_bid?.amount || nft.price?.amount || 0) + 0.1)}
                  className="flex-1 bg-primary hover:bg-primary-600 text-white font-semibold py-3 px-6 rounded-xl transition-colors duration-200"
                >
                  Place Bid
                </motion.button>
              )}

              {onMakeOffer && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onMakeOffer(nft.id, (nft.price?.amount || 0) * 0.8)}
                  className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-primary dark:hover:border-primary font-semibold py-3 px-6 rounded-xl transition-colors duration-200"
                >
                  Make Offer
                </motion.button>
              )}
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLike}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-200
                ${isLiked
                  ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-red-300 dark:hover:border-red-700'
                }
              `}
            >
              {isLiked ? (
                <HeartSolidIcon className="w-5 h-5" />
              ) : (
                <HeartIcon className="w-5 h-5" />
              )}
              <span>{nft.likes + (isLiked ? 1 : 0)}</span>
            </motion.button>

            <div className="relative">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowShareMenu(!showShareMenu)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-medium transition-all duration-200"
              >
                <ShareIcon className="w-5 h-5" />
                <span>Share</span>
              </motion.button>

              {showShareMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute top-full mt-2 right-0 w-48 bg-white dark:bg-opensea-dark-light rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 py-2 z-10"
                >
                  <button
                    onClick={() => handleShare('twitter')}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Share on Twitter
                  </button>
                  <button
                    onClick={() => handleShare('copy')}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Copy Link
                  </button>
                </motion.div>
              )}
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl transition-all duration-200"
            >
              <EllipsisHorizontalIcon className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Last Sale */}
          {nft.last_sale && (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Last Sale
              </h3>
              <div className="flex items-center justify-between mb-2">
                <span className="text-opensea-gray">Price</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {formatPrice(nft.last_sale.amount)} {nft.last_sale.currency}
                </span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-opensea-gray">From</span>
                <span className="text-opensea-gray">{formatAddress(nft.last_sale.from)}</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-opensea-gray">To</span>
                <span className="text-opensea-gray">{formatAddress(nft.last_sale.to)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-opensea-gray">Date</span>
                <div className="flex items-center gap-2">
                  <span className="text-opensea-gray">
                    {formatDistanceToNow(new Date(nft.last_sale.date), { addSuffix: true })}
                  </span>
                  <a
                    href={`https://explorer.solana.com/tx/${nft.last_sale.transaction_hash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary-600"
                  >
                    <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Modal */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 flex items-center justify-center"
            onClick={() => setIsFullscreen(false)}
          >
            <button
              className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-full"
              onClick={() => setIsFullscreen(false)}
            >
              ✕
            </button>
            <div className="max-w-4xl max-h-4xl w-full h-full p-4">
              {isVideo(currentMedia) ? (
                <video
                  className="w-full h-full object-contain"
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                >
                  <source src={currentMedia} type="video/mp4" />
                </video>
              ) : (
                <Image
                  src={currentMedia}
                  alt={nft.name}
                  fill
                  className="object-contain"
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
