'use client';

import React, { useState, useEffect, useCallback } from 'react';
import InfiniteScroll from 'react-infinite-scroll-component';
import Header from '@/components/Header';
import Filters, { FilterState } from '@/components/Filters';
import NFTCard, { NFTData } from '@/components/NFTCard';
import { MagnifyingGlassIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import axios from 'axios';
import toast from 'react-hot-toast';

interface NFTSearchParams {
  page: number;
  limit: number;
  search?: string;
  filters: FilterState;
}

interface NFTSearchResponse {
  nfts: NFTData[];
  totalCount: number;
  hasMore: boolean;
  collections: Array<{ id: string; name: string; count: number }>;
  creators: Array<{ address: string; name: string; count: number }>;
}

export default function NFTBrowse() {
  const [nfts, setNfts] = useState<NFTData[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter options
  const [collections, setCollections] = useState<Array<{ id: string; name: string; count: number }>>([]);
  const [creators, setCreators] = useState<Array<{ address: string; name: string; count: number }>>([]);
  
  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    priceRange: { min: 0, max: 0 },
    collections: [],
    creators: [],
    status: [],
    sortBy: 'created',
    sortOrder: 'desc',
  });

  // Mock data for development - replace with actual API calls
  const generateMockNFT = (index: number): NFTData => ({
    id: `nft-${index}`,
    mint: `mint-${index}`,
    name: `Cool NFT #${index}`,
    description: `This is a description for NFT #${index}`,
    image: `https://picsum.photos/400/400?random=${index}`,
    collection: {
      id: `collection-${index % 5}`,
      name: `Collection ${index % 5}`,
      verified: Math.random() > 0.5,
    },
    creator: {
      address: `creator-address-${index % 10}`,
      name: `Creator ${index % 10}`,
      verified: Math.random() > 0.7,
    },
    owner: {
      address: `owner-address-${index}`,
      name: `Owner ${index}`,
    },
    price: Math.random() > 0.3 ? {
      amount: Math.random() * 100,
      currency: 'SOL' as const,
    } : undefined,
    lastSale: Math.random() > 0.5 ? {
      amount: Math.random() * 50,
      currency: 'SOL' as const,
      date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    } : undefined,
    rarity: Math.random() > 0.4 ? {
      rank: Math.floor(Math.random() * 10000) + 1,
      score: Math.random() * 100,
    } : undefined,
    status: ['listed', 'auction', 'not-for-sale'][Math.floor(Math.random() * 3)] as any,
    likes: Math.floor(Math.random() * 1000),
    views: Math.floor(Math.random() * 5000),
    isLiked: Math.random() > 0.8,
    attributes: [
      { trait_type: 'Background', value: `Color ${index % 10}`, rarity: Math.random() * 100 },
      { trait_type: 'Eyes', value: `Style ${index % 8}`, rarity: Math.random() * 100 },
    ],
    metadata: {
      attributes: [
        { trait_type: 'Background', value: `Color ${index % 10}` },
        { trait_type: 'Eyes', value: `Style ${index % 8}` },
      ],
    },
  });

  const fetchNFTs = useCallback(async (searchParams: NFTSearchParams, append: boolean = false) => {
    setLoading(true);
    try {
      // Mock API call - replace with actual backend endpoint
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
      
      const mockResponse: NFTSearchResponse = {
        nfts: Array.from({ length: 20 }, (_, i) => generateMockNFT((searchParams.page - 1) * 20 + i)),
        totalCount: 500, // Mock total
        hasMore: searchParams.page < 25, // Mock pagination
        collections: Array.from({ length: 10 }, (_, i) => ({
          id: `collection-${i}`,
          name: `Collection ${i}`,
          count: Math.floor(Math.random() * 100) + 10,
        })),
        creators: Array.from({ length: 15 }, (_, i) => ({
          address: `creator-address-${i}`,
          name: `Creator ${i}`,
          count: Math.floor(Math.random() * 50) + 5,
        })),
      };

      if (append) {
        setNfts(prev => [...prev, ...mockResponse.nfts]);
      } else {
        setNfts(mockResponse.nfts);
        setCollections(mockResponse.collections);
        setCreators(mockResponse.creators);
      }
      
      setHasMore(mockResponse.hasMore);
      setTotalCount(mockResponse.totalCount);
      setPage(searchParams.page);
    } catch (error) {
      console.error('Error fetching NFTs:', error);
      toast.error('Failed to load NFTs');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchNFTs({
      page: 1,
      limit: 20,
      search: searchQuery,
      filters,
    });
  }, [fetchNFTs, searchQuery, filters]);

  // Load more for infinite scroll
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchNFTs({
        page: page + 1,
        limit: 20,
        search: searchQuery,
        filters,
      }, true);
    }
  };

  // Handle search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchNFTs({
      page: 1,
      limit: 20,
      search: searchQuery,
      filters,
    });
  };

  // Handle like
  const handleLike = async (nftId: string) => {
    try {
      // Mock API call to toggle like
      setNfts(prev => prev.map(nft => 
        nft.id === nftId 
          ? { 
              ...nft, 
              isLiked: !nft.isLiked, 
              likes: nft.isLiked ? nft.likes - 1 : nft.likes + 1 
            }
          : nft
      ));
      
      // TODO: Replace with actual API call
      // await axios.post(`/api/nfts/${nftId}/like`);
    } catch (error) {
      console.error('Error liking NFT:', error);
      toast.error('Failed to like NFT');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Explore NFTs
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Discover unique digital assets on the Solana blockchain
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1 max-w-md">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search NFTs, collections, creators..."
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

            {/* Filter Toggle and Results Count */}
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
                collections={collections}
                creators={creators}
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
                    You've seen all NFTs!
                  </p>
                </div>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {nfts.map((nft) => (
                  <NFTCard
                    key={nft.id}
                    nft={nft}
                    onLike={handleLike}
                  />
                ))}
              </div>
            </InfiniteScroll>

            {/* Loading State */}
            {loading && nfts.length === 0 && (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
              </div>
            )}

            {/* Empty State */}
            {!loading && nfts.length === 0 && (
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
