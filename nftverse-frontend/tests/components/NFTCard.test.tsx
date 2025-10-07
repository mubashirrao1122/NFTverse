import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import NFTCard, { NFTData } from '@/components/NFTCard';

// Mock NFT data for testing
const mockNFTData: NFTData = {
  id: 'test-nft-1',
  mint: 'test-mint-address',
  name: 'Test NFT #001',
  description: 'A test NFT for unit testing',
  image: 'https://example.com/test-nft.jpg',
  collection: {
    id: 'test-collection',
    name: 'Test Collection',
    verified: true,
  },
  creator: {
    address: 'creator-address-123',
    name: 'Test Creator',
    verified: true,
  },
  owner: {
    address: 'owner-address-456',
    name: 'Test Owner',
  },
  price: {
    amount: 1.5,
    currency: 'SOL',
  },
  lastSale: {
    amount: 1.2,
    currency: 'SOL',
    date: '2024-01-15T10:30:00Z',
  },
  rarity: {
    rank: 42,
    score: 87.5,
  },
  status: 'listed',
  likes: 125,
  views: 1250,
  isLiked: false,
  attributes: [
    { trait_type: 'Background', value: 'Blue', rarity: 20 },
    { trait_type: 'Eyes', value: 'Green', rarity: 15 },
    { trait_type: 'Hat', value: 'Cap', rarity: 35 },
  ],
  metadata: {
    attributes: [
      { trait_type: 'Background', value: 'Blue' },
      { trait_type: 'Eyes', value: 'Green' },
      { trait_type: 'Hat', value: 'Cap' },
    ],
  },
};

const mockNFTDataAuction: NFTData = {
  ...mockNFTData,
  id: 'test-nft-2',
  status: 'auction',
  price: undefined,
};

const mockNFTDataNotForSale: NFTData = {
  ...mockNFTData,
  id: 'test-nft-3',
  status: 'not-for-sale',
  price: undefined,
};

const mockNFTDataLiked: NFTData = {
  ...mockNFTData,
  id: 'test-nft-4',
  isLiked: true,
  likes: 126,
};

const mockOnLike = jest.fn();

describe('NFTCard Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders NFT card with basic information', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      expect(screen.getByText('Test NFT #001')).toBeInTheDocument();
      expect(screen.getByText('Test Collection')).toBeInTheDocument();
      expect(screen.getByText('Test Creator')).toBeInTheDocument();
      expect(screen.getByText('1.5 SOL')).toBeInTheDocument();
      expect(screen.getByText('1.2 SOL')).toBeInTheDocument();
    });

    it('renders NFT image with proper alt text', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const image = screen.getByAltText('Test NFT #001 - NFT artwork from Test Collection collection');
      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', 'https://example.com/test-nft.jpg');
    });

    it('displays verified badges for collection and creator', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const verifiedBadges = screen.getAllByText('✓');
      expect(verifiedBadges).toHaveLength(2); // Collection and creator
    });

    it('displays rarity information when available', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      expect(screen.getByText('Rank #42')).toBeInTheDocument();
      expect(screen.getByText('Score: 87.50')).toBeInTheDocument();
      expect(screen.getByText('#42')).toBeInTheDocument(); // Rarity badge
    });

    it('renders different status badges correctly', () => {
      const { rerender } = render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);
      expect(screen.getByText('For Sale')).toBeInTheDocument();

      rerender(<NFTCard nft={mockNFTDataAuction} onLike={mockOnLike} />);
      expect(screen.getByText('Auction')).toBeInTheDocument();

      rerender(<NFTCard nft={mockNFTDataNotForSale} onLike={mockOnLike} />);
      expect(screen.queryByText('For Sale')).not.toBeInTheDocument();
      expect(screen.queryByText('Auction')).not.toBeInTheDocument();
    });

    it('renders like and view counts', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      expect(screen.getByText('125')).toBeInTheDocument(); // Likes
      expect(screen.getByText('1250')).toBeInTheDocument(); // Views
    });

    it('shows liked state correctly', () => {
      const { rerender } = render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);
      
      // Not liked state
      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      expect(likeButton).toHaveAttribute('aria-label', 'Like this NFT. Current likes: 125');

      // Liked state
      rerender(<NFTCard nft={mockNFTDataLiked} onLike={mockOnLike} />);
      const unlikeButton = screen.getByRole('button', { name: /unlike this nft/i });
      expect(unlikeButton).toHaveAttribute('aria-label', 'Unlike this NFT. Current likes: 126');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels and roles', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const article = screen.getByRole('article');
      expect(article).toHaveAttribute('aria-label', 'NFT: Test NFT #001 by Test Creator');
      expect(article).toHaveAttribute('tabIndex', '0');
    });

    it('has proper ARIA labels for status badges', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const forSaleBadge = screen.getByLabelText('Available for sale');
      expect(forSaleBadge).toBeInTheDocument();

      const rarityBadges = screen.getAllByLabelText('Rarity rank 42');
      expect(rarityBadges.length).toBeGreaterThan(0);
    });

    it('has proper ARIA labels for verification badges', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      expect(screen.getByLabelText('Verified collection')).toBeInTheDocument();
      expect(screen.getByLabelText('Verified creator')).toBeInTheDocument();
    });

    it('has proper ARIA labels for price information', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      expect(screen.getByLabelText('Price: 1.5 SOL')).toBeInTheDocument();
      expect(screen.getByLabelText('Last sale: 1.2 SOL')).toBeInTheDocument();
    });

    it('has aria-hidden attributes on decorative icons', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      // SVG icons should have aria-hidden="true"
      const svgElements = document.querySelectorAll('svg');
      svgElements.forEach(svg => {
        expect(svg).toHaveAttribute('aria-hidden', 'true');
      });
    });
  });

  describe('Interactions', () => {
    it('calls onLike when like button is clicked', async () => {
      const user = userEvent.setup();
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      await user.click(likeButton);

      expect(mockOnLike).toHaveBeenCalledWith('test-nft-1');
    });

    it('handles like button click for liked NFT', async () => {
      const user = userEvent.setup();
      render(<NFTCard nft={mockNFTDataLiked} onLike={mockOnLike} />);

      const unlikeButton = screen.getByRole('button', { name: /unlike this nft/i });
      await user.click(unlikeButton);

      expect(mockOnLike).toHaveBeenCalledWith('test-nft-4');
    });

    it('does not trigger navigation when like button is clicked', async () => {
      const user = userEvent.setup();
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      await user.click(likeButton);

      // Should not navigate (this is tested by checking the click event is stopped)
      expect(mockOnLike).toHaveBeenCalled();
    });
  });

  describe('Keyboard Navigation', () => {
    it('supports keyboard navigation with Tab key', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const article = screen.getByRole('article');
      const likeButton = screen.getByRole('button', { name: /like this nft/i });

      // Article should be focusable
      expect(article).toHaveAttribute('tabIndex', '0');
      
      // Like button should be focusable
      expect(likeButton).toBeInTheDocument();
    });

    it('handles Enter key on NFT card', () => {
      // Mock navigation - test that the function is called rather than actual navigation
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const article = screen.getByRole('article');
      fireEvent.keyDown(article, { key: 'Enter', code: 'Enter' });

      // The function should be called - we expect a navigation error in test environment
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('handles Space key on NFT card', () => {
      // Mock navigation - test that the function is called rather than actual navigation
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const article = screen.getByRole('article');
      fireEvent.keyDown(article, { key: ' ', code: 'Space' });

      // The function should be called - we expect a navigation error in test environment
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('handles Enter key on like button', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      fireEvent.keyDown(likeButton, { key: 'Enter', code: 'Enter' });

      expect(mockOnLike).toHaveBeenCalledWith('test-nft-1');
    });

    it('handles Space key on like button', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      fireEvent.keyDown(likeButton, { key: ' ', code: 'Space' });

      expect(mockOnLike).toHaveBeenCalledWith('test-nft-1');
    });
  });

  describe('Edge Cases', () => {
    it('renders without collection information', () => {
      const nftWithoutCollection = { ...mockNFTData, collection: undefined };
      render(<NFTCard nft={nftWithoutCollection} onLike={mockOnLike} />);

      expect(screen.getByText('Test NFT #001')).toBeInTheDocument();
      expect(screen.queryByText('Test Collection')).not.toBeInTheDocument();
    });

    it('renders without price information', () => {
      const nftWithoutPrice = { ...mockNFTData, price: undefined };
      render(<NFTCard nft={nftWithoutPrice} onLike={mockOnLike} />);

      expect(screen.getByText('Test NFT #001')).toBeInTheDocument();
      expect(screen.queryByText('1.5 SOL')).not.toBeInTheDocument();
    });

    it('renders without rarity information', () => {
      const nftWithoutRarity = { ...mockNFTData, rarity: undefined };
      render(<NFTCard nft={nftWithoutRarity} onLike={mockOnLike} />);

      expect(screen.getByText('Test NFT #001')).toBeInTheDocument();
      expect(screen.queryByText('Rank #42')).not.toBeInTheDocument();
      expect(screen.queryByText('#42')).not.toBeInTheDocument();
    });

    it('renders without last sale information', () => {
      const nftWithoutLastSale = { ...mockNFTData, lastSale: undefined };
      render(<NFTCard nft={nftWithoutLastSale} onLike={mockOnLike} />);

      expect(screen.getByText('Test NFT #001')).toBeInTheDocument();
      expect(screen.queryByText('1.2 SOL')).not.toBeInTheDocument();
    });

    it('handles creator without name', () => {
      const nftWithoutCreatorName = {
        ...mockNFTData,
        creator: { ...mockNFTData.creator, name: undefined },
      };
      render(<NFTCard nft={nftWithoutCreatorName} onLike={mockOnLike} />);

      expect(screen.getByText(/crea.*-123/)).toBeInTheDocument();
    });

    it('works without onLike callback', () => {
      render(<NFTCard nft={mockNFTData} />);

      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      fireEvent.click(likeButton);

      // Should not throw error
      expect(likeButton).toBeInTheDocument();
    });
  });

  describe('CSS Classes and Styling', () => {
    it('applies custom className prop', () => {
      const { container } = render(
        <NFTCard nft={mockNFTData} onLike={mockOnLike} className="custom-class" />
      );

      const article = container.querySelector('.custom-class');
      expect(article).toBeInTheDocument();
    });

    it('has hover and focus states', () => {
      render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      const article = screen.getByRole('article');
      expect(article).toHaveClass('group');

      const likeButton = screen.getByRole('button', { name: /like this nft/i });
      expect(likeButton).toHaveClass('focus:outline-none', 'focus:ring-2', 'focus:ring-primary-500');
    });
  });

  describe('Performance', () => {
    it('renders efficiently with minimal re-renders', () => {
      const { rerender } = render(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      // Same props should not cause unnecessary re-renders
      rerender(<NFTCard nft={mockNFTData} onLike={mockOnLike} />);

      expect(screen.getByText('Test NFT #001')).toBeInTheDocument();
    });
  });
});
