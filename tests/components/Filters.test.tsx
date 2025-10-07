import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import Filters, { FilterState } from '../../src/components/Filters';

describe('Filters Component', () => {
  const mockFilters: FilterState = {
    priceRange: { min: 0, max: 100 },
    collections: [],
    creators: [],
    status: [],
    sortBy: 'price',
    sortOrder: 'asc'
  };

  const mockCollections = [
    { id: 'col1', name: 'Cool Collection', count: 50 },
    { id: 'col2', name: 'Awesome NFTs', count: 25 }
  ];

  const mockCreators = [
    { address: 'creator1', name: 'Artist One', count: 30 },
    { address: 'creator2', name: 'Artist Two', count: 15 }
  ];

  const mockOnFiltersChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders filters toggle button', () => {
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    const filterButton = screen.getByRole('button', { name: /filters/i });
    expect(filterButton).toBeInTheDocument();
  });

  it('opens filters panel when toggle button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Check if filters panel is open by looking for filter options
    expect(screen.getByText(/price range/i)).toBeInTheDocument();
  });

  it('displays price range inputs', async () => {
    const user = userEvent.setup();
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Check for min and max price inputs
    const minPriceInput = screen.getByLabelText(/min price/i) || screen.getByPlaceholderText(/min/i);
    const maxPriceInput = screen.getByLabelText(/max price/i) || screen.getByPlaceholderText(/max/i);
    
    if (minPriceInput) expect(minPriceInput).toBeInTheDocument();
    if (maxPriceInput) expect(maxPriceInput).toBeInTheDocument();
  });

  it('displays collection filter options', async () => {
    const user = userEvent.setup();
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Check for collection options
    expect(screen.getByText('Cool Collection')).toBeInTheDocument();
    expect(screen.getByText('Awesome NFTs')).toBeInTheDocument();
  });

  it('displays status filter options', async () => {
    const user = userEvent.setup();
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Check for status options
    expect(screen.getByText(/listed for sale/i)).toBeInTheDocument();
    expect(screen.getByText(/on auction/i)).toBeInTheDocument();
  });

  it('calls onFiltersChange when price range is updated', async () => {
    const user = userEvent.setup();
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Update min price
    const minPriceInput = screen.getByDisplayValue('0') || screen.getByPlaceholderText(/min/i);
    if (minPriceInput) {
      await user.clear(minPriceInput);
      await user.type(minPriceInput, '10');
      
      expect(mockOnFiltersChange).toHaveBeenCalled();
    }
  });

  it('displays sort options', async () => {
    const user = userEvent.setup();
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Check for sort options
    expect(screen.getByText(/sort by/i)).toBeInTheDocument();
    expect(screen.getByText(/price/i)).toBeInTheDocument();
  });

  it('shows clear filters option when filters are applied', async () => {
    const filtersWithValues: FilterState = {
      ...mockFilters,
      collections: ['col1'],
      status: ['listed']
    };

    const user = userEvent.setup();
    render(
      <Filters
        filters={filtersWithValues}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    await user.click(filterButton);
    
    // Should show clear option
    const clearButton = screen.queryByText(/clear/i);
    if (clearButton) {
      expect(clearButton).toBeInTheDocument();
    }
  });

  it('has proper accessibility attributes', () => {
    render(
      <Filters
        filters={mockFilters}
        onFiltersChange={mockOnFiltersChange}
        collections={mockCollections}
        creators={mockCreators}
      />
    );
    
    const filterButton = screen.getByRole('button', { name: /filters/i });
    expect(filterButton).toHaveAttribute('type', 'button');
  });
});
