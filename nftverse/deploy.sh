#!/bin/bash

# NFTVERSE Deployment Script
# This script handles the deployment of the NFTVERSE Solana program

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
PROGRAM_NAME="nftverse"
CLUSTER=${1:-"devnet"}  # Default to devnet, can override with argument

echo -e "${GREEN}🚀 Starting NFTVERSE deployment to ${CLUSTER}${NC}"

# Function to print status
print_status() {
    echo -e "${YELLOW}📋 $1${NC}"
}

# Function to print success
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Function to print error
print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check prerequisites
print_status "Checking prerequisites..."

if ! command -v anchor &> /dev/null; then
    print_error "Anchor CLI not found. Please install it first."
    exit 1
fi

if ! command -v solana &> /dev/null; then
    print_error "Solana CLI not found. Please install it first."
    exit 1
fi

print_success "Prerequisites check passed"

# Set Solana cluster
print_status "Setting Solana cluster to ${CLUSTER}..."
solana config set --url ${CLUSTER}
print_success "Cluster set to ${CLUSTER}"

# Check wallet balance
print_status "Checking wallet balance..."
BALANCE=$(solana balance --lamports)
MIN_BALANCE=1000000000  # 1 SOL minimum

if [ "$BALANCE" -lt "$MIN_BALANCE" ]; then
    print_error "Insufficient balance. Need at least 1 SOL for deployment."
    if [ "$CLUSTER" = "devnet" ]; then
        print_status "Requesting airdrop..."
        solana airdrop 2
        print_success "Airdrop completed"
    else
        exit 1
    fi
fi

print_success "Wallet balance sufficient"

# Build the program
print_status "Building Anchor program..."
if ! anchor build; then
    print_error "Build failed"
    exit 1
fi
print_success "Program built successfully"

# Get program ID
PROGRAM_ID=$(solana address -k target/deploy/${PROGRAM_NAME}-keypair.json)
print_status "Program ID: ${PROGRAM_ID}"

# Update program ID in lib.rs if needed
print_status "Updating program ID in source code..."
sed -i "s/declare_id!(\".*\")/declare_id!(\"${PROGRAM_ID}\")/" programs/${PROGRAM_NAME}/src/lib.rs
print_success "Program ID updated"

# Rebuild with correct program ID
print_status "Rebuilding with correct program ID..."
if ! anchor build; then
    print_error "Rebuild failed"
    exit 1
fi
print_success "Program rebuilt successfully"

# Deploy the program
print_status "Deploying program to ${CLUSTER}..."
if ! anchor deploy --provider.cluster ${CLUSTER}; then
    print_error "Deployment failed"
    exit 1
fi
print_success "Program deployed successfully"

# Verify deployment
print_status "Verifying deployment..."
if solana program show ${PROGRAM_ID} &> /dev/null; then
    print_success "Program verified on-chain"
else
    print_error "Program verification failed"
    exit 1
fi

# Generate IDL
print_status "Generating IDL..."
if ! anchor idl init --filepath target/idl/${PROGRAM_NAME}.json ${PROGRAM_ID}; then
    print_error "IDL generation failed"
    exit 1
fi
print_success "IDL generated and uploaded"

# Run tests if on devnet
if [ "$CLUSTER" = "devnet" ]; then
    print_status "Running tests..."
    if ! anchor test --skip-deploy --skip-local-validator; then
        print_error "Tests failed"
        exit 1
    fi
    print_success "All tests passed"
fi

# Print deployment summary
echo -e "\n${GREEN}🎉 NFTVERSE Deployment Summary${NC}"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "Program Name:     ${PROGRAM_NAME}"
echo -e "Program ID:       ${PROGRAM_ID}"
echo -e "Cluster:          ${CLUSTER}"
echo -e "Deployment Time:  $(date)"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Save deployment info
cat > deployment-info.json << EOF
{
  "programName": "${PROGRAM_NAME}",
  "programId": "${PROGRAM_ID}",
  "cluster": "${CLUSTER}",
  "deploymentTime": "$(date -Iseconds)",
  "anchorVersion": "$(anchor --version)",
  "solanaVersion": "$(solana --version)"
}
EOF

print_success "Deployment info saved to deployment-info.json"

# Print next steps
echo -e "\n${YELLOW}📝 Next Steps:${NC}"
echo -e "1. Update your frontend with the new Program ID: ${PROGRAM_ID}"
echo -e "2. Test the program using the provided test suite"
echo -e "3. Set up your Arweave/Bundlr configuration for metadata storage"
echo -e "4. Configure Chainlink VRF oracle for randomness"
echo -e "5. Create your first candy machine and start minting!"

echo -e "\n${GREEN}🔗 Useful Commands:${NC}"
echo -e "View program:     solana program show ${PROGRAM_ID}"
echo -e "View logs:        solana logs ${PROGRAM_ID}"
echo -e "Get IDL:          anchor idl fetch ${PROGRAM_ID}"
echo -e "Run tests:        anchor test --skip-deploy"

print_success "NFTVERSE deployment completed successfully! 🎊"
