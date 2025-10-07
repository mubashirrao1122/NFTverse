import Link from 'next/link';
import Header from '@/components/Header';
import { ArrowRightIcon } from '@heroicons/react/24/outline';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center py-20">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6">
              Discover, Buy & Sell{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-secondary-600">
                Extraordinary NFTs
              </span>
            </h1>
            
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
              The world's largest marketplace for unique digital assets on Solana. 
              Fast transactions, low fees, and endless possibilities.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/nfts"
                className="
                  inline-flex items-center gap-2 px-8 py-4 bg-primary-600 hover:bg-primary-700 
                  text-white font-semibold rounded-xl transition-all duration-200 
                  shadow-lg hover:shadow-xl transform hover:scale-105
                "
              >
                Explore NFTs
                <ArrowRightIcon className="h-5 w-5" />
              </Link>
              
              <Link
                href="/create"
                className="
                  inline-flex items-center gap-2 px-8 py-4 bg-white dark:bg-gray-800 
                  hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white 
                  font-semibold rounded-xl border border-gray-200 dark:border-gray-700 
                  transition-all duration-200 shadow-lg hover:shadow-xl
                "
              >
                Create NFT
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="py-16 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg">
              <div className="text-3xl font-bold text-primary-600 mb-2">100K+</div>
              <div className="text-gray-600 dark:text-gray-300">NFTs Listed</div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg">
              <div className="text-3xl font-bold text-primary-600 mb-2">50K+</div>
              <div className="text-gray-600 dark:text-gray-300">Active Users</div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg">
              <div className="text-3xl font-bold text-primary-600 mb-2">1M+</div>
              <div className="text-gray-600 dark:text-gray-300">SOL Traded</div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Why Choose NFTverse?
            </h2>
            <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Built on Solana for lightning-fast transactions and minimal fees
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-lg flex items-center justify-center mb-4">
                <span className="text-primary-600 text-xl">⚡</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Lightning Fast
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Experience sub-second transaction times on the Solana blockchain
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-lg flex items-center justify-center mb-4">
                <span className="text-primary-600 text-xl">💎</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Low Fees
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Enjoy minimal transaction costs, typically under $0.01
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-lg flex items-center justify-center mb-4">
                <span className="text-primary-600 text-xl">🔒</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Secure
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Built with security-first principles and audited smart contracts
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
