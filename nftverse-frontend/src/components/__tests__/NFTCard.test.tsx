import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NFTCard from '../NFTCard';
import { createMockNFT } from '../../test-utils/helpers';

describe('NFTCard', () => {
  const mockNFT = createMockNFT();
  const mockOnLike = jest.fn();
  const mockOnShare = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders NFT information correctly', () => {
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    expect(screen.getByText(mockNFT.name)).toBeInTheDocument();
    expect(screen.getByText(mockNFT.collection.name)).toBeInTheDocument();
    expect(screen.getByText(`${mockNFT.current_price} SOL`)).toBeInTheDocument();
    expect(screen.getByAltText(mockNFT.name)).toBeInTheDocument();
  });

  it('displays rarity information when available', () => {
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    expect(screen.getByText(`#${mockNFT.rarity.rank}`)).toBeInTheDocument();
  });

  it('shows verified badge for verified collections', () => {
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    expect(screen.getByLabelText(/verified collection/i)).toBeInTheDocument();
  });

  it('handles like button click', async () => {
    const user = userEvent.setup();
    
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    const likeButton = screen.getByLabelText(/like nft/i);
    await user.click(likeButton);

    expect(mockOnLike).toHaveBeenCalledWith(mockNFT.id);
  });

  it('handles share button click', async () => {
    const user = userEvent.setup();
    
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    const shareButton = screen.getByLabelText(/share nft/i);
    await user.click(shareButton);

    expect(mockOnShare).toHaveBeenCalledWith(mockNFT.id);
  });

  it('navigates to NFT detail page on card click', async () => {
    const user = userEvent.setup();
    
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    const cardLink = screen.getByRole('link', { name: new RegExp(mockNFT.name, 'i') });
    expect(cardLink).toHaveAttribute('href', `/nft/${mockNFT.id}`);
  });

  it('displays listing status correctly', () => {
    const listedNFT = createMockNFT({ is_listed: true });
    
    render(
      <NFTCard
        nft={listedNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    expect(screen.getByText(/buy now/i)).toBeInTheDocument();
  });

  it('shows auction badge for auction listings', () => {
    const auctionNFT = createMockNFT({ 
      is_listed: true, 
      listing_type: 'auction' 
    });
    
    render(
      <NFTCard
        nft={auctionNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    expect(screen.getByText(/auction/i)).toBeInTheDocument();
  });

  it('handles loading state', () => {
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
        isLoading={true}
      />
    );

    // Should show skeleton or loading state
    expect(screen.getByTestId('nft-card-skeleton')).toBeInTheDocument();
  });

  it('handles error state when image fails to load', async () => {
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    const image = screen.getByAltText(mockNFT.name);
    fireEvent.error(image);

    await waitFor(() => {
      expect(screen.getByText(/failed to load image/i)).toBeInTheDocument();
    });
  });

  it('supports keyboard navigation', async () => {
    const user = userEvent.setup();
    
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    const likeButton = screen.getByLabelText(/like nft/i);
    
    // Tab to like button and press Enter
    await user.tab();
    await user.keyboard('{Enter}');

    expect(mockOnLike).toHaveBeenCalledWith(mockNFT.id);
  });

  it('is accessible', async () => {
    const { container } = render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    // Check for proper ARIA labels and roles
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.getByLabelText(/like nft/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/share nft/i)).toBeInTheDocument();
    
    // Image should have alt text
    const image = screen.getByAltText(mockNFT.name);
    expect(image).toBeInTheDocument();
  });

  it('displays attributes when expanded', async () => {
    const user = userEvent.setup();
    
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
        showAttributes={true}
      />
    );

    // Attributes should be visible
    expect(screen.getByText('Background')).toBeInTheDocument();
    expect(screen.getByText('Blue')).toBeInTheDocument();
    expect(screen.getByText('Eyes')).toBeInTheDocument();
    expect(screen.getByText('Laser')).toBeInTheDocument();
  });

  it('handles different card sizes', () => {
    const { rerender } = render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
        size="sm"
      />
    );

    expect(screen.getByTestId('nft-card')).toHaveClass('nft-card-sm');

    rerender(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
        size="lg"
      />
    );

    expect(screen.getByTestId('nft-card')).toHaveClass('nft-card-lg');
  });

  it('shows owner information when provided', () => {
    render(
      <NFTCard
        nft={mockNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
        showOwner={true}
      />
    );

    expect(screen.getByText(/owned by/i)).toBeInTheDocument();
    expect(screen.getByText(mockNFT.owner.name)).toBeInTheDocument();
  });

  it('displays price in different currencies', () => {
    const ethNFT = createMockNFT({ 
      current_price: 0.5, 
      currency: 'ETH' 
    });
    
    render(
      <NFTCard
        nft={ethNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    expect(screen.getByText('0.5 ETH')).toBeInTheDocument();
  });

  it('handles very long NFT names gracefully', () => {
    const longNameNFT = createMockNFT({ 
      name: 'This is a very long NFT name that should be truncated or wrapped properly to maintain layout' 
    });
    
    render(
      <NFTCard
        nft={longNameNFT}
        onLike={mockOnLike}
        onShare={mockOnShare}
      />
    );

    const nameElement = screen.getByText(longNameNFT.name);
    expect(nameElement).toBeInTheDocument();
    // Should have proper text truncation or wrapping
    expect(nameElement).toHaveClass(/truncate|break-words/);
  });
});
