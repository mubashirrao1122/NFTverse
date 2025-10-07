'use client';

import { useEffect } from 'react';
import '../i18n/config';

interface I18nProviderProps {
  children: React.ReactNode;
}

export default function I18nProvider({ children }: I18nProviderProps) {
  useEffect(() => {
    // i18n is already configured and will be initialized automatically
    // This component just ensures the configuration is loaded
  }, []);

  return <>{children}</>;
}
