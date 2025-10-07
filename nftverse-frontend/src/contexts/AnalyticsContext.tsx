'use client';

import React, { createContext, useContext, useEffect, useCallback } from 'react';

// Analytics event types
export interface AnalyticsEvent {
  event: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  custom_parameters?: Record<string, any>;
  user_properties?: Record<string, any>;
}

// Error tracking interfaces
export interface ErrorInfo {
  message: string;
  stack?: string;
  component?: string;
  user_id?: string;
  session_id?: string;
  timestamp: Date;
  url: string;
  user_agent: string;
  additional_context?: Record<string, any>;
}

export interface AnalyticsContextType {
  trackEvent: (event: AnalyticsEvent) => void;
  trackPageView: (page: string, title?: string) => void;
  trackError: (error: Error, context?: Record<string, any>) => void;
  trackConversion: (type: string, value?: number, currency?: string) => void;
  setUserId: (userId: string) => void;
  setUserProperties: (properties: Record<string, any>) => void;
  identifyUser: (userId: string, properties?: Record<string, any>) => void;
}

const AnalyticsContext = createContext<AnalyticsContextType | undefined>(undefined);

interface AnalyticsProviderProps {
  children: React.ReactNode;
  config?: {
    googleAnalyticsId?: string;
    mixpanelToken?: string;
    amplitudeApiKey?: string;
    sentryDsn?: string;
    debug?: boolean;
  };
}

export function AnalyticsProvider({ children, config = {} }: AnalyticsProviderProps) {
  const { debug = false } = config;

  // Initialize analytics services
  useEffect(() => {
    // Google Analytics 4
    if (config.googleAnalyticsId && typeof window !== 'undefined') {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${config.googleAnalyticsId}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      function gtag(...args: any[]) {
        window.dataLayer.push(args);
      }
      gtag('js', new Date());
      gtag('config', config.googleAnalyticsId, {
        send_page_view: false, // We'll handle this manually
      });

      (window as any).gtag = gtag;
    }

    // Mixpanel
    if (config.mixpanelToken && typeof window !== 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js';
      script.onload = () => {
        (window as any).mixpanel.init(config.mixpanelToken, { debug });
      };
      document.head.appendChild(script);
    }

    // Amplitude
    if (config.amplitudeApiKey && typeof window !== 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://cdn.amplitude.com/libs/amplitude-8.21.9-min.gz.js';
      script.onload = () => {
        (window as any).amplitude.getInstance().init(config.amplitudeApiKey);
      };
      document.head.appendChild(script);
    }

    // Sentry for error tracking
    if (config.sentryDsn && typeof window !== 'undefined') {
      import('@sentry/browser').then((Sentry) => {
        Sentry.init({
          dsn: config.sentryDsn,
          environment: process.env.NODE_ENV,
          tracesSampleRate: 1.0,
        });
      });
    }
  }, [config, debug]);

  const trackEvent = useCallback((event: AnalyticsEvent) => {
    if (debug) {
      console.log('Analytics Event:', event);
    }

    // Google Analytics
    if ((window as any).gtag) {
      (window as any).gtag('event', event.action, {
        event_category: event.category,
        event_label: event.label,
        value: event.value,
        custom_map: event.custom_parameters,
      });
    }

    // Mixpanel
    if ((window as any).mixpanel) {
      (window as any).mixpanel.track(event.event, {
        category: event.category,
        action: event.action,
        label: event.label,
        value: event.value,
        ...event.custom_parameters,
      });
    }

    // Amplitude
    if ((window as any).amplitude) {
      (window as any).amplitude.getInstance().logEvent(event.event, {
        category: event.category,
        action: event.action,
        label: event.label,
        value: event.value,
        ...event.custom_parameters,
      });
    }
  }, [debug]);

  const trackPageView = useCallback((page: string, title?: string) => {
    if (debug) {
      console.log('Page View:', { page, title });
    }

    // Google Analytics
    if ((window as any).gtag) {
      (window as any).gtag('config', config.googleAnalyticsId, {
        page_path: page,
        page_title: title,
      });
    }

    // Mixpanel
    if ((window as any).mixpanel) {
      (window as any).mixpanel.track('Page View', {
        page,
        title,
      });
    }

    // Amplitude
    if ((window as any).amplitude) {
      (window as any).amplitude.getInstance().logEvent('Page View', {
        page,
        title,
      });
    }
  }, [config.googleAnalyticsId, debug]);

  const trackError = useCallback((error: Error, context?: Record<string, any>) => {
    const errorInfo: ErrorInfo = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date(),
      url: typeof window !== 'undefined' ? window.location.href : '',
      user_agent: typeof window !== 'undefined' ? navigator.userAgent : '',
      additional_context: context,
    };

    if (debug) {
      console.error('Analytics Error:', errorInfo);
    }

    // Sentry
    if ((window as any).Sentry) {
      (window as any).Sentry.captureException(error, {
        contexts: {
          additional: context,
        },
      });
    }

    // Track as analytics event
    trackEvent({
      event: 'error',
      category: 'Error',
      action: 'JavaScript Error',
      label: error.message,
      custom_parameters: {
        error_stack: error.stack,
        ...context,
      },
    });
  }, [debug, trackEvent]);

  const trackConversion = useCallback((type: string, value?: number, currency = 'USD') => {
    if (debug) {
      console.log('Conversion:', { type, value, currency });
    }

    // Google Analytics Enhanced Ecommerce
    if ((window as any).gtag) {
      (window as any).gtag('event', 'conversion', {
        send_to: config.googleAnalyticsId,
        value,
        currency,
        transaction_id: `conv_${Date.now()}`,
      });
    }

    // Track as analytics event
    trackEvent({
      event: 'conversion',
      category: 'Conversion',
      action: type,
      value,
      custom_parameters: {
        currency,
        conversion_type: type,
      },
    });
  }, [config.googleAnalyticsId, debug, trackEvent]);

  const setUserId = useCallback((userId: string) => {
    if (debug) {
      console.log('Set User ID:', userId);
    }

    // Google Analytics
    if ((window as any).gtag) {
      (window as any).gtag('config', config.googleAnalyticsId, {
        user_id: userId,
      });
    }

    // Mixpanel
    if ((window as any).mixpanel) {
      (window as any).mixpanel.identify(userId);
    }

    // Amplitude
    if ((window as any).amplitude) {
      (window as any).amplitude.getInstance().setUserId(userId);
    }

    // Sentry
    if ((window as any).Sentry) {
      (window as any).Sentry.setUser({ id: userId });
    }
  }, [config.googleAnalyticsId, debug]);

  const setUserProperties = useCallback((properties: Record<string, any>) => {
    if (debug) {
      console.log('Set User Properties:', properties);
    }

    // Mixpanel
    if ((window as any).mixpanel) {
      (window as any).mixpanel.people.set(properties);
    }

    // Amplitude
    if ((window as any).amplitude) {
      (window as any).amplitude.getInstance().setUserProperties(properties);
    }

    // Sentry
    if ((window as any).Sentry) {
      (window as any).Sentry.setUser(properties);
    }
  }, [debug]);

  const identifyUser = useCallback((userId: string, properties?: Record<string, any>) => {
    setUserId(userId);
    if (properties) {
      setUserProperties(properties);
    }
  }, [setUserId, setUserProperties]);

  return (
    <AnalyticsContext.Provider
      value={{
        trackEvent,
        trackPageView,
        trackError,
        trackConversion,
        setUserId,
        setUserProperties,
        identifyUser,
      }}
    >
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const context = useContext(AnalyticsContext);
  if (context === undefined) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return context;
}

// Error boundary component with analytics
export class AnalyticsErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ComponentType<{ error: Error }> },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Track error with analytics
    if (typeof window !== 'undefined' && (window as any).analytics) {
      (window as any).analytics.trackError(error, {
        component_stack: errorInfo.componentStack,
        error_boundary: true,
      });
    }

    console.error('Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const Fallback = this.props.fallback || DefaultErrorFallback;
      return <Fallback error={this.state.error} />;
    }

    return this.props.children;
  }
}

function DefaultErrorFallback({ error }: { error: Error }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 text-center">
        <div className="text-red-500 text-6xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Something went wrong
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          We've encountered an unexpected error. Our team has been notified.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-primary hover:bg-primary-600 text-white rounded-xl font-medium transition-colors duration-200"
        >
          Reload Page
        </button>
        {process.env.NODE_ENV === 'development' && (
          <details className="mt-4 text-left">
            <summary className="cursor-pointer text-gray-500">Error Details</summary>
            <pre className="mt-2 p-3 bg-gray-100 dark:bg-gray-700 rounded text-sm overflow-auto">
              {error.stack}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}

// NFT-specific analytics hooks
export function useNFTAnalytics() {
  const { trackEvent, trackConversion } = useAnalytics();

  const trackNFTView = useCallback((nftId: string, collectionName?: string) => {
    trackEvent({
      event: 'nft_view',
      category: 'NFT',
      action: 'View',
      label: nftId,
      custom_parameters: {
        nft_id: nftId,
        collection: collectionName,
      },
    });
  }, [trackEvent]);

  const trackNFTLike = useCallback((nftId: string, liked: boolean) => {
    trackEvent({
      event: 'nft_like',
      category: 'NFT',
      action: liked ? 'Like' : 'Unlike',
      label: nftId,
      custom_parameters: {
        nft_id: nftId,
        liked,
      },
    });
  }, [trackEvent]);

  const trackNFTPurchase = useCallback((nftId: string, price: number, currency: string) => {
    trackConversion('nft_purchase', price, currency);
    trackEvent({
      event: 'nft_purchase',
      category: 'NFT',
      action: 'Purchase',
      label: nftId,
      value: price,
      custom_parameters: {
        nft_id: nftId,
        price,
        currency,
      },
    });
  }, [trackEvent, trackConversion]);

  const trackNFTListing = useCallback((nftId: string, price: number, listingType: string) => {
    trackEvent({
      event: 'nft_list',
      category: 'NFT',
      action: 'List',
      label: nftId,
      value: price,
      custom_parameters: {
        nft_id: nftId,
        price,
        listing_type: listingType,
      },
    });
  }, [trackEvent]);

  const trackOfferMade = useCallback((nftId: string, offerAmount: number) => {
    trackEvent({
      event: 'offer_made',
      category: 'NFT',
      action: 'Offer',
      label: nftId,
      value: offerAmount,
      custom_parameters: {
        nft_id: nftId,
        offer_amount: offerAmount,
      },
    });
  }, [trackEvent]);

  const trackAuctionBid = useCallback((nftId: string, bidAmount: number) => {
    trackEvent({
      event: 'auction_bid',
      category: 'NFT',
      action: 'Bid',
      label: nftId,
      value: bidAmount,
      custom_parameters: {
        nft_id: nftId,
        bid_amount: bidAmount,
      },
    });
  }, [trackEvent]);

  return {
    trackNFTView,
    trackNFTLike,
    trackNFTPurchase,
    trackNFTListing,
    trackOfferMade,
    trackAuctionBid,
  };
}

// Wallet analytics hooks
export function useWalletAnalytics() {
  const { trackEvent } = useAnalytics();

  const trackWalletConnect = useCallback((walletType: string, success: boolean) => {
    trackEvent({
      event: 'wallet_connect',
      category: 'Wallet',
      action: success ? 'Connect Success' : 'Connect Failed',
      label: walletType,
      custom_parameters: {
        wallet_type: walletType,
        success,
      },
    });
  }, [trackEvent]);

  const trackWalletDisconnect = useCallback((walletType: string) => {
    trackEvent({
      event: 'wallet_disconnect',
      category: 'Wallet',
      action: 'Disconnect',
      label: walletType,
      custom_parameters: {
        wallet_type: walletType,
      },
    });
  }, [trackEvent]);

  const trackTransaction = useCallback((
    transactionType: string,
    success: boolean,
    value?: number,
    errorMessage?: string
  ) => {
    trackEvent({
      event: 'transaction',
      category: 'Wallet',
      action: success ? 'Transaction Success' : 'Transaction Failed',
      label: transactionType,
      value,
      custom_parameters: {
        transaction_type: transactionType,
        success,
        error_message: errorMessage,
      },
    });
  }, [trackEvent]);

  return {
    trackWalletConnect,
    trackWalletDisconnect,
    trackTransaction,
  };
}

// Search analytics hooks
export function useSearchAnalytics() {
  const { trackEvent } = useAnalytics();

  const trackSearch = useCallback((query: string, resultsCount: number, filters?: Record<string, any>) => {
    trackEvent({
      event: 'search',
      category: 'Search',
      action: 'Search Query',
      label: query,
      value: resultsCount,
      custom_parameters: {
        query,
        results_count: resultsCount,
        filters,
      },
    });
  }, [trackEvent]);

  const trackFilterUsage = useCallback((filterType: string, filterValue: string) => {
    trackEvent({
      event: 'filter_usage',
      category: 'Search',
      action: 'Filter Applied',
      label: `${filterType}:${filterValue}`,
      custom_parameters: {
        filter_type: filterType,
        filter_value: filterValue,
      },
    });
  }, [trackEvent]);

  return {
    trackSearch,
    trackFilterUsage,
  };
}

// Performance analytics
export function usePerformanceAnalytics() {
  const { trackEvent } = useAnalytics();

  const trackPageLoadTime = useCallback((page: string, loadTime: number) => {
    trackEvent({
      event: 'page_load_time',
      category: 'Performance',
      action: 'Page Load',
      label: page,
      value: loadTime,
      custom_parameters: {
        page,
        load_time: loadTime,
      },
    });
  }, [trackEvent]);

  const trackImageLoadTime = useCallback((imageUrl: string, loadTime: number) => {
    trackEvent({
      event: 'image_load_time',
      category: 'Performance',
      action: 'Image Load',
      label: imageUrl,
      value: loadTime,
      custom_parameters: {
        image_url: imageUrl,
        load_time: loadTime,
      },
    });
  }, [trackEvent]);

  return {
    trackPageLoadTime,
    trackImageLoadTime,
  };
}

// Component to automatically track page views
export function PageViewTracker({ page, title }: { page: string; title?: string }) {
  const { trackPageView } = useAnalytics();

  useEffect(() => {
    trackPageView(page, title);
  }, [page, title, trackPageView]);

  return null;
}

// HOC for automatic component error tracking
export function withAnalytics<P extends object>(
  Component: React.ComponentType<P>,
  componentName?: string
) {
  const WrappedComponent = (props: P) => {
    return (
      <AnalyticsErrorBoundary>
        <Component {...props} />
      </AnalyticsErrorBoundary>
    );
  };

  WrappedComponent.displayName = `withAnalytics(${componentName || Component.displayName || Component.name})`;
  return WrappedComponent;
}
