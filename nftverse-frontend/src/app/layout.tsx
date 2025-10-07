import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import WalletProvider from "@/providers/WalletProvider";
import ToastProvider from "@/providers/ToastProvider";
import ThemeProvider from "@/providers/ThemeProvider";
import I18nProvider from "@/providers/I18nProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NFTverse - Solana NFT Marketplace",
    template: "%s | NFTverse"
  },
  description: "Discover, buy, sell, and trade NFTs on the Solana blockchain. The premier marketplace for digital collectibles and art.",
  keywords: ["NFT", "Solana", "blockchain", "digital art", "collectibles", "marketplace", "crypto"],
  authors: [{ name: "NFTverse Team" }],
  creator: "NFTverse",
  publisher: "NFTverse",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    siteName: "NFTverse",
    title: "NFTverse - Solana NFT Marketplace",
    description: "Discover, buy, sell, and trade NFTs on the Solana blockchain.",
    images: [
      {
        url: "/images/og-default.jpg",
        width: 1200,
        height: 630,
        alt: "NFTverse - Solana NFT Marketplace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NFTverse - Solana NFT Marketplace",
    description: "Discover, buy, sell, and trade NFTs on the Solana blockchain.",
    images: ["/images/twitter-default.jpg"],
    creator: "@nftverse",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_VERIFICATION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link 
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body
        className={`${inter.variable} font-sans antialiased bg-opensea-light-gray dark:bg-opensea-dark transition-colors duration-300`}
      >
        <I18nProvider>
          <ThemeProvider>
            <WalletProvider>
              {children}
              <ToastProvider />
            </WalletProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
