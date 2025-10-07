'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useWallet } from '@solana/wallet-adapter-react';
import Image from 'next/image';
import Header from '@/components/Header';
import NFTCard, { NFTData } from '@/components/NFTCard';
import { 
  UserIcon, 
  CogIcon, 
  ClipboardIcon,
  CheckIcon,
  GlobeAltIcon,
  CalendarIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import axios from 'axios';

interface UserProfile {
  publicKey: string;
  username?: string;
  bio?: string;
  avatar?: string;
  website?: string;
  twitter?: string;
  discord?: string;
  verified: boolean;
  joinDate: string;
  stats: {
    ownedNFTs: number;
    listedNFTs: number;
    totalVolume: number;
    totalSales: number;
  };
}

interface Transaction {
  id: string;
  type: 'purchase' | 'sale' | 'listing' | 'transfer';
  nft: {
    id: string;
    name: string;
    image: string;
  };
  amount?: number;
  from?: string;
  to?: string;
  timestamp: string;
  signature: string;
}

type TabType = 'owned' | 'listed' | 'activity';

export default function ProfilePage() {
  const params = useParams();
  const publicKey = params.public_key as string;
  const { publicKey: walletPublicKey } = useWallet();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [ownedNFTs, setOwnedNFTs] = useState<NFTData[]>([]);
  const [listedNFTs, setListedNFTs] = useState<NFTData[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('owned');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const isOwnProfile = walletPublicKey?.toString() === publicKey;

  // Mock profile data
  const generateMockProfile = (): UserProfile => ({
    publicKey,
    username: `User${publicKey.slice(-4)}`,
    bio: 'NFT collector and digital art enthusiast. Building my collection one piece at a time.',
    avatar: `https://picsum.photos/200/200?random=${publicKey}`,
    website: Math.random() > 0.5 ? 'https://example.com' : undefined,
    twitter: Math.random() > 0.5 ? '@username' : undefined,
    discord: Math.random() > 0.5 ? 'username#1234' : undefined,
    verified: Math.random() > 0.7,
    joinDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
    stats: {
      ownedNFTs: Math.floor(Math.random() * 100) + 10,
      listedNFTs: Math.floor(Math.random() * 20),
      totalVolume: Math.random() * 1000,
      totalSales: Math.floor(Math.random() * 50),
    },
  });

  // Mock NFT data
  const generateMockNFT = (index: number, status: 'owned' | 'listed'): NFTData => ({
    id: `${publicKey}-nft-${index}`,
    mint: `mint-${publicKey}-${index}`,
    name: `NFT #${String(index).padStart(4, '0')}`,
    description: `A unique NFT owned by ${publicKey.slice(0, 8)}...`,
    image: `https://picsum.photos/400/400?random=${publicKey}-${index}`,
    collection: Math.random() > 0.3 ? {
      id: `collection-${Math.floor(Math.random() * 5)}`,
      name: `Collection ${Math.floor(Math.random() * 5)}`,
      verified: Math.random() > 0.5,
    } : undefined,
    creator: {
      address: `creator-${Math.floor(Math.random() * 10)}`,
      name: `Creator ${Math.floor(Math.random() * 10)}`,
      verified: Math.random() > 0.7,
    },
    owner: {
      address: publicKey,
      name: profile?.username,
    },
    price: status === 'listed' ? {
      amount: Math.random() * 50,
      currency: 'SOL' as const,
    } : undefined,
    lastSale: Math.random() > 0.5 ? {
      amount: Math.random() * 30,
      currency: 'SOL' as const,
      date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    } : undefined,
    rarity: Math.random() > 0.4 ? {
      rank: Math.floor(Math.random() * 5000) + 1,
      score: Math.random() * 100,
    } : undefined,
    status: status === 'listed' ? 'listed' : 'not-for-sale',
    likes: Math.floor(Math.random() * 100),
    views: Math.floor(Math.random() * 500),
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

  // Mock transaction data
  const generateMockTransactions = (): Transaction[] => {
    const types: Transaction['type'][] = ['purchase', 'sale', 'listing', 'transfer'];
    return Array.from({ length: 20 }, (_, i) => ({
      id: `tx-${i}`,
      type: types[Math.floor(Math.random() * types.length)],
      nft: {
        id: `nft-${i}`,
        name: `NFT #${String(i).padStart(4, '0')}`,
        image: `https://picsum.photos/64/64?random=tx-${i}`,
      },
      amount: Math.random() > 0.3 ? Math.random() * 50 : undefined,
      from: Math.random() > 0.5 ? `from-${i}` : undefined,
      to: Math.random() > 0.5 ? `to-${i}` : undefined,
      timestamp: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      signature: `sig-${i}-${Math.random().toString(36).substr(2, 9)}`,
    }));
  };

  // Fetch user profile
  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      
      // Mock API call - replace with: 
      // const response = await axios.get(`/api/users/${publicKey}`, {
      //   headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
      // });
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockProfile = generateMockProfile();
      setProfile(mockProfile);
      
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [publicKey]);

  // Fetch user's NFTs
  const fetchNFTs = useCallback(async () => {
    try {
      // Mock API calls
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const ownedCount = Math.floor(Math.random() * 20) + 5;
      const listedCount = Math.floor(Math.random() * 10);
      
      const owned = Array.from({ length: ownedCount }, (_, i) => generateMockNFT(i, 'owned'));
      const listed = Array.from({ length: listedCount }, (_, i) => generateMockNFT(i + ownedCount, 'listed'));
      
      setOwnedNFTs(owned);
      setListedNFTs(listed);
      
    } catch (error) {
      console.error('Error fetching NFTs:', error);
      toast.error('Failed to load NFTs');
    }
  }, [publicKey, profile]);

  // Fetch transaction history
  const fetchTransactions = useCallback(async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      const mockTransactions = generateMockTransactions();
      setTransactions(mockTransactions);
      
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  }, [publicKey]);

  // Initial data loading
  useEffect(() => {
    if (publicKey) {
      fetchProfile();
    }
  }, [publicKey, fetchProfile]);

  useEffect(() => {
    if (profile) {
      fetchNFTs();
      fetchTransactions();
    }
  }, [profile, fetchNFTs, fetchTransactions]);

  // Copy address to clipboard
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(publicKey);
      setCopied(true);
      toast.success('Address copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy address');
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatSOL = (amount: number) => {
    return amount.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    });
  };

  const getTransactionIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'purchase': return '🛒';
      case 'sale': return '💰';
      case 'listing': return '📝';
      case 'transfer': return '📤';
      default: return '📋';
    }
  };

  const tabs = [
    { id: 'owned' as TabType, label: 'Owned', count: ownedNFTs.length },
    { id: 'listed' as TabType, label: 'Listed', count: listedNFTs.length },
    { id: 'activity' as TabType, label: 'Activity', count: transactions.length },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Profile Header Skeleton */}
          <div className="animate-pulse mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex flex-col md:flex-row items-start gap-6">
                <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                <div className="flex-1 space-y-3">
                  <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-96"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <UserIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Profile not found
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              The user profile you're looking for doesn't exist.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 mb-8">
          <div className="flex flex-col md:flex-row items-start gap-6">
            {/* Avatar */}
            <div className="flex-shrink-0">
              <div className="relative w-24 h-24 md:w-32 md:h-32">
                {profile.avatar ? (
                  <Image
                    src={profile.avatar}
                    alt={profile.username || 'User avatar'}
                    fill
                    className="rounded-full object-cover border-4 border-white dark:border-gray-700 shadow-lg"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                    <UserIcon className="h-12 w-12 text-gray-400" />
                  </div>
                )}
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                  {profile.username || 'Unnamed User'}
                </h1>
                {profile.verified && (
                  <span className="text-blue-500 text-xl" title="Verified User">
                    ✓
                  </span>
                )}
                {isOwnProfile && (
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="ml-auto p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    title="Edit Profile"
                  >
                    <CogIcon className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Address */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-gray-500 dark:text-gray-400 font-mono text-sm">
                  {formatAddress(publicKey)}
                </span>
                <button
                  onClick={copyAddress}
                  className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  {copied ? (
                    <CheckIcon className="h-4 w-4" />
                  ) : (
                    <ClipboardIcon className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Bio */}
              {profile.bio && (
                <p className="text-gray-600 dark:text-gray-300 mb-4 max-w-2xl">
                  {profile.bio}
                </p>
              )}

              {/* Social Links & Join Date */}
              <div className="flex flex-wrap items-center gap-4 text-sm">
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                  >
                    <GlobeAltIcon className="h-4 w-4" />
                    Website
                  </a>
                )}
                {profile.twitter && (
                  <a
                    href={`https://twitter.com/${profile.twitter.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                  >
                    🐦 {profile.twitter}
                  </a>
                )}
                {profile.discord && (
                  <span className="text-gray-500 dark:text-gray-400">
                    💬 {profile.discord}
                  </span>
                )}
                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <CalendarIcon className="h-4 w-4" />
                  Joined {new Date(profile.joinDate).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {profile.stats.ownedNFTs}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Owned</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {profile.stats.listedNFTs}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Listed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatSOL(profile.stats.totalVolume)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Volume (SOL)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {profile.stats.totalSales}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Sales</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Tab Headers */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex-1 px-6 py-4 text-sm font-medium border-b-2 transition-colors
                    ${activeTab === tab.id
                      ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                    }
                  `}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'owned' && (
              <div>
                {ownedNFTs.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 dark:text-gray-500 mb-2">📦</div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      No NFTs owned
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      This user doesn't own any NFTs yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {ownedNFTs.map((nft) => (
                      <NFTCard key={nft.id} nft={nft} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'listed' && (
              <div>
                {listedNFTs.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 dark:text-gray-500 mb-2">🏷️</div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      No NFTs listed
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      This user has no NFTs currently listed for sale.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {listedNFTs.map((nft) => (
                      <NFTCard key={nft.id} nft={nft} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'activity' && (
              <div>
                {transactions.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 dark:text-gray-500 mb-2">📊</div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      No activity
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      No transaction history available.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                      >
                        <div className="flex-shrink-0">
                          <Image
                            src={tx.nft.image}
                            alt={tx.nft.name}
                            width={48}
                            height={48}
                            className="rounded-lg object-cover"
                          />
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg">{getTransactionIcon(tx.type)}</span>
                            <span className="font-medium text-gray-900 dark:text-white">
                              {tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}
                            </span>
                            <span className="text-gray-500 dark:text-gray-400">
                              {tx.nft.name}
                            </span>
                          </div>
                          
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(tx.timestamp).toLocaleString()}
                          </div>
                        </div>
                        
                        {tx.amount && (
                          <div className="text-right">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {formatSOL(tx.amount)} SOL
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
