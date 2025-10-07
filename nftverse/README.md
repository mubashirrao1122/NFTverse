# NFTVERSE - Secure Solana NFT Program

A comprehensive, secure Solana program for minting NFTs with Metaplex integration, Chainlink VRF randomness, and Arweave metadata storage.

## Features

🔐 **Security First**
- Comprehensive input validation
- Access control with signer verification
- Secure PDA derivation
- Protection against common attack vectors

🎨 **NFT Standards Compliance**
- Full Metaplex Token Metadata integration
- SPL Token compatibility
- Master Edition creation for unique NFTs
- Collection-based organization

� **Candy Machine v3**
- Configurable max supply limits
- Dynamic pricing controls
- Authority-based management
- Real-time minting statistics

📁 **Collections Management**
- Create and manage NFT collections
- Verify NFT collection membership
- Collection metadata storage in Arweave
- Authority-based collection verification

🔄 **Lazy Minting**
- Off-chain metadata creation
- Deferred minting on purchase
- Cost-effective pre-launch setup
- On-demand NFT creation

🛒 **Trading & Marketplace**
- List NFTs for sale with escrow
- Secure SOL/NFT transfers
- Delist functionality
- Event-driven trading system

�🎲 **Randomness Integration**
- Chainlink VRF integration for provably fair trait generation
- On-chain random trait assignment
- Customizable rarity distributions

📦 **Decentralized Storage**
- Arweave integration via Bundlr
- Permanent metadata storage
- Cost-efficient batch uploads

## Project Structure

```
nftverse/
├── programs/nftverse/src/
│   ├── lib.rs              # Main program logic
│   └── metadata.rs         # Arweave metadata utilities
├── tests/
│   └── nftverse.ts         # Comprehensive test suite
├── app/
│   └── arweave.ts          # Frontend Arweave utilities
├── Anchor.toml             # Anchor configuration
├── Cargo.toml              # Rust dependencies
└── package.json            # NPM dependencies
```

## Installation

1. **Install Prerequisites**
   ```bash
   # Install Rust
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   
   # Install Solana CLI
   sh -c "$(curl -sSfL https://release.solana.com/v1.18.26/install)"
   
   # Install Anchor CLI
   sudo npm install -g @coral-xyz/anchor-cli
   ```

2. **Clone and Setup**
   ```bash
   git clone <your-repo>
   cd nftverse
   npm install
   ```

3. **Configure Solana**
   ```bash
   # Set to devnet
   solana config set --url devnet
   
   # Generate a new keypair (if needed)
   solana-keygen new
   
   # Airdrop SOL for testing
   solana airdrop 2
   ```

## Program Instructions

### 1. Create Candy Machine
Initialize a new NFT collection with configurable parameters.

```rust
pub fn create_candy_machine(
    ctx: Context<CreateCandyMachine>,
    max_supply: u64,           // Maximum NFTs in collection
    mint_price: u64,           // Price per NFT in lamports
    collection_name: String,   // Collection name
    collection_symbol: String, // Collection symbol
    collection_uri: String,    // Collection metadata URI
    seller_fee_basis_points: u16, // Royalty percentage (0-10000)
) -> Result<()>
```

### 2. Create Collection
Create a collection for grouping NFTs.

```rust
pub fn create_collection(
    ctx: Context<CreateCollection>,
    name: String,              // Collection name
    symbol: String,            // Collection symbol
    uri: String,               // Collection metadata URI
    seller_fee_basis_points: u16, // Royalty percentage
) -> Result<()>
```

### 3. Mint NFT
Mint a new NFT with random traits using Chainlink VRF.

```rust
pub fn mint_nft(
    ctx: Context<MintNft>,
    metadata_uri: String,      // Arweave metadata URI
    name: String,              // NFT name
    symbol: String,            // NFT symbol
    vrf_request_id: [u8; 32], // VRF request identifier
) -> Result<()>
```

### 4. Lazy Mint
Create off-chain metadata for deferred minting.

```rust
pub fn lazy_mint(
    ctx: Context<LazyMint>,
    metadata_uri: String,      // Arweave metadata URI
    name: String,              // NFT name
    symbol: String,            // NFT symbol
    price: u64,                // Mint price in lamports
    collection: Option<Pubkey>, // Optional collection
) -> Result<()>
```

### 5. Execute Lazy Mint
Mint NFT from lazy mint on purchase.

```rust
pub fn execute_lazy_mint(
    ctx: Context<ExecuteLazyMint>,
) -> Result<()>
```

### 6. List NFT
List an NFT for sale with escrow.

```rust
pub fn list_nft(
    ctx: Context<ListNft>,
    price: u64,                // Sale price in lamports
) -> Result<()>
```

### 7. Buy NFT
Purchase a listed NFT.

```rust
pub fn buy_nft(
    ctx: Context<BuyNft>,
) -> Result<()>
```

### 8. Delist NFT
Remove NFT from sale and return to owner.

```rust
pub fn delist_nft(
    ctx: Context<DelistNft>,
) -> Result<()>
```

### 9. Request Randomness
Request randomness from Chainlink VRF for trait generation.

```rust
pub fn request_randomness(
    ctx: Context<RequestRandomness>,
    request_id: [u8; 32],     // Unique request identifier
) -> Result<()>
```

### 10. Update Candy Machine
Update candy machine settings (authority only).

```rust
pub fn update_candy_machine(
    ctx: Context<UpdateCandyMachine>,
    new_mint_price: Option<u64>, // New mint price
    is_active: Option<bool>,     // Enable/disable minting
) -> Result<()>
```

## Usage Examples

### Frontend Integration

```typescript
import { Program, AnchorProvider } from "@coral-xyz/anchor";
import { Nftverse } from "./target/types/nftverse";
import { ArweaveUploader, generateNftMetadata } from "./app/arweave";

// Initialize program
const provider = AnchorProvider.env();
const program = new Program<Nftverse>(idl, programId, provider);

// Create candy machine
const tx = await program.methods
  .createCandyMachine(
    new anchor.BN(1000),     // max supply
    new anchor.BN(100000000), // 0.1 SOL price
    "My Collection",
    "MC",
    "https://arweave.net/metadata",
    500                      // 5% royalty
  )
  .accounts({
    // ... accounts
  })
  .rpc();

// Upload metadata to Arweave
const uploader = new ArweaveUploader(privateKey);
const metadata = generateNftMetadata(1, "Description", imageUri, traits, creator);
const metadataUri = await uploader.uploadMetadata(metadata);

// Mint NFT
const mintTx = await program.methods
  .mintNft(metadataUri, "NFT Name", "SYMBOL", requestId)
  .accounts({
    // ... accounts
  })
  .rpc();
```

## Testing

Run the comprehensive test suite:

```bash
# Build the program
anchor build

# Run tests
anchor test

# Run specific test file
anchor test --skip-deploy tests/nftverse.ts
```

### Test Coverage

- ✅ Candy machine creation and validation
- ✅ NFT minting with trait generation
- ✅ VRF randomness request/fulfillment
- ✅ Access control and authorization
- ✅ Error handling for edge cases
- ✅ Max supply enforcement
- ✅ Payment processing

## Security Features

### Input Validation
- All string inputs are validated for emptiness
- Numeric inputs are range-checked
- Account ownership verification
- Signer authentication

### Access Control
- Authority-only functions for candy machine management
- VRF oracle authorization for randomness fulfillment
- Proper PDA derivation and verification

### Economic Security
- Payment verification before minting
- Proper fund transfers
- Royalty enforcement
- Max supply limits

## Deployment

### Local Development
```bash
# Start local validator
solana-test-validator

# Deploy program
anchor deploy
```

### Devnet Deployment
```bash
# Configure for devnet
anchor build
solana config set --url devnet

# Deploy to devnet
anchor deploy --provider.cluster devnet
```

### Mainnet Deployment
```bash
# Configure for mainnet
solana config set --url mainnet-beta

# Deploy to mainnet (requires SOL for deployment costs)
anchor deploy --provider.cluster mainnet-beta
```

## Configuration

### Environment Variables
```bash
# Anchor provider
ANCHOR_PROVIDER_URL=https://api.devnet.solana.com
ANCHOR_WALLET=~/.config/solana/id.json

# Arweave/Bundlr
BUNDLR_URL=https://node1.bundlr.network
ARWEAVE_GATEWAY=https://arweave.net

# Chainlink VRF
VRF_ORACLE_PUBKEY=HEvSKofvBgfaexv23kMabbYqxasxp3xQ6BFslbEDDnGw
```

## Error Codes

| Code | Error | Description |
|------|-------|-------------|
| 6000 | InvalidMaxSupply | Max supply must be greater than 0 |
| 6001 | InvalidMintPrice | Mint price must be greater than 0 |
| 6002 | InvalidCollectionName | Collection name cannot be empty |
| 6003 | InvalidRoyaltyPercentage | Royalty must be 0-10000 basis points |
| 6004 | CandyMachineNotActive | Candy machine is not active |
| 6005 | MaxSupplyReached | Maximum supply has been reached |
| 6006 | InvalidMetadataUri | Metadata URI is invalid |
| 6007 | InsufficientFunds | Insufficient funds for minting |
| 6008 | UnauthorizedAccess | Unauthorized access attempt |
| 6009 | UnauthorizedVrfOracle | Unauthorized VRF oracle |
| 6010 | RandomnessAlreadyFulfilled | Randomness already fulfilled |

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For questions and support:
- Create an issue in the GitHub repository
- Join our Discord community
- Check the documentation

## Roadmap

- [ ] Cross-chain bridge integration
- [ ] Advanced trait generation algorithms
- [ ] Marketplace integration
- [ ] Governance token implementation
- [ ] Staking mechanisms
- [ ] Layer 2 scaling solutions
