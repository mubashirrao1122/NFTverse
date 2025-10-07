'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import InfiniteScroll from 'react-infinite-scroll-component';
import Header from '@/components/Header';
import CollectionStatsComponent, { CollectionStats } from '@/components/CollectionStats';
import NFTCard, { NFTData } from '@/components/NFTCard';
import Filters, { FilterState } from '@/components/Filters';
import { MagnifyingGlassIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import axios from 'axios';
import toast from 'react-hot-toast';

interface Collection {
  symbol: string;
  name: string;
  description: string;
  image: string;
  bannerImage?: string;
  verified: boolean;
  creator: {
    address: string;
    name?: string;
    verified: boolean;
  };
  website?: string;
  twitter?: string;
  discord?: string;
  createdAt: string;
  stats: CollectionStats;
}

interface RarityData {
  mint_address: string;
  rarity_score: number;
  rank: number;
  total_supply: number;
}

export default function CollectionPage() {
  const params = useParams();
  const symbol = params.symbol as string;

  const [collection, setCollection] = useState<Collection | null>(null);
  const [nfts, setNfts] = useState<NFTData[]>([]);
  const [rarityData, setRarityData] = useState<Map<string, RarityData>>(new Map());
  const [loading, setLoading] = useState(true);
  const [nftsLoading, setNftsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    priceRange: { min: 0, max: 0 },
    collections: [symbol], // Pre-filter by this collection
    creators: [],
    status: [],
    sortBy: 'rarity',
    sortOrder: 'asc',
  });

  // Mock collection data - replace with actual API call
  const generateMockCollection = (): Collection => ({
    symbol,
    name: `${symbol.charAt(0).toUpperCase() + symbol.slice(1)} Collection`,
    description: `A unique collection of digital art pieces on the Solana blockchain. Each NFT in this collection represents a carefully crafted work with distinctive traits and rarity levels.`,
    image: `https://picsum.photos/400/400?random=${symbol}`,
    bannerImage: `https://picsum.photos/1200/400?random=${symbol}-banner`,
    verified: Math.random() > 0.3,
    creator: {
      address: `creator-${symbol}`,
      name: `${symbol} Creator`,
      verified: Math.random() > 0.5,
    },
    website: `https://${symbol}.com`,
    twitter: `https://twitter.com/${symbol}`,
    discord: `https://discord.gg/${symbol}`,
    createdAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
    stats: {
      totalVolume: Math.random() * 10000,
      floorPrice: Math.random() * 10,
      listedCount: Math.floor(Math.random() * 500) + 50,
      totalSupply: Math.floor(Math.random() * 5000) + 1000,
      owners: Math.floor(Math.random() * 3000) + 500,
      averagePrice: Math.random() * 20,
      volume24h: Math.random() * 1000,
      priceChange24h: (Math.random() - 0.5) * 40, // -20% to +20%
    },
  });

  // Mock NFT data with rarity
  const generateMockNFT = (index: number): NFTData => {
    const rarityScore = Math.random() * 100;
    const rank = Math.floor(Math.random() * 5000) + 1;
    
    return {
      id: `${symbol}-nft-${index}`,
      mint: `mint-${symbol}-${index}`,
      name: `${collection?.name || symbol} #${String(index).padStart(4, '0')}`,
      description: `A unique NFT from the ${collection?.name || symbol} collection`,
      image: `https://picsum.photos/400/400?random=${symbol}-${index}`,
      collection: {
        id: symbol,
        name: collection?.name || symbol,
        verified: collection?.verified || false,
      },
      creator: {
        address: collection?.creator.address || `creator-${symbol}`,
        name: collection?.creator.name,
        verified: collection?.creator.verified || false,
      },
      owner: {
        address: `owner-${symbol}-${index}`,
        name: `Owner ${index}`,
      },
      price: Math.random() > 0.3 ? {
        amount: Math.random() * 50,
        currency: 'SOL' as const,
      } : undefined,
      lastSale: Math.random() > 0.5 ? {
        amount: Math.random() * 30,
        currency: 'SOL' as const,
        date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      } : undefined,
      rarity: {
        rank,
        score: rarityScore,
      },
      status: ['listed', 'auction', 'not-for-sale'][Math.floor(Math.random() * 3)] as any,
      likes: Math.floor(Math.random() * 100),
      views: Math.floor(Math.random() * 500),
      isLiked: Math.random() > 0.8,
      attributes: [
        { trait_type: 'Background', value: `Color ${index % 10}`, rarity: Math.random() * 100 },
        { trait_type: 'Eyes', value: `Style ${index % 8}`, rarity: Math.random() * 100 },
        { trait_type: 'Mouth', value: `Expression ${index % 6}`, rarity: Math.random() * 100 },
      ],
      metadata: {
        attributes: [
          { trait_type: 'Background', value: `Color ${index % 10}` },
          { trait_type: 'Eyes', value: `Style ${index % 8}` },
          { trait_type: 'Mouth', value: `Expression ${index % 6}` },
        ],
      },
    };
  };

  // Fetch collection data
  const fetchCollection = useCallback(async () => {
    try {
      setLoading(true);
      
      // Mock API call - replace with: const response = await axios.get(`/api/collections/${symbol}`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockCollection = generateMockCollection();
      setCollection(mockCollection);
      
      // Also update filters with this collection
      setFilters(prev => ({
        ...prev,
        collections: [symbol],
      }));
      
    } catch (error) {
      console.error('Error fetching collection:', error);
      toast.error('Failed to load collection');
      notFound();
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  // Fetch NFTs in collection
  const fetchNFTs = useCallback(async (pageNum: number, append: boolean = false) => {
    if (nftsLoading) return;
    
    setNftsLoading(true);
    try {
      // Mock API call - replace with: 
      // const response = await axios.get(`/api/collections/${symbol}/nfts`, { params: { page: pageNum, filters, search: searchQuery } });
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const mockNFTs = Array.from({ length: 20 }, (_, i) => 
        generateMockNFT((pageNum - 1) * 20 + i)
      );

      // Sort by rarity if selected
      if (filters.sortBy === 'rarity') {
        mockNFTs.sort((a, b) => {
          const aRank = a.rarity?.rank || 9999;
          const bRank = b.rarity?.rank || 9999;
          return filters.sortOrder === 'asc' ? aRank - bRank : bRank - aRank;
        });
      }

      if (append) {
        setNfts(prev => [...prev, ...mockNFTs]);
      } else {
        setNfts(mockNFTs);
      }
      
      setHasMore(pageNum < 25); // Mock pagination
      setTotalCount(500); // Mock total
      setPage(pageNum);
      
    } catch (error) {
      console.error('Error fetching NFTs:', error);
      toast.error('Failed to load NFTs');
    } finally {
      setNftsLoading(false);
    }
  }, [symbol, filters, searchQuery, nftsLoading]);

  // Fetch rarity data for NFTs
  const fetchRarityData = useCallback(async (mintAddresses: string[]) => {
    try {
      // Mock API call - replace with: 
      // const promises = mintAddresses.map(mint => axios.get(`/api/nfts/${mint}/rarity`));
      // const responses = await Promise.all(promises);
      
      const mockRarityMap = new Map<string, RarityData>();
      mintAddresses.forEach((mint, index) => {
        mockRarityMap.set(mint, {
          mint_address: mint,
          rarity_score: Math.random() * 100,
          rank: Math.floor(Math.random() * 5000) + 1,
          total_supply: 5000,
        });
      });
      
      setRarityData(mockRarityMap);
      
    } catch (error) {
      console.error('Error fetching rarity data:', error);
    }
  }, []);

  // Initial load
  useEffect(() => {
    if (symbol) {
      fetchCollection();
    }
  }, [symbol, fetchCollection]);

  // Load NFTs when collection or filters change
  useEffect(() => {
    if (collection) {
      fetchNFTs(1);
    }
  }, [collection, filters, searchQuery, fetchNFTs]);

  // Load rarity data when NFTs change
  useEffect(() => {
    if (nfts.length > 0) {
      const mintAddresses = nfts.map(nft => nft.mint);
      fetchRarityData(mintAddresses);
    }
  }, [nfts, fetchRarityData]);

  // Load more NFTs
  const loadMore = () => {
    if (!nftsLoading && hasMore) {
      fetchNFTs(page + 1, true);
    }
  };

  // Handle search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchNFTs(1);
  };

  // Handle like
  const handleLike = async (nftId: string) => {
    try {
      setNfts(prev => prev.map(nft => 
        nft.id === nftId 
          ? { 
              ...nft, 
              isLiked: !nft.isLiked, 
              likes: nft.isLiked ? nft.likes - 1 : nft.likes + 1 
            }
          : nft
      ));
    } catch (error) {
      console.error('Error liking NFT:', error);
      toast.error('Failed to like NFT');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Skeleton */}
          <div className="animate-pulse mb-8">
            <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-xl mb-6"></div>
            <div className="flex items-start gap-6">
              <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
              <div className="flex-1">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3 mb-4"></div>
                <div className="flex gap-4">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Stats Skeleton */}
          <CollectionStatsComponent 
            stats={{} as CollectionStats} 
            loading={true} 
            className="mb-8" 
          />
        </div>
      </div>
    );
  }

  if (!collection) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Collection Header */}
        <div className="mb-8">
          {/* Banner Image */}
          {collection.bannerImage && (
            <div className="relative h-48 md:h-64 rounded-xl overflow-hidden mb-6">
              <Image
                src={collection.bannerImage}
                alt={`${collection.name} banner`}
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-black bg-opacity-20"></div>
            </div>
          )}

          {/* Collection Info */}
          <div className="flex flex-col md:flex-row items-start gap-6">
            <div className="flex-shrink-0">
              <div className="relative w-24 h-24 md:w-32 md:h-32 rounded-xl overflow-hidden border-4 border-white dark:border-gray-800 shadow-lg">
                <Image
                  src={collection.image}
                  alt={collection.name}
                  fill
                  className="object-cover"
                />
              </div>
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
                  {collection.name}
                </h1>
                {collection.verified && (
                  <span className="text-blue-500 text-2xl" title="Verified Collection">
                    ✓
                  </span>
                )}
              </div>

              <p className="text-gray-600 dark:text-gray-300 mb-4 max-w-3xl">
                {collection.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="text-gray-500 dark:text-gray-400">
                  by{' '}
                  <span className="font-medium text-gray-900 dark:text-white">
                    {collection.creator.name || `${collection.creator.address.slice(0, 8)}...`}
                  </span>
                  {collection.creator.verified && (
                    <span className="text-blue-500 ml-1">✓</span>
                  )}
                </span>

                {/* Social Links */}
                <div className="flex items-center gap-3">
                  {collection.website && (
                    <a
                      href={collection.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                    >
                      🌐 Website
                    </a>
                  )}
                  {collection.twitter && (
                    <a
                      href={collection.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                    >
                      🐦 Twitter
                    </a>
                  )}
                  {collection.discord && (
                    <a
                      href={collection.discord}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                    >
                      💬 Discord
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Collection Stats */}
        <CollectionStatsComponent stats={collection.stats} className="mb-8" />

        {/* Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1 max-w-md">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search NFTs in collection..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="
                    w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 
                    rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                    placeholder-gray-500 dark:placeholder-gray-400
                    focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  "
                />
              </div>
            </form>

            {/* Results Count and Filter Toggle */}
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {totalCount.toLocaleString()} NFTs
              </span>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="
                  lg:hidden flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 
                  border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white
                  hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors
                "
              >
                <AdjustmentsHorizontalIcon className="h-5 w-5" />
                Filters
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className={`
            w-full lg:w-80 flex-shrink-0
            ${showFilters ? 'block' : 'hidden lg:block'}
          `}>
            <div className="sticky top-8">
              <Filters
                filters={filters}
                onFiltersChange={setFilters}
                collections={[]} // Empty since we're in a specific collection
                creators={[]}
              />
            </div>
          </div>

          {/* NFT Grid */}
          <div className="flex-1">
            <InfiniteScroll
              dataLength={nfts.length}
              next={loadMore}
              hasMore={hasMore}
              loader={
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              }
              endMessage={
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">
                    You've seen all NFTs in this collection!
                  </p>
                </div>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {nfts.map((nft) => {
                  // Enhance NFT with rarity data
                  const rarityInfo = rarityData.get(nft.mint);
                  const enhancedNFT = rarityInfo ? {
                    ...nft,
                    rarity: {
                      rank: rarityInfo.rank,
                      score: rarityInfo.rarity_score,
                    }
                  } : nft;

                  return (
                    <NFTCard
                      key={nft.id}
                      nft={enhancedNFT}
                      onLike={handleLike}
                    />
                  );
                })}
              </div>
            </InfiniteScroll>

            {/* Loading State */}
            {nftsLoading && nfts.length === 0 && (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
              </div>
            )}

            {/* Empty State */}
            {!nftsLoading && nfts.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 dark:text-gray-500 mb-4">
                  <MagnifyingGlassIcon className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No NFTs found
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Try adjusting your search criteria or filters
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
