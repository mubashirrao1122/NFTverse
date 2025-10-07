import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import ThemeToggle from '@/components/ThemeToggle';

// Mock next-themes
const mockSetTheme = jest.fn();
const mockUseTheme = {
  theme: 'light',
  setTheme: mockSetTheme,
  themes: ['light', 'dark', 'system'],
};

jest.mock('next-themes', () => ({
  useTheme: () => mockUseTheme,
}));

describe('ThemeToggle Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders theme toggle button', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button', { name: /switch theme/i });
    expect(button).toBeInTheDocument();
  });

  it('displays current theme icon', () => {
    render(<ThemeToggle />);
    
    // Should show sun icon for light theme
    const sunIcon = screen.getByTestId('sun-icon');
    expect(sunIcon).toBeInTheDocument();
  });

  it('cycles through themes when clicked', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button', { name: /switch theme/i });
    
    // Click to switch to dark theme
    await user.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith('dark');
    
    // Update mock to dark theme
    mockUseTheme.theme = 'dark';
    
    // Click to switch to system theme
    await user.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith('system');
    
    // Update mock to system theme
    mockUseTheme.theme = 'system';
    
    // Click to switch back to light theme
    await user.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith('light');
  });

  it('shows different icons for different themes', () => {
    // Test dark theme
    mockUseTheme.theme = 'dark';
    const { rerender } = render(<ThemeToggle />);
    expect(screen.getByTestId('moon-icon')).toBeInTheDocument();
    
    // Test system theme
    mockUseTheme.theme = 'system';
    rerender(<ThemeToggle />);
    expect(screen.getByTestId('computer-icon')).toBeInTheDocument();
    
    // Test light theme
    mockUseTheme.theme = 'light';
    rerender(<ThemeToggle />);
    expect(screen.getByTestId('sun-icon')).toBeInTheDocument();
  });

  it('has proper accessibility attributes', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('supports keyboard navigation', () => {
    render(<ThemeToggle />);
    
    const button = screen.getByRole('button');
    fireEvent.keyDown(button, { key: 'Enter' });
    
    expect(mockSetTheme).toHaveBeenCalled();
  });
});
