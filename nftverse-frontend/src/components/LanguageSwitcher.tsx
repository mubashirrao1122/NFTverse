'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon, LanguageIcon } from '@heroicons/react/24/outline';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';

const languages = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
];

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const currentLanguage = languages.find(lang => lang.code === i18n.language) || languages[0];

  const changeLanguage = (languageCode: string) => {
    i18n.changeLanguage(languageCode);
  };

  return (
    <Menu as="div" className="relative inline-block text-left">
      <MenuButton
        className="
          inline-flex items-center gap-2 px-3 py-2 text-sm font-medium 
          text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 
          border border-gray-300 dark:border-gray-600 rounded-lg 
          hover:bg-gray-50 dark:hover:bg-gray-700 
          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900
          transition-colors
        "
        aria-label="Change language"
      >
        <LanguageIcon className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{currentLanguage.flag}</span>
        <span className="hidden md:inline">{currentLanguage.name}</span>
        <ChevronDownIcon className="h-4 w-4" aria-hidden="true" />
      </MenuButton>

      <MenuItems
        className="
          absolute right-0 z-50 mt-2 w-48 origin-top-right 
          bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 
          rounded-lg shadow-lg ring-1 ring-black ring-opacity-5 
          focus:outline-none
        "
      >
        <div className="py-1">
          {languages.map((language) => (
            <MenuItem key={language.code}>
              <button
                className={`
                  w-full text-left px-4 py-2 text-sm transition-colors
                  ${language.code === i18n.language
                    ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }
                `}
                onClick={() => changeLanguage(language.code)}
                aria-current={language.code === i18n.language ? 'true' : 'false'}
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">{language.flag}</span>
                  <span>{language.name}</span>
                  {language.code === i18n.language && (
                    <span className="ml-auto text-primary-600 dark:text-primary-400">✓</span>
                  )}
                </div>
              </button>
            </MenuItem>
          ))}
        </div>
      </MenuItems>
    </Menu>
  );
}
