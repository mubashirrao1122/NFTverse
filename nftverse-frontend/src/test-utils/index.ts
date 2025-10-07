import { render, RenderOptions, RenderResult } from '@testing-library/react';
import { ReactElement, ReactNode } from 'react';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AccessibilityProvider } from '../contexts/AccessibilityContext';
import { AnalyticsProvider } from '../contexts/AnalyticsContext';

// Mock wallet adapter
const mockWalletContext = {
  wallet: null,
  publicKey: null,
  connecting: false,
  connected: false,
  disconnecting: false,
  connect: jest.fn(),
  disconnect: jest.fn(),
  sendTransaction: jest.fn(),
  signTransaction: jest.fn(),
  signAllTransactions: jest.fn(),
  signMessage: jest.fn(),
};

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} />;
  },
}));

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
    img: ({ children, ...props }: any) => <img {...props}>{children}</img>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    a: ({ children, ...props }: any) => <a {...props}>{children}</a>,
  },
  AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAnimation: () => ({
    start: jest.fn(),
    stop: jest.fn(),
    set: jest.fn(),
  }),
}));

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  observe() {}
  disconnect() {}
  unobserve() {}
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  observe() {}
  disconnect() {}
  unobserve() {}
};

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock performance
Object.defineProperty(window, 'performance', {
  writable: true,
  value: {
    now: jest.fn(() => Date.now()),
    getEntries: jest.fn(() => []),
    getEntriesByType: jest.fn(() => []),
    getEntriesByName: jest.fn(() => []),
    mark: jest.fn(),
    measure: jest.fn(),
    clearMarks: jest.fn(),
    clearMeasures: jest.fn(),
  },
});

// Mock clipboard API
Object.defineProperty(navigator, 'clipboard', {
  writable: true,
  value: {
    writeText: jest.fn(() => Promise.resolve()),
    readText: jest.fn(() => Promise.resolve('')),
  },
});

// Test wrapper with all providers
interface AllTheProvidersProps {
  children: ReactNode;
}

const AllTheProviders = ({ children }: AllTheProvidersProps) => {
  return (
    <AnalyticsProvider config={{ debug: false }}>
      <ThemeProvider>
        <AccessibilityProvider>
          {children}
        </AccessibilityProvider>
      </ThemeProvider>
    </AnalyticsProvider>
  );
};

// Custom render function
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
): RenderResult => render(ui, { wrapper: AllTheProviders, ...options });

// Re-export everything
export * from '@testing-library/react';
export { customRender as render };

// Helper functions for testing
export const createMockNFT = (overrides = {}) => ({
  id: 'test-nft-1',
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

// Accessibility testing utilities
export const checkAccessibility = async (container: HTMLElement) => {
  const { axe } = await import('@axe-core/react');
  const results = await axe(container);
  return results;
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
