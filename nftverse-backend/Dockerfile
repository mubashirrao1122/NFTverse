# Use Node.js 20 LTS Alpine for smaller image size and latest features
FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Install dependencies for native modules and security updates
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    libc6-compat \
    dumb-init \
    && ln -sf python3 /usr/bin/python

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
FROM base AS deps
RUN npm ci --only=production && npm cache clean --force

# Build stage
FROM base AS build
RUN npm ci
COPY src/ ./src/
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nftverse -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy built application
COPY --from=build /app/dist ./dist

# Copy environment file
COPY .env.example .env

# Change ownership to non-root user
RUN chown -R nftverse:nodejs /app
USER nftverse

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8080/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start application
CMD ["node", "dist/index.js"]

# Labels for better organization
LABEL name="nftverse-backend" \
      version="1.0.0" \
      description="NFTVerse Solana NFT Marketplace Backend API" \
      maintainer="NFTVerse Team"
