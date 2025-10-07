'use client';

import { Metadata } from 'next';
import { OpenGraph } from 'next/dist/lib/metadata/types/opengraph-types';
import { Twitter } from 'next/dist/lib/metadata/types/twitter-types';

// Base URL for the application
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://nftverse.app';
const SITE_NAME = 'NFTverse';
const DEFAULT_TITLE = 'NFTverse - Premier NFT Marketplace';
const DEFAULT_DESCRIPTION = 'Discover, collect, and trade unique NFTs on NFTverse. The premier marketplace for digital collectibles, art, and rare items on Solana.';

// Common metadata configurations
export const defaultMetadata: Metadata = {
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    'NFT',
    'marketplace',
    'Solana',
    'digital art',
    'collectibles',
    'blockchain',
    'crypto art',
    'non-fungible tokens',
    'digital collectibles',
    'Web3'
  ],
  authors: [{ name: 'NFTverse Team' }],
  creator: 'NFTverse',
  publisher: 'NFTverse',
  applicationName: SITE_NAME,
  generator: 'Next.js',
  referrer: 'origin-when-cross-origin',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1b23' },
  ],
  viewport: 'width=device-width, initial-scale=1',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: BASE_URL,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: `${BASE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'NFTverse - Premier NFT Marketplace',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@nftverse',
    creator: '@nftverse',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [`${BASE_URL}/twitter-image.jpg`],
  },
  alternates: {
    canonical: BASE_URL,
    languages: {
      'en-US': `${BASE_URL}/en-US`,
      'es-ES': `${BASE_URL}/es-ES`,
      'fr-FR': `${BASE_URL}/fr-FR`,
      'de-DE': `${BASE_URL}/de-DE`,
      'ja-JP': `${BASE_URL}/ja-JP`,
      'ko-KR': `${BASE_URL}/ko-KR`,
      'zh-CN': `${BASE_URL}/zh-CN`,
    },
  },
  category: 'marketplace',
};

// NFT-specific metadata generator
export interface NFTMetadata {
  id: string;
  name: string;
  description?: string;
  image: string;
  collection?: {
    name: string;
    description?: string;
  };
  creator?: {
    name: string;
    address: string;
  };
  owner?: {
    name: string;
    address: string;
  };
  price?: {
    amount: number;
    currency: string;
  };
  rarity?: {
    rank: number;
    score: number;
  };
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
  stats?: {
    views: number;
    favorites: number;
    sales: number;
  };
}

export function generateNFTMetadata(nft: NFTMetadata): Metadata {
  const title = `${nft.name}${nft.collection ? ` - ${nft.collection.name}` : ''} | ${SITE_NAME}`;
  const description = nft.description || 
    `${nft.name} is a unique NFT${nft.collection ? ` from the ${nft.collection.name} collection` : ''} available on NFTverse marketplace.${nft.price ? ` Current price: ${nft.price.amount} ${nft.price.currency}.` : ''}`;
  
  const url = `${BASE_URL}/nft/${nft.id}`;
  
  const openGraph: OpenGraph = {
    title,
    description,
    url,
    siteName: SITE_NAME,
    type: 'article',
    images: [
      {
        url: nft.image,
        width: 600,
        height: 600,
        alt: `${nft.name} NFT`,
        type: 'image/jpeg',
      },
      {
        url: `${BASE_URL}/api/og/nft/${nft.id}`, // Dynamic OG image
        width: 1200,
        height: 630,
        alt: `${nft.name} - NFT Details`,
        type: 'image/png',
      },
    ],
  };

  const twitter: Twitter = {
    card: 'summary_large_image',
    site: '@nftverse',
    title,
    description,
    images: [nft.image],
  };

  // Generate keywords from attributes and collection
  const keywords = [
    'NFT',
    nft.name,
    ...(nft.collection ? [nft.collection.name] : []),
    ...(nft.attributes?.map(attr => attr.value.toString()) || []),
    'Solana',
    'digital art',
    'collectible',
  ];

  return {
    title,
    description,
    keywords,
    openGraph,
    twitter,
    alternates: {
      canonical: url,
    },
    other: {
      'nft:contract_address': nft.id,
      'nft:token_id': nft.id,
      'nft:creator': nft.creator?.name || nft.creator?.address || '',
      'nft:owner': nft.owner?.name || nft.owner?.address || '',
      ...(nft.price && {
        'product:price:amount': nft.price.amount.toString(),
        'product:price:currency': nft.price.currency,
      }),
      ...(nft.rarity && {
        'nft:rarity_rank': nft.rarity.rank.toString(),
        'nft:rarity_score': nft.rarity.score.toString(),
      }),
    },
  };
}

// Collection metadata generator
export interface CollectionMetadata {
  address: string;
  name: string;
  description?: string;
  image: string;
  banner_image?: string;
  creator?: {
    name: string;
    address: string;
  };
  stats?: {
    total_supply: number;
    owners: number;
    floor_price: number;
    volume_24h: number;
    volume_total: number;
  };
  social_links?: {
    website?: string;
    twitter?: string;
    discord?: string;
  };
}

export function generateCollectionMetadata(collection: CollectionMetadata): Metadata {
  const title = `${collection.name} Collection | ${SITE_NAME}`;
  const description = collection.description || 
    `Explore ${collection.name} NFT collection on NFTverse.${collection.stats ? ` ${collection.stats.total_supply} items, ${collection.stats.owners} owners, ${collection.stats.floor_price} SOL floor price.` : ''}`;
  
  const url = `${BASE_URL}/collection/${collection.address}`;
  
  const openGraph: OpenGraph = {
    title,
    description,
    url,
    siteName: SITE_NAME,
    type: 'website',
    images: [
      {
        url: collection.banner_image || collection.image,
        width: 1200,
        height: 630,
        alt: `${collection.name} Collection`,
        type: 'image/jpeg',
      },
      {
        url: collection.image,
        width: 400,
        height: 400,
        alt: `${collection.name} Logo`,
        type: 'image/jpeg',
      },
    ],
  };

  const twitter: Twitter = {
    card: 'summary_large_image',
    site: '@nftverse',
    title,
    description,
    images: [collection.banner_image || collection.image],
  };

  const keywords = [
    'NFT collection',
    collection.name,
    'Solana',
    'digital art',
    'collectibles',
    'marketplace',
    ...(collection.creator ? [collection.creator.name] : []),
  ];

  return {
    title,
    description,
    keywords,
    openGraph,
    twitter,
    alternates: {
      canonical: url,
    },
    other: {
      'collection:contract_address': collection.address,
      'collection:name': collection.name,
      'collection:creator': collection.creator?.name || collection.creator?.address || '',
      ...(collection.stats && {
        'collection:total_supply': collection.stats.total_supply.toString(),
        'collection:owners': collection.stats.owners.toString(),
        'collection:floor_price': collection.stats.floor_price.toString(),
        'collection:volume_24h': collection.stats.volume_24h.toString(),
        'collection:volume_total': collection.stats.volume_total.toString(),
      }),
    },
  };
}

// Profile metadata generator
export interface ProfileMetadata {
  address: string;
  name?: string;
  bio?: string;
  avatar?: string;
  banner?: string;
  verified?: boolean;
  stats?: {
    nfts_owned: number;
    nfts_created: number;
    collections_created: number;
    sales_volume: number;
  };
  social_links?: {
    website?: string;
    twitter?: string;
    instagram?: string;
  };
}

export function generateProfileMetadata(profile: ProfileMetadata): Metadata {
  const displayName = profile.name || `${profile.address.slice(0, 8)}...${profile.address.slice(-4)}`;
  const title = `${displayName}${profile.verified ? ' ✓' : ''} | ${SITE_NAME}`;
  const description = profile.bio || 
    `View ${displayName}'s NFT collection and profile on NFTverse.${profile.stats ? ` ${profile.stats.nfts_owned} NFTs owned, ${profile.stats.nfts_created} created.` : ''}`;
  
  const url = `${BASE_URL}/profile/${profile.address}`;
  
  const openGraph: OpenGraph = {
    title,
    description,
    url,
    siteName: SITE_NAME,
    type: 'profile',
    images: [
      {
        url: profile.avatar || `${BASE_URL}/default-avatar.png`,
        width: 400,
        height: 400,
        alt: `${displayName}'s avatar`,
        type: 'image/jpeg',
      },
    ],
  };

  if (profile.banner && Array.isArray(openGraph.images)) {
    openGraph.images.push({
      url: profile.banner,
      width: 1200,
      height: 400,
      alt: `${displayName}'s banner`,
      type: 'image/jpeg',
    });
  }

  const twitter: Twitter = {
    card: 'summary',
    site: '@nftverse',
    title,
    description,
    images: [profile.avatar || `${BASE_URL}/default-avatar.png`],
  };

  const keywords = [
    'NFT profile',
    displayName,
    'Solana',
    'NFT collector',
    'digital art',
    'Web3 profile',
  ];

  return {
    title,
    description,
    keywords,
    openGraph,
    twitter,
    alternates: {
      canonical: url,
    },
    other: {
      'profile:username': displayName,
      'profile:wallet_address': profile.address,
      ...(profile.verified && { 'profile:verified': 'true' }),
      ...(profile.stats && {
        'profile:nfts_owned': profile.stats.nfts_owned.toString(),
        'profile:nfts_created': profile.stats.nfts_created.toString(),
        'profile:collections_created': profile.stats.collections_created.toString(),
        'profile:sales_volume': profile.stats.sales_volume.toString(),
      }),
    },
  };
}

// JSON-LD structured data generators
export function generateNFTJsonLd(nft: NFTMetadata) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${BASE_URL}/nft/${nft.id}`,
    name: nft.name,
    description: nft.description,
    image: nft.image,
    url: `${BASE_URL}/nft/${nft.id}`,
    creator: nft.creator ? {
      '@type': 'Person',
      name: nft.creator.name,
      identifier: nft.creator.address,
    } : undefined,
    owner: nft.owner ? {
      '@type': 'Person',
      name: nft.owner.name,
      identifier: nft.owner.address,
    } : undefined,
    offers: nft.price ? {
      '@type': 'Offer',
      price: nft.price.amount,
      priceCurrency: nft.price.currency,
      availability: 'https://schema.org/InStock',
      url: `${BASE_URL}/nft/${nft.id}`,
    } : undefined,
    additionalProperty: nft.attributes?.map(attr => ({
      '@type': 'PropertyValue',
      name: attr.trait_type,
      value: attr.value,
    })),
  };
}

export function generateCollectionJsonLd(collection: CollectionMetadata) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${BASE_URL}/collection/${collection.address}`,
    name: collection.name,
    description: collection.description,
    image: collection.image,
    url: `${BASE_URL}/collection/${collection.address}`,
    creator: collection.creator ? {
      '@type': 'Person',
      name: collection.creator.name,
      identifier: collection.creator.address,
    } : undefined,
    numberOfItems: collection.stats?.total_supply,
  };
}

export function generateWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': BASE_URL,
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: BASE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${BASE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

// Breadcrumb generator
export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function generateBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// SEO utility functions
export function generateCanonicalUrl(path: string): string {
  return `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function generateImageUrl(imagePath: string): string {
  if (imagePath.startsWith('http')) return imagePath;
  return `${BASE_URL}${imagePath.startsWith('/') ? imagePath : `/${imagePath}`}`;
}

export function truncateDescription(text: string, maxLength: number = 160): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3).trim() + '...';
}

export function sanitizeTitle(title: string): string {
  return title
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

// Robots.txt generator
export function generateRobotsTxt(): string {
  return `
User-agent: *
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: Google-Extended
Disallow: /

Sitemap: ${BASE_URL}/sitemap.xml
  `.trim();
}

// Sitemap generator helper
export interface SitemapUrl {
  url: string;
  lastModified?: Date;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

export function generateSitemapUrls(): SitemapUrl[] {
  return [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/explore`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/collections`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/rankings`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/activity`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.6,
    },
  ];
}
