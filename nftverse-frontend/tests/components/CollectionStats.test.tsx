import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CollectionStatsComponent, { CollectionStats } from '@/components/CollectionStats';

const mockStats: CollectionStats = {
  totalVolume: 15420.5,
  floorPrice: 1.2,
  listedCount: 234,
  totalSupply: 10000,
  owners: 7820,
  averagePrice: 2.1,
  volume24h: 45.2,
  priceChange24h: 5.7,
};

describe('CollectionStats Component', () => {
  it('renders all stats correctly', () => {
    render(<CollectionStatsComponent stats={mockStats} />);
    
    // Check main stats
    expect(screen.getByText('15,420.5 SOL')).toBeInTheDocument();
    expect(screen.getByText('1.2 SOL')).toBeInTheDocument();
    expect(screen.getByText('234')).toBeInTheDocument();
    expect(screen.getByText('10,000')).toBeInTheDocument();
    
    // Check labels
    expect(screen.getByText('Total Volume')).toBeInTheDocument();
    expect(screen.getByText('Floor Price')).toBeInTheDocument();
    expect(screen.getByText('Listed')).toBeInTheDocument();
    expect(screen.getByText('Items')).toBeInTheDocument();
  });

  it('shows price change indicators', () => {
    render(<CollectionStatsComponent stats={mockStats} />);
    
    // Should show positive change indicator
    expect(screen.getByText('+5.7%')).toBeInTheDocument();
    expect(screen.getByText('↗')).toBeInTheDocument();
  });

  it('shows negative price change correctly', () => {
    const statsWithNegativeChange = {
      ...mockStats,
      priceChange24h: -3.2,
    };
    
    render(<CollectionStatsComponent stats={statsWithNegativeChange} />);
    
    expect(screen.getByText('-3.2%')).toBeInTheDocument();
    expect(screen.getByText('↘')).toBeInTheDocument();
  });

  it('handles zero price change', () => {
    const statsWithZeroChange = {
      ...mockStats,
      priceChange24h: 0,
    };
    
    render(<CollectionStatsComponent stats={statsWithZeroChange} />);
    
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('→')).toBeInTheDocument();
  });

  it('displays loading state', () => {
    render(<CollectionStatsComponent stats={{} as CollectionStats} loading={true} />);
    
    // Should show loading skeletons
    const skeletons = screen.getAllByTestId('skeleton');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('applies custom className', () => {
    const { container } = render(
      <CollectionStatsComponent stats={mockStats} className="custom-stats" />
    );
    
    expect(container.firstChild).toHaveClass('custom-stats');
  });

  it('shows additional details section', () => {
    render(<CollectionStatsComponent stats={mockStats} />);
    
    // Check additional stats
    expect(screen.getByText('7,820')).toBeInTheDocument(); // owners
    expect(screen.getByText('2.1 SOL')).toBeInTheDocument(); // average price
    expect(screen.getByText('45.2 SOL')).toBeInTheDocument(); // 24h volume
  });

  it('formats large numbers correctly', () => {
    const statsWithLargeNumbers = {
      ...mockStats,
      totalVolume: 1234567.89,
      totalSupply: 50000,
    };
    
    render(<CollectionStatsComponent stats={statsWithLargeNumbers} />);
    
    expect(screen.getByText('1,234,567.89 SOL')).toBeInTheDocument();
    expect(screen.getByText('50,000')).toBeInTheDocument();
  });

  it('handles missing stats gracefully', () => {
    const partialStats = {
      totalVolume: 100,
      floorPrice: 1.0,
    } as CollectionStats;
    
    render(<CollectionStatsComponent stats={partialStats} />);
    
    // Should not crash and show available stats
    expect(screen.getByText('100 SOL')).toBeInTheDocument();
    expect(screen.getByText('1 SOL')).toBeInTheDocument();
  });

  it('has proper accessibility attributes', () => {
    render(<CollectionStatsComponent stats={mockStats} />);
    
    // Check for proper structure
    const statsContainer = screen.getByRole('region');
    expect(statsContainer).toBeInTheDocument();
    
    // Check for stat labels
    const statItems = screen.getAllByRole('listitem');
    expect(statItems.length).toBeGreaterThan(0);
  });
});
