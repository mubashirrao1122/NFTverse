'use client';

import { useEffect, useCallback, useRef, useState } from 'react';

// Image optimization utilities
export interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  quality?: number;
  priority?: boolean;
  placeholder?: 'blur' | 'empty';
  blurDataURL?: string;
  sizes?: string;
  className?: string;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onError?: () => void;
}

// Lazy loading hook with Intersection Observer
export function useLazyLoading<T extends HTMLElement>(
  options: IntersectionObserverInit = {}
) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const elementRef = useRef<T>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasLoaded) {
          setIsVisible(true);
          setHasLoaded(true);
          observer.unobserve(element);
        }
      },
      {
        rootMargin: '50px 0px',
        threshold: 0.1,
        ...options,
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [hasLoaded, options]);

  return { elementRef, isVisible, hasLoaded };
}

// Virtual scrolling for large lists
export function useVirtualScroll<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 5,
}: {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}) {
  const [scrollTop, setScrollTop] = useState(0);

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  );

  const visibleItems = items.slice(startIndex, endIndex + 1);
  const totalHeight = items.length * itemHeight;
  const offsetY = startIndex * itemHeight;

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    visibleItems,
    totalHeight,
    offsetY,
    startIndex,
    endIndex,
    handleScroll,
  };
}

// Debounced search hook
export function useDebouncedSearch(
  initialValue: string = '',
  delay: number = 300
) {
  const [value, setValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(initialValue);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return {
    value,
    debouncedValue,
    setValue,
  };
}

// Optimized infinite scroll hook
export function useInfiniteScroll({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  threshold = 0.8,
}: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  threshold?: number;
}) {
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      const scrollPercentage = (scrollTop + clientHeight) / scrollHeight;

      if (
        scrollPercentage >= threshold &&
        hasNextPage &&
        !isFetchingNextPage &&
        !isFetching
      ) {
        setIsFetching(true);
        fetchNextPage();
      }
    };

    const throttledScroll = throttle(handleScroll, 200);
    window.addEventListener('scroll', throttledScroll);

    return () => {
      window.removeEventListener('scroll', throttledScroll);
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, threshold, isFetching]);

  useEffect(() => {
    if (!isFetchingNextPage) {
      setIsFetching(false);
    }
  }, [isFetchingNextPage]);

  return { isFetching };
}

// Performance monitoring hook
export function usePerformanceMonitoring(componentName: string) {
  const startTimeRef = useRef<number | undefined>(undefined);
  const [metrics, setMetrics] = useState<{
    renderTime: number;
    mountTime: number;
    updateCount: number;
  }>({
    renderTime: 0,
    mountTime: 0,
    updateCount: 0,
  });

  useEffect(() => {
    // Component mount time
    const mountEnd = performance.now();
    const mountTime = startTimeRef.current ? mountEnd - startTimeRef.current : 0;

    setMetrics(prev => ({
      ...prev,
      mountTime,
      updateCount: prev.updateCount + 1,
    }));

    // Log performance in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`${componentName} - Mount: ${mountTime.toFixed(2)}ms, Updates: ${metrics.updateCount + 1}`);
    }
  }, [componentName, metrics.updateCount]);

  useEffect(() => {
    // Render start time
    startTimeRef.current = performance.now();

    return () => {
      // Render end time
      const renderTime = performance.now() - (startTimeRef.current || 0);
      setMetrics(prev => ({ ...prev, renderTime }));
    };
  });

  return metrics;
}

// Memory usage monitoring
export function useMemoryMonitoring() {
  const [memoryInfo, setMemoryInfo] = useState<{
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  } | null>(null);

  useEffect(() => {
    const updateMemoryInfo = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        setMemoryInfo({
          usedJSHeapSize: memory.usedJSHeapSize,
          totalJSHeapSize: memory.totalJSHeapSize,
          jsHeapSizeLimit: memory.jsHeapSizeLimit,
        });
      }
    };

    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  return memoryInfo;
}

// Utility functions
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return function (this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return function (this: any, ...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// Image preloader
export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
}

// Batch image preloader
export function preloadImages(srcs: string[]): Promise<void[]> {
  return Promise.all(srcs.map(preloadImage));
}

// Resource hints generator
export function generateResourceHints(resources: {
  preload?: string[];
  prefetch?: string[];
  preconnect?: string[];
  dnsPrefetch?: string[];
}) {
  const hints: Array<{ rel: string; href: string; as?: string }> = [];

  resources.preload?.forEach(href => {
    hints.push({ rel: 'preload', href, as: getResourceType(href) });
  });

  resources.prefetch?.forEach(href => {
    hints.push({ rel: 'prefetch', href });
  });

  resources.preconnect?.forEach(href => {
    hints.push({ rel: 'preconnect', href });
  });

  resources.dnsPrefetch?.forEach(href => {
    hints.push({ rel: 'dns-prefetch', href });
  });

  return hints;
}

function getResourceType(url: string): string {
  const extension = url.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'woff':
    case 'woff2':
    case 'ttf':
    case 'otf':
      return 'font';
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'webp':
    case 'avif':
      return 'image';
    case 'css':
      return 'style';
    case 'js':
      return 'script';
    case 'mp4':
    case 'webm':
      return 'video';
    case 'mp3':
    case 'wav':
      return 'audio';
    default:
      return 'fetch';
  }
}

// Bundle analyzer utilities
export function measureBundleSize() {
  if (typeof window === 'undefined') return;

  const scripts = Array.from(document.scripts);
  const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));

  const bundleInfo = {
    scripts: scripts.map(script => ({
      src: script.src,
      size: script.src ? 'Unknown' : `${script.innerHTML.length} chars`,
    })),
    stylesheets: stylesheets.map(link => ({
      href: (link as HTMLLinkElement).href,
      size: 'Unknown',
    })),
  };

  console.table(bundleInfo.scripts);
  console.table(bundleInfo.stylesheets);

  return bundleInfo;
}

// Core Web Vitals measurement
export function measureCoreWebVitals() {
  if (typeof window === 'undefined') return;

  // Largest Contentful Paint
  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      console.log('LCP:', lastEntry.startTime);
    }).observe({ entryTypes: ['largest-contentful-paint'] });
  } catch (e) {
    console.warn('LCP measurement not supported');
  }

  // First Input Delay
  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry) => {
        const performanceEntry = entry as any;
        const fid = performanceEntry.processingStart - performanceEntry.startTime;
        console.log('FID:', fid);
      });
    }).observe({ entryTypes: ['first-input'] });
  } catch (e) {
    console.warn('FID measurement not supported');
  }

  // Cumulative Layout Shift
  try {
    let clsValue = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value;
        }
      }
      console.log('CLS:', clsValue);
    }).observe({ entryTypes: ['layout-shift'] });
  } catch (e) {
    console.warn('CLS measurement not supported');
  }
}

// Progressive loading utilities
export class ProgressiveLoader {
  private queue: Array<() => Promise<void>> = [];
  private loading = false;
  private concurrency = 3;

  constructor(concurrency = 3) {
    this.concurrency = concurrency;
  }

  add(loader: () => Promise<void>) {
    this.queue.push(loader);
    if (!this.loading) {
      this.process();
    }
  }

  private async process() {
    if (this.queue.length === 0) {
      this.loading = false;
      return;
    }

    this.loading = true;
    const batch = this.queue.splice(0, this.concurrency);
    
    try {
      await Promise.all(batch.map(loader => loader()));
    } catch (error) {
      console.error('Progressive loading error:', error);
    }

    // Process next batch
    setTimeout(() => this.process(), 0);
  }
}

// Image optimization component
export function OptimizedImage({
  src,
  alt,
  width,
  height,
  quality = 75,
  priority = false,
  placeholder = 'empty',
  blurDataURL,
  sizes,
  className = '',
  style,
  onLoad,
  onError,
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const { elementRef, isVisible } = useLazyLoading<HTMLDivElement>();

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(() => {
    setHasError(true);
    onError?.();
  }, [onError]);

  const shouldLoad = priority || isVisible;

  return (
    <div
      ref={elementRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        width,
        height,
        backgroundColor: placeholder === 'blur' ? '#f3f4f6' : 'transparent',
        ...style,
      }}
    >
      {shouldLoad && !hasError && (
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          className={`transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={handleLoad}
          onError={handleError}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
        />
      )}
      
      {placeholder === 'blur' && blurDataURL && !isLoaded && (
        <img
          src={blurDataURL}
          alt=""
          className="absolute inset-0 w-full h-full object-cover filter blur-sm scale-110"
          aria-hidden="true"
        />
      )}
      
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
          <span className="text-gray-400 text-sm">Failed to load image</span>
        </div>
      )}
    </div>
  );
}

// Performance debugging component
export function PerformanceDebugger({ enabled = false }: { enabled?: boolean }) {
  const memoryInfo = useMemoryMonitoring();

  if (!enabled || process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white p-4 rounded-lg text-xs font-mono z-[9999]">
      <div className="space-y-1">
        <div>Memory Usage:</div>
        {memoryInfo && (
          <>
            <div>Used: {Math.round(memoryInfo.usedJSHeapSize / 1048576)}MB</div>
            <div>Total: {Math.round(memoryInfo.totalJSHeapSize / 1048576)}MB</div>
            <div>Limit: {Math.round(memoryInfo.jsHeapSizeLimit / 1048576)}MB</div>
          </>
        )}
        <button
          onClick={() => measureCoreWebVitals()}
          className="mt-2 px-2 py-1 bg-blue-600 rounded text-xs"
        >
          Measure Core Web Vitals
        </button>
      </div>
    </div>
  );
}
