#!/bin/bash

# NFTVerse Deployment Script
# Comprehensive deployment automation for NFTVerse Solana program

set -e  # Exit on any error

echo "🚀 NFTVerse Deployment Script Starting..."
echo "==============================================="

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
NETWORK=${1:-devnet}  # Default to devnet, can be overridden
KEYPAIR_PATH=${2:-~/.config/solana/id.json}

echo -e "${BLUE}Network: ${NETWORK}${NC}"
echo -e "${BLUE}Keypair: ${KEYPAIR_PATH}${NC}"
echo ""

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to print success message
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Function to print error message
error() {
    echo -e "${RED}❌ $1${NC}"
}

# Function to print warning message
warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Function to print info message
info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check prerequisites
echo "🔍 Checking prerequisites..."

if ! command_exists rustc; then
    error "Rust is not installed. Please install Rust first."
    exit 1
fi
success "Rust is installed"

if ! command_exists solana; then
    error "Solana CLI is not installed. Please install Solana CLI first."
    exit 1
fi
success "Solana CLI is installed"

if ! command_exists anchor; then
    error "Anchor is not installed. Please install Anchor first."
    exit 1
fi
ANCHOR_VERSION=$(anchor --version)
success "Anchor is installed: $ANCHOR_VERSION"

if ! command_exists node; then
    error "Node.js is not installed. Please install Node.js first."
    exit 1
fi
NODE_VERSION=$(node --version)
success "Node.js is installed: $NODE_VERSION"

if ! command_exists yarn; then
    warning "Yarn is not installed. Using npm instead."
    PACKAGE_MANAGER="npm"
else
    PACKAGE_MANAGER="yarn"
    success "Yarn is installed"
fi

echo ""

# Check Solana configuration
echo "⚙️  Configuring Solana..."

# Set network
solana config set --url $NETWORK
success "Set Solana network to $NETWORK"

# Set keypair
if [ -f "$KEYPAIR_PATH" ]; then
    solana config set --keypair $KEYPAIR_PATH
    success "Set keypair to $KEYPAIR_PATH"
else
    warning "Keypair not found at $KEYPAIR_PATH"
    echo "Generating new keypair..."
    solana-keygen new --outfile $KEYPAIR_PATH
    success "Generated new keypair at $KEYPAIR_PATH"
fi

# Check balance
BALANCE=$(solana balance --keypair $KEYPAIR_PATH)
info "Current balance: $BALANCE"

if [[ "$NETWORK" == "devnet" ]]; then
    echo "💰 Requesting airdrop for devnet..."
    solana airdrop 2 --keypair $KEYPAIR_PATH || warning "Airdrop failed or rate limited"
    BALANCE=$(solana balance --keypair $KEYPAIR_PATH)
    info "Balance after airdrop: $BALANCE"
fi

echo ""

# Install dependencies
echo "📦 Installing dependencies..."

if [ -f "package.json" ]; then
    if [ "$PACKAGE_MANAGER" = "yarn" ]; then
        yarn install
    else
        npm install
    fi
    success "Node.js dependencies installed"
else
    warning "No package.json found, skipping Node.js dependencies"
fi

echo ""

# Build the program
echo "🔨 Building the program..."

# Clean previous build
if [ -d "target" ]; then
    rm -rf target
    info "Cleaned previous build"
fi

# Build
anchor build
success "Program built successfully"

# Get program ID
PROGRAM_ID=$(solana address -k target/deploy/nftverse-keypair.json)
info "Program ID: $PROGRAM_ID"

echo ""

# Update configuration files
echo "📝 Updating configuration files..."

# Update Anchor.toml
if [ -f "Anchor.toml" ]; then
    # Backup original
    cp Anchor.toml Anchor.toml.backup
    
    # Update program ID in Anchor.toml
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s/nftverse = \".*\"/nftverse = \"$PROGRAM_ID\"/" Anchor.toml
    else
        # Linux
        sed -i "s/nftverse = \".*\"/nftverse = \"$PROGRAM_ID\"/" Anchor.toml
    fi
    success "Updated Anchor.toml with program ID"
else
    error "Anchor.toml not found"
    exit 1
fi

# Update lib.rs
if [ -f "programs/nftverse/src/lib.rs" ]; then
    # Backup original
    cp programs/nftverse/src/lib.rs programs/nftverse/src/lib.rs.backup
    
    # Update program ID in lib.rs
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s/declare_id!(\".*\")/declare_id!(\"$PROGRAM_ID\")/" programs/nftverse/src/lib.rs
    else
        # Linux
        sed -i "s/declare_id!(\".*\")/declare_id!(\"$PROGRAM_ID\")/" programs/nftverse/src/lib.rs
    fi
    success "Updated lib.rs with program ID"
else
    error "lib.rs not found"
    exit 1
fi

# Rebuild with updated program ID
echo "🔄 Rebuilding with updated program ID..."
anchor build
success "Program rebuilt with updated ID"

echo ""

# Deploy the program
echo "🚀 Deploying the program..."

if [[ "$NETWORK" == "mainnet-beta" ]]; then
    warning "Deploying to MAINNET. This will cost real SOL!"
    read -p "Are you sure you want to continue? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        error "Deployment cancelled"
        exit 1
    fi
fi

anchor deploy --network $NETWORK
success "Program deployed successfully to $NETWORK"

# Get final program address
DEPLOYED_ADDRESS=$(solana address -k target/deploy/nftverse-keypair.json)
info "Deployed program address: $DEPLOYED_ADDRESS"

echo ""

# Run tests (if not mainnet)
if [[ "$NETWORK" != "mainnet-beta" ]]; then
    echo "🧪 Running tests..."
    
    # Update test configuration for network
    export ANCHOR_PROVIDER_URL=$(solana config get | grep "RPC URL" | awk '{print $3}')
    export ANCHOR_WALLET=$KEYPAIR_PATH
    
    if anchor test --skip-deploy; then
        success "All tests passed"
    else
        warning "Some tests failed, but deployment was successful"
    fi
    
    echo ""
fi

# Create deployment info file
echo "📋 Creating deployment information..."

cat > deployment-info.json << EOF
{
    "network": "$NETWORK",
    "programId": "$DEPLOYED_ADDRESS",
    "deployedAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
    "deployer": "$(solana address --keypair $KEYPAIR_PATH)",
    "anchorVersion": "$ANCHOR_VERSION",
    "nodeVersion": "$NODE_VERSION",
    "solanaVersion": "$(solana --version)",
    "rpcUrl": "$(solana config get | grep "RPC URL" | awk '{print $3}')"
}
EOF

success "Deployment info saved to deployment-info.json"

# Create environment file for frontend
cat > .env.deployment << EOF
# NFTVerse Deployment Environment Variables
ANCHOR_PROVIDER_URL=$(solana config get | grep "RPC URL" | awk '{print $3}')
ANCHOR_WALLET=$KEYPAIR_PATH
NFTVERSE_PROGRAM_ID=$DEPLOYED_ADDRESS
SOLANA_NETWORK=$NETWORK
EOF

success "Environment variables saved to .env.deployment"

echo ""
echo "🎉 Deployment completed successfully!"
echo "==============================================="
echo -e "${GREEN}✅ Program ID: $DEPLOYED_ADDRESS${NC}"
echo -e "${GREEN}✅ Network: $NETWORK${NC}"
echo -e "${GREEN}✅ RPC URL: $(solana config get | grep "RPC URL" | awk '{print $3}')${NC}"
echo ""
echo "📖 Next steps:"
echo "1. Update your frontend with the new program ID"
echo "2. Test the deployed program with the provided test scripts"
echo "3. Monitor the program using Solana explorers"
echo ""

if [[ "$NETWORK" == "devnet" ]]; then
    echo "🔍 View on Solana Explorer:"
    echo "https://explorer.solana.com/address/$DEPLOYED_ADDRESS?cluster=devnet"
elif [[ "$NETWORK" == "mainnet-beta" ]]; then
    echo "🔍 View on Solana Explorer:"
    echo "https://explorer.solana.com/address/$DEPLOYED_ADDRESS"
fi

echo ""
echo "📁 Important files created/updated:"
echo "- deployment-info.json (deployment details)"
echo "- .env.deployment (environment variables)"
echo "- Anchor.toml.backup (original configuration backup)"
echo "- lib.rs.backup (original source backup)"

echo ""
echo -e "${BLUE}Happy building! 🏗️${NC}"
