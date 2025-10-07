'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

interface AccessibilityPreferences {
  reduceMotion: boolean;
  highContrast: boolean;
  largeFonts: boolean;
  keyboardNavigation: boolean;
  screenReaderOptimized: boolean;
  focusIndicators: boolean;
  autoplayMedia: boolean;
}

interface AccessibilityContextType {
  preferences: AccessibilityPreferences;
  updatePreference: <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K]
  ) => void;
  resetPreferences: () => void;
  announceToScreenReader: (message: string, priority?: 'polite' | 'assertive') => void;
  setFocusTrap: (element: HTMLElement | null) => void;
  focusManagement: {
    currentFocusIndex: number;
    focusableElements: HTMLElement[];
    focusNext: () => void;
    focusPrevious: () => void;
    focusFirst: () => void;
    focusLast: () => void;
  };
}

const defaultPreferences: AccessibilityPreferences = {
  reduceMotion: false,
  highContrast: false,
  largeFonts: false,
  keyboardNavigation: true,
  screenReaderOptimized: false,
  focusIndicators: true,
  autoplayMedia: false,
};

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

interface AccessibilityProviderProps {
  children: React.ReactNode;
  storageKey?: string;
}

export function AccessibilityProvider({ 
  children, 
  storageKey = 'nftverse-accessibility' 
}: AccessibilityProviderProps) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(defaultPreferences);
  const [focusableElements, setFocusableElements] = useState<HTMLElement[]>([]);
  const [currentFocusIndex, setCurrentFocusIndex] = useState(-1);
  const [focusTrapElement, setFocusTrapElement] = useState<HTMLElement | null>(null);

  // Screen reader announcement area
  const announceToScreenReader = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (typeof window === 'undefined') return;

    // Remove existing announcement elements
    const existingAnnouncement = document.getElementById('accessibility-announcement');
    if (existingAnnouncement) {
      existingAnnouncement.remove();
    }

    // Create new announcement element
    const announcement = document.createElement('div');
    announcement.id = 'accessibility-announcement';
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only absolute -left-[10000px] w-[1px] h-[1px] overflow-hidden';
    announcement.textContent = message;

    document.body.appendChild(announcement);

    // Remove after announcement
    setTimeout(() => {
      announcement.remove();
    }, 1000);
  }, []);

  // Update preferences and persist to storage
  const updatePreference = useCallback(<K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K]
  ) => {
    setPreferences(prev => {
      const updated = { ...prev, [key]: value };
      
      if (typeof window !== 'undefined') {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      }
      
      return updated;
    });

    // Apply system-level changes
    if (typeof window !== 'undefined') {
      const root = document.documentElement;
      
      switch (key) {
        case 'reduceMotion':
          root.style.setProperty('--animation-duration', value ? '0ms' : '');
          root.style.setProperty('--transition-duration', value ? '0ms' : '');
          break;
        case 'highContrast':
          root.classList.toggle('high-contrast', value as boolean);
          break;
        case 'largeFonts':
          root.classList.toggle('large-fonts', value as boolean);
          break;
        case 'focusIndicators':
          root.classList.toggle('enhanced-focus', value as boolean);
          break;
      }
    }

    announceToScreenReader(`${key} ${value ? 'enabled' : 'disabled'}`);
  }, [storageKey, announceToScreenReader]);

  // Reset all preferences
  const resetPreferences = useCallback(() => {
    setPreferences(defaultPreferences);
    
    if (typeof window !== 'undefined') {
      localStorage.removeItem(storageKey);
      const root = document.documentElement;
      root.classList.remove('high-contrast', 'large-fonts', 'enhanced-focus');
      root.style.removeProperty('--animation-duration');
      root.style.removeProperty('--transition-duration');
    }

    announceToScreenReader('Accessibility preferences reset to default');
  }, [storageKey, announceToScreenReader]);

  // Focus management
  const updateFocusableElements = useCallback((container: HTMLElement = document.body) => {
    const focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ].join(', ');

    const elements = Array.from(container.querySelectorAll(focusableSelectors)) as HTMLElement[];
    const visibleElements = elements.filter(el => {
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && 
             style.visibility !== 'hidden' && 
             style.opacity !== '0' &&
             el.offsetParent !== null;
    });

    setFocusableElements(visibleElements);
    return visibleElements;
  }, []);

  const focusNext = useCallback(() => {
    if (focusableElements.length === 0) return;
    
    const nextIndex = currentFocusIndex >= focusableElements.length - 1 ? 0 : currentFocusIndex + 1;
    setCurrentFocusIndex(nextIndex);
    focusableElements[nextIndex]?.focus();
  }, [focusableElements, currentFocusIndex]);

  const focusPrevious = useCallback(() => {
    if (focusableElements.length === 0) return;
    
    const prevIndex = currentFocusIndex <= 0 ? focusableElements.length - 1 : currentFocusIndex - 1;
    setCurrentFocusIndex(prevIndex);
    focusableElements[prevIndex]?.focus();
  }, [focusableElements, currentFocusIndex]);

  const focusFirst = useCallback(() => {
    if (focusableElements.length === 0) return;
    
    setCurrentFocusIndex(0);
    focusableElements[0]?.focus();
  }, [focusableElements]);

  const focusLast = useCallback(() => {
    if (focusableElements.length === 0) return;
    
    const lastIndex = focusableElements.length - 1;
    setCurrentFocusIndex(lastIndex);
    focusableElements[lastIndex]?.focus();
  }, [focusableElements]);

  const setFocusTrap = useCallback((element: HTMLElement | null) => {
    setFocusTrapElement(element);
    if (element) {
      updateFocusableElements(element);
    } else {
      updateFocusableElements();
    }
  }, [updateFocusableElements]);

  // Initialize preferences from storage and system
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Load stored preferences
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setPreferences({ ...defaultPreferences, ...parsed });
      } catch (error) {
        console.warn('Failed to parse accessibility preferences:', error);
      }
    }

    // Detect system preferences
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prefersHighContrast = window.matchMedia('(prefers-contrast: high)').matches;

    if (prefersReducedMotion || prefersHighContrast) {
      setPreferences(prev => ({
        ...prev,
        reduceMotion: prefersReducedMotion,
        highContrast: prefersHighContrast,
      }));
    }

    // Set up media query listeners
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const contrastQuery = window.matchMedia('(prefers-contrast: high)');

    const handleMotionChange = (e: MediaQueryListEvent) => {
      updatePreference('reduceMotion', e.matches);
    };

    const handleContrastChange = (e: MediaQueryListEvent) => {
      updatePreference('highContrast', e.matches);
    };

    motionQuery.addEventListener('change', handleMotionChange);
    contrastQuery.addEventListener('change', handleContrastChange);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      contrastQuery.removeEventListener('change', handleContrastChange);
    };
  }, [storageKey, updatePreference]);

  // Apply preferences to DOM
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const root = document.documentElement;
    
    // Apply CSS classes and properties
    root.classList.toggle('high-contrast', preferences.highContrast);
    root.classList.toggle('large-fonts', preferences.largeFonts);
    root.classList.toggle('enhanced-focus', preferences.focusIndicators);
    
    if (preferences.reduceMotion) {
      root.style.setProperty('--animation-duration', '0ms');
      root.style.setProperty('--transition-duration', '0ms');
    } else {
      root.style.removeProperty('--animation-duration');
      root.style.removeProperty('--transition-duration');
    }
  }, [preferences]);

  // Global keyboard navigation
  useEffect(() => {
    if (!preferences.keyboardNavigation || typeof window === 'undefined') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Skip if inside an input or textarea
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true') {
        return;
      }

      switch (event.key) {
        case 'Tab':
          if (focusTrapElement) {
            event.preventDefault();
            if (event.shiftKey) {
              focusPrevious();
            } else {
              focusNext();
            }
          }
          break;
        case 'Home':
          if (focusTrapElement && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            focusFirst();
          }
          break;
        case 'End':
          if (focusTrapElement && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            focusLast();
          }
          break;
        case 'Escape':
          if (focusTrapElement) {
            setFocusTrap(null);
            announceToScreenReader('Focus trap released');
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [preferences.keyboardNavigation, focusTrapElement, focusNext, focusPrevious, focusFirst, focusLast, setFocusTrap, announceToScreenReader]);

  // Update focusable elements when DOM changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const observer = new MutationObserver(() => {
      if (focusTrapElement) {
        updateFocusableElements(focusTrapElement);
      } else {
        updateFocusableElements();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'tabindex', 'hidden', 'aria-hidden']
    });

    return () => observer.disconnect();
  }, [focusTrapElement, updateFocusableElements]);

  return (
    <AccessibilityContext.Provider
      value={{
        preferences,
        updatePreference,
        resetPreferences,
        announceToScreenReader,
        setFocusTrap,
        focusManagement: {
          currentFocusIndex,
          focusableElements,
          focusNext,
          focusPrevious,
          focusFirst,
          focusLast,
        },
      }}
    >
      {children}
      {/* Screen reader only announcement area */}
      <div 
        id="accessibility-announcements" 
        aria-live="polite" 
        aria-atomic="true" 
        className="sr-only absolute -left-[10000px] w-[1px] h-[1px] overflow-hidden"
      />
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
}

// Accessibility Settings Panel Component
export function AccessibilitySettings({ className = '' }: { className?: string }) {
  const { preferences, updatePreference, resetPreferences } = useAccessibility();

  const settings = [
    {
      key: 'reduceMotion' as const,
      label: 'Reduce Motion',
      description: 'Disable animations and transitions for a calmer experience',
      icon: '⚡'
    },
    {
      key: 'highContrast' as const,
      label: 'High Contrast',
      description: 'Increase contrast for better visibility',
      icon: '🎯'
    },
    {
      key: 'largeFonts' as const,
      label: 'Large Fonts',
      description: 'Increase font sizes throughout the interface',
      icon: '🔍'
    },
    {
      key: 'keyboardNavigation' as const,
      label: 'Enhanced Keyboard Navigation',
      description: 'Improved keyboard shortcuts and navigation',
      icon: '⌨️'
    },
    {
      key: 'screenReaderOptimized' as const,
      label: 'Screen Reader Optimization',
      description: 'Enhanced descriptions and announcements',
      icon: '🗣️'
    },
    {
      key: 'focusIndicators' as const,
      label: 'Enhanced Focus Indicators',
      description: 'More visible focus outlines and indicators',
      icon: '🎯'
    },
    {
      key: 'autoplayMedia' as const,
      label: 'Disable Autoplay Media',
      description: 'Prevent videos and animations from playing automatically',
      icon: '⏸️'
    }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Accessibility Settings
        </h2>
        <button
          onClick={resetPreferences}
          className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200"
        >
          Reset to Default
        </button>
      </div>

      <div className="grid gap-4">
        {settings.map((setting) => (
          <div
            key={setting.key}
            className="flex items-start justify-between p-4 bg-white dark:bg-opensea-dark-light border border-gray-200 dark:border-gray-700 rounded-xl"
          >
            <div className="flex items-start space-x-3">
              <span className="text-2xl" role="img" aria-hidden="true">
                {setting.icon}
              </span>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {setting.label}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {setting.description}
                </p>
              </div>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={preferences[setting.key]}
                onChange={(e) => updatePreference(setting.key, e.target.checked)}
                className="sr-only peer"
                aria-describedby={`${setting.key}-description`}
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/25 dark:peer-focus:ring-primary/50 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
              <span className="sr-only" id={`${setting.key}-description`}>
                {setting.description}
              </span>
            </label>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
        <div className="flex items-start space-x-3">
          <span className="text-blue-600 dark:text-blue-400 text-xl" role="img" aria-label="Information">
            ℹ️
          </span>
          <div>
            <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
              Accessibility Tip
            </h3>
            <p className="text-sm text-blue-700 dark:text-blue-300">
              These settings are automatically saved and will apply across all your sessions. 
              For additional accessibility features, check your browser or system settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Skip to main content link
export function SkipToMainContent({ targetId = 'main-content' }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-[9999] px-4 py-2 bg-primary text-white rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
    >
      Skip to main content
    </a>
  );
}

// Accessible modal wrapper
export function AccessibleModal({ 
  isOpen, 
  onClose, 
  children, 
  title,
  description 
}: { 
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title: string;
  description?: string;
}) {
  const { setFocusTrap, announceToScreenReader } = useAccessibility();
  const modalRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFocusTrap(modalRef.current);
      announceToScreenReader(`${title} dialog opened`);
      
      // Prevent body scroll
      document.body.style.overflow = 'hidden';
    } else {
      setFocusTrap(null);
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      setFocusTrap(null);
    };
  }, [isOpen, setFocusTrap, announceToScreenReader, title]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby={description ? "modal-description" : undefined}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-opensea-dark-light rounded-xl p-6 w-full max-w-md"
        role="document"
      >
        <h2 id="modal-title" className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          {title}
        </h2>
        {description && (
          <p id="modal-description" className="sr-only">
            {description}
          </p>
        )}
        {children}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          aria-label="Close dialog"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
