// Helper functions for testing
export const createMockNFT = (overrides = {}) => ({
  id: 'test-nft-1',
  mint: 'test-mint-address',
  name: 'Test NFT',
  description: 'A test NFT for unit tests',
  image: 'https://example.com/nft.jpg',
  animation_url: null,
  external_url: 'https://example.com',
  attributes: [
    { trait_type: 'Background', value: 'Blue' },
    { trait_type: 'Eyes', value: 'Laser' },
  ],
  creator: {
    address: '11111111111111111111111111111112',
    name: 'Test Creator',
    verified: true,
  },
  owner: {
    address: '11111111111111111111111111111113',
    name: 'Test Owner',
  },
  collection: {
    address: 'collection123',
    name: 'Test Collection',
    verified: true,
    description: 'A test collection',
    image: 'https://example.com/collection.jpg',
    floor_price: 1.5,
    volume_24h: 100,
    items: 10000,
    owners: 5000,
  },
  rarity: {
    rank: 150,
    score: 85.5,
  },
  price_history: [
    { price: 1.2, date: '2024-01-01', event_type: 'sale' },
    { price: 1.8, date: '2024-01-02', event_type: 'sale' },
  ],
  current_price: 2.0,
  currency: 'SOL',
  is_listed: true,
  listing_type: 'fixed_price',
  status: 'verified',
  likes: 42,
  views: 156,
  last_sale: {
    price: 1.8,
    date: '2024-01-02',
  },
  ...overrides,
});

export const createMockCollection = (overrides = {}) => ({
  address: 'collection123',
  name: 'Test Collection',
  description: 'A test collection for unit tests',
  image: 'https://example.com/collection.jpg',
  banner_image: 'https://example.com/banner.jpg',
  verified: true,
  creator: {
    address: '11111111111111111111111111111112',
    name: 'Test Creator',
    verified: true,
  },
  stats: {
    total_supply: 10000,
    owners: 5000,
    floor_price: 1.5,
    volume_24h: 100,
    volume_7d: 500,
    volume_30d: 2000,
    volume_total: 50000,
    sales_24h: 25,
    average_price: 2.5,
    market_cap: 25000,
  },
  social_links: {
    website: 'https://testcollection.com',
    twitter: 'https://twitter.com/testcollection',
    discord: 'https://discord.gg/testcollection',
  },
  royalty_percentage: 5,
  ...overrides,
});

export const createMockUser = (overrides = {}) => ({
  address: '11111111111111111111111111111112',
  name: 'Test User',
  bio: 'A test user profile',
  avatar: 'https://example.com/avatar.jpg',
  banner: 'https://example.com/banner.jpg',
  verified: true,
  social_links: {
    website: 'https://testuser.com',
    twitter: 'https://twitter.com/testuser',
    instagram: 'https://instagram.com/testuser',
  },
  stats: {
    nfts_owned: 150,
    nfts_created: 25,
    collections_created: 3,
    sales_volume: 1000,
    purchases_volume: 800,
  },
  joined_date: '2023-01-01',
  ...overrides,
});

export const createMockTransaction = (overrides = {}) => ({
  id: 'tx123',
  type: 'sale',
  nft: createMockNFT(),
  from: {
    address: '11111111111111111111111111111112',
    name: 'Seller',
  },
  to: {
    address: '11111111111111111111111111111113',
    name: 'Buyer',
  },
  amount: 2.5,
  currency: 'SOL',
  timestamp: '2024-01-01T12:00:00Z',
  transaction_hash: 'hash123',
  status: 'confirmed',
  fees: {
    marketplace: 0.05,
    royalty: 0.125,
    total: 0.175,
  },
  ...overrides,
});

// Wait utilities
export const waitForLoadingToFinish = () => 
  new Promise(resolve => setTimeout(resolve, 0));

// Mock API responses
export const mockAPIResponse = function<T>(data: T, delay = 0) {
  return new Promise<T>(resolve => setTimeout(() => resolve(data), delay));
};

// Error testing utilities
export const expectToThrow = async (fn: () => Promise<any>, errorMessage?: string) => {
  let error: Error | null = null;
  try {
    await fn();
  } catch (e) {
    error = e as Error;
  }
  expect(error).toBeTruthy();
  if (errorMessage) {
    expect(error?.message).toContain(errorMessage);
  }
};

// Performance testing utilities
export const measureRenderTime = (renderFn: () => void) => {
  const start = performance.now();
  renderFn();
  const end = performance.now();
  return end - start;
};

// Form testing utilities
export const fillFormField = (
  container: HTMLElement,
  fieldName: string,
  value: string
) => {
  const field = container.querySelector(`[name="${fieldName}"]`) as HTMLInputElement;
  if (!field) throw new Error(`Field ${fieldName} not found`);
  
  field.value = value;
  field.dispatchEvent(new Event('change', { bubbles: true }));
  field.dispatchEvent(new Event('input', { bubbles: true }));
};

export const submitForm = (container: HTMLElement) => {
  const form = container.querySelector('form');
  if (!form) throw new Error('Form not found');
  
  form.dispatchEvent(new Event('submit', { bubbles: true }));
};

// Local storage testing utilities
export const mockLocalStorage = () => {
  const store: Record<string, string> = {};
  
  return {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      Object.keys(store).forEach(key => delete store[key]);
    }),
  };
};

// Setup and teardown helpers
export const setupTestEnvironment = () => {
  // Mock localStorage
  Object.defineProperty(window, 'localStorage', {
    value: mockLocalStorage(),
  });

  // Mock sessionStorage
  Object.defineProperty(window, 'sessionStorage', {
    value: mockLocalStorage(),
  });

  // Clear all mocks
  jest.clearAllMocks();
};

export const teardownTestEnvironment = () => {
  jest.restoreAllMocks();
  jest.clearAllTimers();
};
