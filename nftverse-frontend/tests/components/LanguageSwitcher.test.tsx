import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import LanguageSwitcher from '@/components/LanguageSwitcher';

// Mock react-i18next
const mockChangeLanguage = jest.fn();
const mockUseTranslation = {
  i18n: {
    language: 'en',
    changeLanguage: mockChangeLanguage,
  },
};

jest.mock('react-i18next', () => ({
  useTranslation: () => mockUseTranslation,
}));

describe('LanguageSwitcher Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders language switcher button', () => {
    render(<LanguageSwitcher />);
    
    const button = screen.getByRole('button', { name: /change language/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('🇺🇸');
    expect(button).toHaveTextContent('English');
  });

  it('opens language menu when clicked', async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher />);
    
    const button = screen.getByRole('button', { name: /change language/i });
    await user.click(button);
    
    // Menu should be visible
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('Español')).toBeInTheDocument();
    expect(screen.getByText('中文')).toBeInTheDocument();
  });

  it('changes language when option is selected', async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher />);
    
    // Open menu
    const button = screen.getByRole('button', { name: /change language/i });
    await user.click(button);
    
    // Click Spanish option
    const spanishOption = screen.getByText('Español');
    await user.click(spanishOption);
    
    expect(mockChangeLanguage).toHaveBeenCalledWith('es');
  });

  it('shows current language as selected', async () => {
    const user = userEvent.setup();
    render(<LanguageSwitcher />);
    
    // Open menu
    const button = screen.getByRole('button', { name: /change language/i });
    await user.click(button);
    
    // English should be marked as current
    const englishOption = screen.getByText('English').closest('button');
    expect(englishOption).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('✓')).toBeInTheDocument();
  });

  it('displays different languages correctly', () => {
    // Test Spanish
    mockUseTranslation.i18n.language = 'es';
    const { rerender } = render(<LanguageSwitcher />);
    expect(screen.getByText('🇪🇸')).toBeInTheDocument();
    expect(screen.getByText('Español')).toBeInTheDocument();
    
    // Test Chinese
    mockUseTranslation.i18n.language = 'zh';
    rerender(<LanguageSwitcher />);
    expect(screen.getByText('🇨🇳')).toBeInTheDocument();
    expect(screen.getByText('中文')).toBeInTheDocument();
  });

  it('has proper accessibility attributes', () => {
    render(<LanguageSwitcher />);
    
    const button = screen.getByRole('button', { name: /change language/i });
    expect(button).toHaveAttribute('aria-label', 'Change language');
  });

  it('supports keyboard navigation', async () => {
    render(<LanguageSwitcher />);
    
    // Tab to button and press Enter
    const button = screen.getByRole('button', { name: /change language/i });
    button.focus();
    fireEvent.keyDown(button, { key: 'Enter' });
    
    // Menu should open
    await waitFor(() => {
      expect(screen.getByText('Español')).toBeInTheDocument();
    });
    
    // Press Enter on Spanish option
    const spanishOption = screen.getByText('Español');
    fireEvent.keyDown(spanishOption, { key: 'Enter' });
    
    expect(mockChangeLanguage).toHaveBeenCalledWith('es');
  });
});
