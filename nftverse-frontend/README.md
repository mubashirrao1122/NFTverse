# NFTverse

A modern NFT marketplace built with Next.js, TypeScript, and Solana. This project provides a complete trading platform where users can buy, sell, and auction NFTs with an intuitive interface similar to popular marketplaces.

## Features

### Marketplace Core
- Browse and discover NFTs with advanced search and filtering
- Collection pages with detailed analytics and insights
- Buy NFTs instantly or participate in auctions
- Make offers on NFTs you're interested in
- User profiles with portfolio management and trading history

### User Experience
- Responsive design that works on desktop, tablet, and mobile
- Dark and light theme support with system preference detection
- Accessibility features for screen readers and keyboard navigation
- Smooth animations and loading states
- Real-time updates for auctions and trading activity

### Technical Implementation
- Solana wallet integration supporting multiple wallet providers
- TypeScript throughout for better code quality and developer experience
- Comprehensive testing suite including unit, integration, and end-to-end tests
- Performance optimizations with virtual scrolling and image optimization
- SEO-friendly with proper metadata and structured data

## Getting Started

### What You Need
- Node.js version 18 or higher
- npm (comes with Node.js)
- A Solana wallet like Phantom or Solflare for testing

### Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/your-username/nftverse.git
   cd nftverse/nftverse-frontend
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Set up your environment variables:
   ```bash
   cp .env.example .env.local
   ```
   
   Open `.env.local` and add your configuration:
   ```
   NEXT_PUBLIC_BASE_URL=http://localhost:3000
   NEXT_PUBLIC_SOLANA_NETWORK=devnet
   NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open http://localhost:3000 in your browser

## Project Structure

The codebase is organized into several main areas:

- `src/app/` - Next.js app router pages and API routes
- `src/components/` - Reusable React components
- `src/contexts/` - React context providers for global state
- `src/hooks/` - Custom React hooks
- `src/types/` - TypeScript type definitions
- `src/utils/` - Utility functions and helpers
- `tests/` - Test files for components and functionality

## What's Included

### Wallet and Authentication
The app supports multiple Solana wallets including Phantom and Solflare. Users can connect their wallet, view their SOL balance with USD conversion, and authenticate using wallet signatures. Session management keeps users logged in across browser sessions.

### NFT Browsing
Browse NFTs with infinite scroll, search across collections and creators, and filter by price, collection, or other attributes. The responsive grid layout adapts to different screen sizes and includes smooth loading states.

### Collections
View detailed collection pages with analytics, statistics, and all NFTs in a collection. Users can discover trending collections and see creator verification status.

### User Profiles
Each user has a profile page showing their collected NFTs, created collections, and trading activity. Portfolio management includes viewing transaction history and managing listings.

### Trading Features
- Buy NFTs instantly at the listed price
- Create auction listings with custom duration
- Make offers on NFTs you want to purchase
- List your NFTs for sale at fixed prices
- View real-time auction activity and bid history

### Design and Accessibility
The interface supports both dark and light themes with automatic system preference detection. All components are built with accessibility in mind, supporting screen readers and keyboard navigation following WCAG guidelines.

### NFT Listing & Auctions
- **NFT Listing Form** - Create fixed price and auction listings
- **Auction Interface** - Real-time bidding with live updates
- **Offer Management** - Make and manage offers on NFTs
- **Listing Dashboard** - Manage active listings and analytics

### User Profiles
- **Comprehensive user profiles** with portfolio management
- **Activity history** and transaction tracking
- **Collected NFTs** and created collections
- **Social features** and user verification

### Advanced Features
- **Theme System** - Dark/light mode with system preference detection
- **Accessibility Framework** - WCAG 2.1 compliant
- **SEO Optimization** - Complete metadata and structured data
- **Performance Monitoring** - Core Web Vitals tracking
- **Analytics Integration** - User behavior and conversion tracking

### Testing & Quality Assurance
- **Comprehensive Testing** - Unit, integration, and E2E tests
- **CI/CD Pipeline** - Automated testing and deployment
- **Type Safety** - Full TypeScript implementation
- **Code Quality** - ESLint, Prettier, and automated checks

## 📁 Project Structure

```
nftverse-frontend/
## Development

### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run end-to-end tests
npm run test:e2e
```

### Building for Production
```bash
# Create production build
npm run build

# Start production server
npm start
```

## Technology Stack

This project uses modern web technologies:

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe JavaScript development
- **Tailwind CSS** - Utility-first CSS framework
- **Solana Web3.js** - Blockchain interaction library
- **React Hook Form** - Form state management
- **Framer Motion** - Animation library
- **Jest & Playwright** - Testing frameworks

## Environment Configuration

The app requires several environment variables. Copy `.env.example` to `.env.local` and configure:

- `NEXT_PUBLIC_BASE_URL` - Your app's URL
- `NEXT_PUBLIC_SOLANA_NETWORK` - Solana network (devnet/mainnet-beta)
- `NEXT_PUBLIC_SOLANA_RPC_URL` - RPC endpoint for blockchain calls

Optional variables for analytics and monitoring can be added as needed.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite to ensure everything works
6. Submit a pull request

Please follow the existing code style and add appropriate tests for any new features.

## License

This project is open source and available under the MIT License.
├── playwright.config.ts     # Playwright configuration
├── tailwind.config.ts       # Tailwind CSS config
├── tsconfig.json           # TypeScript configuration
├── next.config.js          # Next.js configuration
├── vercel.json             # Vercel deployment config
└── package.json            # Dependencies and scripts
```

This project is open source and available under the MIT License.

## 🚀 Deployment

### Vercel (Recommended)

1. **Connect your repository** to Vercel
2. **Set environment variables** in Vercel dashboard
3. **Deploy** - Automatic deployments on push to main

### Manual Deployment

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Docker Deployment

```bash
# Build Docker image
docker build -t nftverse .

# Run container
docker run -p 3000:3000 nftverse
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_BASE_URL` | Base URL of the application | ✅ |
| `NEXT_PUBLIC_SOLANA_NETWORK` | Solana network (mainnet-beta/devnet) | ✅ |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Solana RPC endpoint | ✅ |
| `NEXT_PUBLIC_ANALYTICS_ID` | Google Analytics ID | ❌ |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry error tracking DSN | ❌ |

### Theme Configuration

Customize the theme in `tailwind.config.ts`:

```typescript
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          900: '#1e3a8a',
        },
      },
    },
  },
}
## 📊 Performance

### Core Web Vitals
- **LCP (Largest Contentful Paint)**: < 2.5s
- **FID (First Input Delay)**: < 100ms
- **CLS (Cumulative Layout Shift)**: < 0.1

### Optimization Features
- **Image Optimization** - Next.js Image component with WebP support
- **Code Splitting** - Dynamic imports and route-based splitting
- **Caching** - Aggressive caching strategies
- **Preloading** - Critical resource preloading
- **Virtual Scrolling** - For large NFT collections

## ♿ Accessibility

### Features
- **WCAG 2.1 AA Compliant** - Meets accessibility standards
- **Screen Reader Support** - Full ARIA implementation
- **Keyboard Navigation** - Complete keyboard accessibility
- **Focus Management** - Proper focus handling
- **High Contrast** - Support for high contrast mode
- **Reduced Motion** - Respects user motion preferences

### Testing
- **Automated Testing** - axe-core integration
- **Manual Testing** - Screen reader testing
- **Lighthouse Audits** - Regular accessibility audits

## 🔒 Security

### Features
- **Content Security Policy** - Strict CSP implementation
- **Security Headers** - HSTS, X-Frame-Options, etc.
- **Input Validation** - Client and server-side validation
- **XSS Protection** - Content sanitization
- **CSRF Protection** - Cross-site request forgery protection

### Best Practices
- **Environment Variables** - Sensitive data protection
- **Dependency Scanning** - Regular security audits
- **Access Control** - Role-based permissions
- **Secure Communications** - HTTPS enforcement

## 📈 Analytics & Monitoring

### Integrated Services
- **Google Analytics 4** - User behavior tracking
- **Sentry** - Error monitoring and performance tracking
- **Vercel Analytics** - Core Web Vitals monitoring
- **Custom Events** - NFT-specific analytics

### Key Metrics
- **Page Views** - Traffic analysis
- **User Engagement** - Time on site, bounce rate
- **Conversion Tracking** - NFT purchases, listings
- **Performance Metrics** - Load times, error rates

## 🤝 Contributing

### Development Workflow

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
4. **Add tests** for new features
5. **Run the test suite**
   ```bash
   npm run test
   npm run test:e2e
   ```
6. **Commit your changes**
   ```bash
   git commit -m 'Add amazing feature'
   ```
7. **Push to your branch**
   ```bash
   git push origin feature/amazing-feature
   ```
8. **Open a Pull Request**

### Code Standards

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **TypeScript** - Type safety
- **Conventional Commits** - Commit message format
- **Code Reviews** - All PRs require review

### Testing Requirements
- **Unit Tests** - All utilities and hooks
- **Component Tests** - All React components
- **Integration Tests** - Critical user flows
- **E2E Tests** - Main user journeys
- **Accessibility Tests** - WCAG compliance

## 🔧 Tech Stack

### Frontend Framework
- **Next.js 15** - React framework with App Router
- **React 19** - Latest React with concurrent features
- **TypeScript** - Type-safe JavaScript

### Styling & UI
- **Tailwind CSS 4** - Utility-first CSS framework
- **Headless UI** - Unstyled, accessible UI components
- **Framer Motion** - Animation library
- **Heroicons** - Beautiful SVG icons

### Blockchain Integration
- **Solana Web3.js** - Solana blockchain interaction
- **@solana/wallet-adapter** - Wallet connection management
- **Phantom & Solflare** - Supported wallet providers

### Development Tools
- **Vite** - Fast build tool
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Husky** - Git hooks

### Testing
- **Jest** - Unit testing framework
- **React Testing Library** - Component testing
- **Playwright** - End-to-end testing
- **axe-core** - Accessibility testing

### Deployment & Monitoring
- **Vercel** - Hosting and deployment
- **GitHub Actions** - CI/CD pipeline
- **Sentry** - Error monitoring
- **Google Analytics** - User analytics

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Next.js Team** - For the amazing React framework
- **Vercel** - For hosting and deployment platform
- **Solana Labs** - For blockchain infrastructure
- **Tailwind CSS** - For the utility-first CSS framework
- **Framer Motion** - For smooth animations
- **Open Source Community** - For all the amazing packages

## 📞 Support

### Documentation
- **[Getting Started Guide](docs/getting-started.md)**
- **[API Documentation](docs/api.md)**
- **[Component Library](docs/components.md)**
- **[Deployment Guide](docs/deployment.md)**

### Community
- **[Discord Server](https://discord.gg/nftverse)** - Community chat
- **[GitHub Discussions](https://github.com/your-username/nftverse/discussions)** - Q&A and ideas
- **[Twitter](https://twitter.com/nftverse)** - Updates and announcements

### Issues
- **[Bug Reports](https://github.com/your-username/nftverse/issues/new?template=bug_report.md)**
- **[Feature Requests](https://github.com/your-username/nftverse/issues/new?template=feature_request.md)**

---

<div align="center">
  <p>Made with ❤️ by the NFTverse team</p>
  <p>⭐ Star us on GitHub if you find this project useful!</p>
</div>
- **Infinite Scroll**: react-infinite-scroll-component

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd nftverse-frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Environment Setup

The application uses Solana Devnet by default. Update the network in `src/providers/WalletProvider.tsx`:

```typescript
const network = WalletAdapterNetwork.Devnet; // or Mainnet, Testnet
```

## 📱 Pages and Features

### Homepage (/)
- Hero section with marketplace overview
- Statistics display (NFTs, users, volume)
- Feature highlights
- Call-to-action buttons

### NFT Browse (/nfts)
- Infinite scroll gallery
- Advanced filtering and search
- Real-time results
- Responsive card layout
- Mock data with 500+ sample NFTs

### Wallet Integration
- Connect with Phantom/Solflare wallets
- Sign-In with Solana (SIWS) authentication
- Real-time balance display with USD conversion
- Session management

## 🔐 Authentication Flow

1. **Connect Wallet**: User selects Phantom or Solflare
2. **Sign Message**: SIWS flow with timestamp verification
3. **Verify Signature**: Backend validates signature using nacl
4. **Session Token**: JWT-like token stored in localStorage
5. **Authenticated State**: UI updates to show authenticated features

## 🎨 Design System

### Colors
- **Primary**: Indigo-based (#6366f1)
- **Secondary**: Purple-based (#8b5cf6)
- **Neutral**: Gray scale for backgrounds and text

### Components
- **Cards**: Elevated with shadows and hover effects
- **Buttons**: Primary, secondary, and ghost variants
- **Forms**: Consistent styling with focus states
- **Layout**: Max-width containers with responsive padding

## 🔄 Data Flow

### NFT Data
```typescript
interface NFTData {
  id: string;
  name: string;
  image: string;
  collection?: Collection;
  creator: Creator;
  price?: Price;
  rarity?: Rarity;
  status: 'listed' | 'auction' | 'not-for-sale';
  // ... more fields
}
```

### Filtering
- Real-time filter application
- URL state management (planned)
- Pagination with infinite scroll
- Search across multiple fields

## 📋 TODO / Next Steps

### Immediate Tasks
- [ ] Connect to actual backend API endpoints
- [ ] Implement real NFT metadata parsing with @metaplex-foundation/js
- [ ] Add image optimization with Cloudflare CDN
- [ ] Implement proper JWT authentication
- [ ] Add error boundaries and better error handling

### Feature Enhancements
- [ ] Individual NFT detail pages (/nfts/[id])
- [ ] Collection pages (/collections/[id])
- [ ] User profiles and portfolios
- [ ] NFT creation and minting interface
- [ ] Buy/sell transaction flows
- [ ] Auction functionality
- [ ] Favorites and watchlists

### Technical Improvements
- [ ] Add unit and integration tests
- [ ] Implement proper state management (Zustand/Redux)
- [ ] Add performance monitoring
- [ ] Implement proper caching strategies
- [ ] Add analytics and tracking
- [ ] SEO optimization and meta tags

### UI/UX Enhancements
- [ ] Add animations and micro-interactions
- [ ] Implement skeleton loading states
- [ ] Add keyboard navigation
- [ ] Improve accessibility (ARIA labels, screen reader support)
- [ ] Add theme switcher
- [ ] Mobile app-like experience (PWA)

## 🐛 Known Issues

1. **Wallet Adapter Styles**: Currently commented out due to PostCSS conflicts
2. **Mock Data**: Using placeholder data instead of real blockchain data
3. **Authentication**: Simple token-based auth, needs proper JWT implementation
4. **Error Handling**: Basic error handling, needs improvement

## 🚀 Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Environment Variables
```env
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_API_URL=your-backend-url
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License.
