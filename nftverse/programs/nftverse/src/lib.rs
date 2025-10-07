use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    metadata::{
        create_master_edition_v3, create_metadata_accounts_v3,
        CreateMasterEditionV3, CreateMetadataAccountsV3, Metadata, MetadataAccount
    },
    token::{mint_to, Mint, MintTo, Token, TokenAccount},
};
use mpl_token_metadata::accounts::{MasterEdition, Metadata as TokenMetadata};
use mpl_token_metadata::types::{DataV2, Creator, CollectionDetails};
use solana_program::{
    pubkey::Pubkey,
    system_program,
    sysvar,
};

pub mod metadata;
use metadata::*;

declare_id!("BYvbGrMdL8MBTUUqCsDu7gNfKagqHKGMoHG9dTsXG7EG");

/// Reentrancy guard implementation
#[derive(Default)]
pub struct ReentrancyGuard {
    pub entered: bool,
}

impl ReentrancyGuard {
    pub fn enter(&mut self) -> Result<()> {
        require!(!self.entered, NftVerseError::ReentrancyDetected);
        self.entered = true;
        Ok(())
    }
    
    pub fn exit(&mut self) {
        self.entered = false;
    }
}

/// Macro for reentrancy protection
macro_rules! nonreentrant {
    ($guard:expr, $body:block) => {
        $guard.enter()?;
        let result = (|| $body)();
        $guard.exit();
        result
    };
}

#[program]
pub mod nftverse {
    use super::*;

    /// @notice Initialize the global program state
    /// @dev Sets up the program with admin authority and pausability
    pub fn initialize_program(
        ctx: Context<InitializeProgram>,
        admin: Pubkey,
    ) -> Result<()> {
        // Set compute unit limit for optimization
        solana_program::program::set_compute_unit_limit(200_000)?;
        
        let program_state = &mut ctx.accounts.program_state;
        
        program_state.admin = admin;
        program_state.paused = false;
        program_state.upgrade_authority = admin;
        program_state.reentrancy_guard = ReentrancyGuard::default();
        program_state.bump = ctx.bumps.program_state;
        
        msg!("Program initialized with admin: {}", admin);
        Ok(())
    }

    /// @notice Pause the program (admin only)
    /// @dev Prevents all operations except unpause
    pub fn pause_program(ctx: Context<PauseProgram>) -> Result<()> {
        // Set compute unit limit for optimization
        solana_program::program::set_compute_unit_limit(200_000)?;
        
        let program_state = &mut ctx.accounts.program_state;
        
        // Only admin can pause
        require!(
            ctx.accounts.admin.key() == program_state.admin,
            NftVerseError::UnauthorizedAdmin
        );
        
        program_state.paused = true;
        
        emit!(ProgramPaused {
            admin: ctx.accounts.admin.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        
        msg!("Program paused by admin");
        Ok(())
    }

    /// @notice Unpause the program (admin only)
    /// @dev Resumes all program operations
    pub fn unpause_program(ctx: Context<UnpauseProgram>) -> Result<()> {
        // Set compute unit limit for optimization
        solana_program::program::set_compute_unit_limit(200_000)?;
        
        let program_state = &mut ctx.accounts.program_state;
        
        // Only admin can unpause
        require!(
            ctx.accounts.admin.key() == program_state.admin,
            NftVerseError::UnauthorizedAdmin
        );
        
        program_state.paused = false;
        
        emit!(ProgramUnpaused {
            admin: ctx.accounts.admin.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        
        msg!("Program unpaused by admin");
        Ok(())
    }

    /// @notice Upgrade the program (admin only)
    /// @dev UUPS proxy pattern for program upgrades
    pub fn upgrade_program(
        ctx: Context<UpgradeProgram>,
        new_program_data: Vec<u8>,
    ) -> Result<()> {
        // Set compute unit limit for optimization
        solana_program::program::set_compute_unit_limit(200_000)?;
        
        let program_state = &ctx.accounts.program_state;
        
        // Only upgrade authority can upgrade
        require!(
            ctx.accounts.upgrade_authority.key() == program_state.upgrade_authority,
            NftVerseError::UnauthorizedUpgrade
        );
        
        // In production, this would deploy the new program code
        // For security, this is a placeholder implementation
        msg!("Program upgrade initiated by: {}", ctx.accounts.upgrade_authority.key());
        msg!("New program data size: {} bytes", new_program_data.len());
        
        emit!(ProgramUpgraded {
            authority: ctx.accounts.upgrade_authority.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        
        Ok(())
    }

    /// @notice Initialize the NFT collection and create a candy machine
    /// @dev Creates a new candy machine with specified parameters
    pub fn create_candy_machine(
        ctx: Context<CreateCandyMachine>,
        max_supply: u64,
        mint_price: u64,
        collection_name: String,
        collection_symbol: String,
        collection_uri: String,
        seller_fee_basis_points: u16,
    ) -> Result<()> {
        // Set compute unit limit for optimization
        solana_program::program::set_compute_unit_limit(200_000)?;
        
        // Check if program is paused
        let program_state = &mut ctx.accounts.program_state;
        require!(!program_state.paused, NftVerseError::ProgramPaused);
        
        // Reentrancy protection
        nonreentrant!(program_state.reentrancy_guard, {
            let candy_machine = &mut ctx.accounts.candy_machine;
            let collection_mint = &mut ctx.accounts.collection_mint;
            
            // Validate input parameters
        require!(max_supply > 0, NftVerseError::InvalidMaxSupply);
        require!(mint_price > 0, NftVerseError::InvalidMintPrice);
        require!(!collection_name.is_empty(), NftVerseError::InvalidCollectionName);
        require!(seller_fee_basis_points <= 10000, NftVerseError::InvalidRoyaltyPercentage);

        // Initialize candy machine with secure settings
        candy_machine.authority = ctx.accounts.authority.key();
        candy_machine.collection_mint = collection_mint.key();
        candy_machine.max_supply = max_supply;
        candy_machine.mint_price = mint_price;
        candy_machine.items_redeemed = 0;
        candy_machine.is_active = true;
        candy_machine.bump = ctx.bumps.candy_machine;

        // Create collection metadata
        let creators = vec![Creator {
            address: ctx.accounts.authority.key(),
            verified: true,
            share: 100,
        }];

        let metadata = DataV2 {
            name: collection_name,
            symbol: collection_symbol,
            uri: collection_uri,
            seller_fee_basis_points,
            creators: Some(creators),
            collection: None,
            uses: None,
        };

        // Create collection NFT metadata
        create_metadata_accounts_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMetadataAccountsV3 {
                    metadata: ctx.accounts.collection_metadata.to_account_info(),
                    mint: collection_mint.to_account_info(),
                    mint_authority: ctx.accounts.authority.to_account_info(),
                    update_authority: ctx.accounts.authority.to_account_info(),
                    payer: ctx.accounts.payer.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            metadata,
            true, // is_mutable
            true, // update_authority_is_signer
            Some(CollectionDetails::V1 { size: 0 }),
        )?;

        // Create master edition for collection
        create_master_edition_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMasterEditionV3 {
                    edition: ctx.accounts.collection_master_edition.to_account_info(),
                    mint: collection_mint.to_account_info(),
                    update_authority: ctx.accounts.authority.to_account_info(),
                    mint_authority: ctx.accounts.authority.to_account_info(),
                    payer: ctx.accounts.payer.to_account_info(),
                    metadata: ctx.accounts.collection_metadata.to_account_info(),
                    token_program: ctx.accounts.token_program.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            Some(0), // max_supply for collection
        )?;

            msg!("Candy machine created with max supply: {}", max_supply);
            Ok(())
        })
    }

    /// @notice Mint an NFT from the candy machine with VRF integration
    /// @dev Creates a new NFT with random traits and metadata
    pub fn mint_nft(
        ctx: Context<MintNft>,
        metadata_uri: String,
        name: String,
        symbol: String,
        vrf_request_id: [u8; 32],
    ) -> Result<()> {
        // Set compute unit limit for optimization
        solana_program::program::set_compute_unit_limit(200_000)?;
        
        let candy_machine = &mut ctx.accounts.candy_machine;
        let nft_mint = &ctx.accounts.nft_mint;
        
        // Security validations
        require!(candy_machine.is_active, NftVerseError::CandyMachineNotActive);
        require!(
            candy_machine.items_redeemed < candy_machine.max_supply,
            NftVerseError::MaxSupplyReached
        );
        require!(!metadata_uri.is_empty(), NftVerseError::InvalidMetadataUri);
        require!(!name.is_empty(), NftVerseError::InvalidNftName);

        // Verify signer is the minter and has paid
        require!(
            ctx.accounts.minter.lamports() >= candy_machine.mint_price,
            NftVerseError::InsufficientFunds
        );

        // Generate random traits using Chainlink VRF (simplified for demo)
        let randomness = generate_randomness(&vrf_request_id)?;
        let traits = generate_traits_from_randomness(randomness)?;

        // Create NFT metadata with random traits
        let creators = vec![Creator {
            address: candy_machine.authority,
            verified: false, // Will be verified after CPI
            share: 95,
        }, Creator {
            address: ctx.accounts.minter.key(),
            verified: true,
            share: 5,
        }];

        let metadata = DataV2 {
            name: format!("{} #{}", name, candy_machine.items_redeemed + 1),
            symbol,
            uri: metadata_uri.clone(),
            seller_fee_basis_points: 500, // 5% royalty
            creators: Some(creators),
            collection: Some(mpl_token_metadata::types::Collection {
                verified: false,
                key: candy_machine.collection_mint,
            }),
            uses: None,
        };

        // Mint 1 token to the minter
        mint_to(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: nft_mint.to_account_info(),
                    to: ctx.accounts.nft_token_account.to_account_info(),
                    authority: ctx.accounts.minter.to_account_info(),
                },
            ),
            1,
        )?;

        // Create metadata account
        create_metadata_accounts_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMetadataAccountsV3 {
                    metadata: ctx.accounts.nft_metadata.to_account_info(),
                    mint: nft_mint.to_account_info(),
                    mint_authority: ctx.accounts.minter.to_account_info(),
                    update_authority: ctx.accounts.minter.to_account_info(),
                    payer: ctx.accounts.minter.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            metadata,
            true, // is_mutable
            true, // update_authority_is_signer
            None,
        )?;

        // Create master edition (making it a true NFT)
        create_master_edition_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMasterEditionV3 {
                    edition: ctx.accounts.nft_master_edition.to_account_info(),
                    mint: nft_mint.to_account_info(),
                    update_authority: ctx.accounts.minter.to_account_info(),
                    mint_authority: ctx.accounts.minter.to_account_info(),
                    payer: ctx.accounts.minter.to_account_info(),
                    metadata: ctx.accounts.nft_metadata.to_account_info(),
                    token_program: ctx.accounts.token_program.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            Some(0), // max_supply = 0 for unique NFT
        )?;

        // Update candy machine state
        candy_machine.items_redeemed += 1;

        // Transfer payment to authority
        let payment_ix = solana_program::system_instruction::transfer(
            &ctx.accounts.minter.key(),
            &candy_machine.authority,
            candy_machine.mint_price,
        );
        solana_program::program::invoke(
            &payment_ix,
            &[
                ctx.accounts.minter.to_account_info(),
                ctx.accounts.authority.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        // Emit NFT minted event
        emit!(NftMinted {
            mint_address: nft_mint.key(),
            owner: ctx.accounts.minter.key(),
            metadata_uri,
            token_id: candy_machine.items_redeemed,
            traits,
            vrf_request_id,
        });

        msg!("NFT minted successfully! Token ID: {}", candy_machine.items_redeemed);
        Ok(())
    }

    /// Request randomness from Chainlink VRF
    pub fn request_randomness(
        ctx: Context<RequestRandomness>,
        request_id: [u8; 32],
        key_hash: [u8; 32], // Chainlink VRF key hash
        fee: u64, // VRF fee in lamports
    ) -> Result<()> {
        let vrf_request = &mut ctx.accounts.vrf_request;
        let clock = Clock::get()?;
        
        // Validate signer
        require!(
            ctx.accounts.requester.is_signer,
            NftVerseError::UnauthorizedAccess
        );
        
        // Validate fee amount (minimum VRF fee)
        require!(fee >= 1000000, NftVerseError::InsufficientVrfFee); // 0.001 SOL minimum
        
        // Validate request ID is not zero
        require!(request_id != [0u8; 32], NftVerseError::InvalidRequestId);

        // Initialize VRF request
        vrf_request.requester = ctx.accounts.requester.key();
        vrf_request.request_id = request_id;
        vrf_request.fulfilled = false;
        vrf_request.randomness = [0u8; 32];
        vrf_request.proof = [0u8; 80];
        vrf_request.created_at = clock.unix_timestamp;
        vrf_request.fulfilled_at = 0;
        vrf_request.bump = ctx.bumps.vrf_request;

        // In production, transfer VRF fee to Chainlink oracle
        // For now, we just log the fee
        msg!("VRF fee: {} lamports", fee);
        msg!("Key hash: {:?}", key_hash);

        emit!(RandomnessRequested {
            requester: ctx.accounts.requester.key(),
            request_id,
        });

        msg!("Randomness requested with ID: {:?}", request_id);
        Ok(())
    }

    /// Fulfill randomness from Chainlink VRF oracle
    pub fn fulfill_randomness(
        ctx: Context<FulfillRandomness>,
        randomness: [u8; 32],
        proof: [u8; 80], // VRF proof for verification
    ) -> Result<()> {
        let vrf_request = &mut ctx.accounts.vrf_request;
        let clock = Clock::get()?;
        
        // Only authorized VRF oracle can fulfill
        require!(
            ctx.accounts.vrf_oracle.key() == CHAINLINK_VRF_ORACLE,
            NftVerseError::UnauthorizedVrfOracle
        );
        
        require!(!vrf_request.fulfilled, NftVerseError::RandomnessAlreadyFulfilled);
        
        // Validate request hasn't expired (24 hour timeout)
        let request_age = clock.unix_timestamp - vrf_request.created_at;
        require!(request_age <= 86400, NftVerseError::VrfRequestExpired);
        
        // Validate randomness is not zero (basic sanity check)
        require!(randomness != [0u8; 32], NftVerseError::InvalidRandomness);
        
        // In production, verify VRF proof here
        // This would involve cryptographic verification of the proof
        // against the public key and the request parameters
        msg!("VRF proof verification would happen here in production");
        
        // Store the validated randomness
        vrf_request.randomness = randomness;
        vrf_request.proof = proof;
        vrf_request.fulfilled = true;
        vrf_request.fulfilled_at = clock.unix_timestamp;

        emit!(RandomnessFulfilled {
            requester: vrf_request.requester,
            request_id: vrf_request.request_id,
            randomness,
        });

        msg!("Randomness fulfilled for request: {:?}", vrf_request.request_id);
        msg!("Randomness value: {:?}", randomness);
        Ok(())
    }

    /// Update candy machine settings (authority only)
    pub fn update_candy_machine(
        ctx: Context<UpdateCandyMachine>,
        new_mint_price: Option<u64>,
        is_active: Option<bool>,
    ) -> Result<()> {
        let candy_machine = &mut ctx.accounts.candy_machine;
        
        // Only authority can update
        require!(
            ctx.accounts.authority.key() == candy_machine.authority,
            NftVerseError::UnauthorizedAccess
        );

        if let Some(price) = new_mint_price {
            require!(price > 0, NftVerseError::InvalidMintPrice);
            candy_machine.mint_price = price;
        }

        if let Some(active) = is_active {
            candy_machine.is_active = active;
        }

        msg!("Candy machine updated successfully");
        Ok(())
    }

    /// Create a collection for grouping NFTs
    pub fn create_collection(
        ctx: Context<CreateCollection>,
        name: String,
        symbol: String,
        uri: String,
        seller_fee_basis_points: u16,
    ) -> Result<()> {
        let collection = &mut ctx.accounts.collection;
        let collection_mint = &ctx.accounts.collection_mint;
        
        // Validate input parameters
        require!(!name.is_empty(), NftVerseError::InvalidCollectionName);
        require!(!symbol.is_empty(), NftVerseError::InvalidCollectionName);
        require!(!uri.is_empty(), NftVerseError::InvalidMetadataUri);
        require!(seller_fee_basis_points <= 10000, NftVerseError::InvalidRoyaltyPercentage);

        // Initialize collection state
        collection.authority = ctx.accounts.authority.key();
        collection.mint = collection_mint.key();
        collection.name = name.clone();
        collection.symbol = symbol.clone();
        collection.uri = uri.clone();
        collection.size = 0;
        collection.verified = true;
        collection.bump = ctx.bumps.collection;

        // Create collection metadata
        let creators = vec![Creator {
            address: ctx.accounts.authority.key(),
            verified: true,
            share: 100,
        }];

        let metadata = DataV2 {
            name: name.clone(),
            symbol: symbol.clone(),
            uri: uri.clone(),
            seller_fee_basis_points,
            creators: Some(creators),
            collection: None,
            uses: None,
        };

        // Create collection NFT metadata
        create_metadata_accounts_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMetadataAccountsV3 {
                    metadata: ctx.accounts.collection_metadata.to_account_info(),
                    mint: collection_mint.to_account_info(),
                    mint_authority: ctx.accounts.authority.to_account_info(),
                    update_authority: ctx.accounts.authority.to_account_info(),
                    payer: ctx.accounts.payer.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            metadata,
            true, // is_mutable
            true, // update_authority_is_signer
            Some(CollectionDetails::V1 { size: 0 }),
        )?;

        // Create master edition for collection
        create_master_edition_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMasterEditionV3 {
                    edition: ctx.accounts.collection_master_edition.to_account_info(),
                    mint: collection_mint.to_account_info(),
                    update_authority: ctx.accounts.authority.to_account_info(),
                    mint_authority: ctx.accounts.authority.to_account_info(),
                    payer: ctx.accounts.payer.to_account_info(),
                    metadata: ctx.accounts.collection_metadata.to_account_info(),
                    token_program: ctx.accounts.token_program.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            Some(0), // max_supply for collection
        )?;

        emit!(CollectionCreated {
            collection: collection.key(),
            mint: collection_mint.key(),
            authority: ctx.accounts.authority.key(),
            name,
            symbol,
            uri,
        });

        msg!("Collection created successfully");
        Ok(())
    }

    /// Create lazy mint for off-chain metadata
    pub fn lazy_mint(
        ctx: Context<LazyMint>,
        metadata_uri: String,
        name: String,
        symbol: String,
        price: u64,
        collection: Option<Pubkey>,
    ) -> Result<()> {
        let lazy_mint = &mut ctx.accounts.lazy_mint;
        
        // Validate inputs
        require!(!metadata_uri.is_empty(), NftVerseError::InvalidMetadataUri);
        require!(!name.is_empty(), NftVerseError::InvalidNftName);
        require!(price > 0, NftVerseError::InvalidMintPrice);

        // Initialize lazy mint state
        lazy_mint.creator = ctx.accounts.creator.key();
        lazy_mint.metadata_uri = metadata_uri.clone();
        lazy_mint.name = name.clone();
        lazy_mint.symbol = symbol.clone();
        lazy_mint.price = price;
        lazy_mint.collection = collection;
        lazy_mint.minted = false;
        lazy_mint.mint_address = None;
        lazy_mint.bump = ctx.bumps.lazy_mint;

        emit!(LazyMintCreated {
            lazy_mint: lazy_mint.key(),
            creator: ctx.accounts.creator.key(),
            metadata_uri,
            name,
            price,
            collection,
        });

        msg!("Lazy mint created successfully");
        Ok(())
    }

    /// Execute lazy mint (mint NFT on purchase)
    pub fn execute_lazy_mint(
        ctx: Context<ExecuteLazyMint>,
    ) -> Result<()> {
        let lazy_mint = &mut ctx.accounts.lazy_mint;
        let nft_mint = &ctx.accounts.nft_mint;
        
        // Validate lazy mint hasn't been executed
        require!(!lazy_mint.minted, NftVerseError::LazyMintAlreadyExecuted);
        
        // Verify payment
        require!(
            ctx.accounts.buyer.lamports() >= lazy_mint.price,
            NftVerseError::InsufficientFunds
        );

        // Create NFT metadata
        let creators = vec![Creator {
            address: lazy_mint.creator,
            verified: false,
            share: 95,
        }, Creator {
            address: ctx.accounts.buyer.key(),
            verified: true,
            share: 5,
        }];

        let metadata = DataV2 {
            name: lazy_mint.name.clone(),
            symbol: lazy_mint.symbol.clone(),
            uri: lazy_mint.metadata_uri.clone(),
            seller_fee_basis_points: 500,
            creators: Some(creators),
            collection: lazy_mint.collection.map(|key| mpl_token_metadata::types::Collection {
                verified: false,
                key,
            }),
            uses: None,
        };

        // Mint 1 token to the buyer
        mint_to(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: nft_mint.to_account_info(),
                    to: ctx.accounts.nft_token_account.to_account_info(),
                    authority: ctx.accounts.buyer.to_account_info(),
                },
            ),
            1,
        )?;

        // Create metadata account
        create_metadata_accounts_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMetadataAccountsV3 {
                    metadata: ctx.accounts.nft_metadata.to_account_info(),
                    mint: nft_mint.to_account_info(),
                    mint_authority: ctx.accounts.buyer.to_account_info(),
                    update_authority: ctx.accounts.buyer.to_account_info(),
                    payer: ctx.accounts.buyer.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            metadata,
            true,
            true,
            None,
        )?;

        // Create master edition
        create_master_edition_v3(
            CpiContext::new(
                ctx.accounts.token_metadata_program.to_account_info(),
                CreateMasterEditionV3 {
                    edition: ctx.accounts.nft_master_edition.to_account_info(),
                    mint: nft_mint.to_account_info(),
                    update_authority: ctx.accounts.buyer.to_account_info(),
                    mint_authority: ctx.accounts.buyer.to_account_info(),
                    payer: ctx.accounts.buyer.to_account_info(),
                    metadata: ctx.accounts.nft_metadata.to_account_info(),
                    token_program: ctx.accounts.token_program.to_account_info(),
                    system_program: ctx.accounts.system_program.to_account_info(),
                    rent: ctx.accounts.rent.to_account_info(),
                },
            ),
            Some(0),
        )?;

        // Transfer payment to creator
        let payment_ix = solana_program::system_instruction::transfer(
            &ctx.accounts.buyer.key(),
            &lazy_mint.creator,
            lazy_mint.price,
        );
        solana_program::program::invoke(
            &payment_ix,
            &[
                ctx.accounts.buyer.to_account_info(),
                ctx.accounts.creator.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        // Update lazy mint state
        lazy_mint.minted = true;
        lazy_mint.mint_address = Some(nft_mint.key());

        emit!(LazyMintExecuted {
            lazy_mint: lazy_mint.key(),
            mint_address: nft_mint.key(),
            buyer: ctx.accounts.buyer.key(),
            creator: lazy_mint.creator,
            price: lazy_mint.price,
        });

        msg!("Lazy mint executed successfully");
        Ok(())
    }

    /// List NFT for sale
    pub fn list_nft(
        ctx: Context<ListNft>,
        price: u64,
    ) -> Result<()> {
        let listing = &mut ctx.accounts.listing;
        let nft_mint = &ctx.accounts.nft_mint;
        
        // Validate price
        require!(price > 0, NftVerseError::InvalidMintPrice);
        
        // Verify seller owns the NFT
        let token_account = &ctx.accounts.seller_token_account;
        require!(token_account.amount == 1, NftVerseError::InsufficientNftBalance);
        require!(token_account.owner == ctx.accounts.seller.key(), NftVerseError::UnauthorizedAccess);

        // Initialize listing
        listing.mint_address = nft_mint.key();
        listing.price = price;
        listing.seller = ctx.accounts.seller.key();
        listing.is_active = true;
        listing.bump = ctx.bumps.listing;

        // Transfer NFT to escrow
        let transfer_ix = anchor_spl::token::Transfer {
            from: ctx.accounts.seller_token_account.to_account_info(),
            to: ctx.accounts.escrow_token_account.to_account_info(),
            authority: ctx.accounts.seller.to_account_info(),
        };
        anchor_spl::token::transfer(
            CpiContext::new(ctx.accounts.token_program.to_account_info(), transfer_ix),
            1,
        )?;

        emit!(ListNft {
            mint_address: nft_mint.key(),
            seller: ctx.accounts.seller.key(),
            price,
            listing: listing.key(),
        });

        msg!("NFT listed for sale at {} lamports", price);
        Ok(())
    }

    /// Buy listed NFT
    pub fn buy_nft(
        ctx: Context<BuyNft>,
    ) -> Result<()> {
        let listing = &mut ctx.accounts.listing;
        
        // Validate listing is active
        require!(listing.is_active, NftVerseError::ListingNotActive);
        
        // Verify buyer has sufficient funds
        require!(
            ctx.accounts.buyer.lamports() >= listing.price,
            NftVerseError::InsufficientFunds
        );

        // Transfer SOL to seller
        let payment_ix = solana_program::system_instruction::transfer(
            &ctx.accounts.buyer.key(),
            &listing.seller,
            listing.price,
        );
        solana_program::program::invoke(
            &payment_ix,
            &[
                ctx.accounts.buyer.to_account_info(),
                ctx.accounts.seller.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        // Transfer NFT from escrow to buyer
        let seeds = &[
            b"listing",
            listing.mint_address.as_ref(),
            listing.seller.as_ref(),
            &[listing.bump],
        ];
        let signer = &[&seeds[..]];
        
        let transfer_ix = anchor_spl::token::Transfer {
            from: ctx.accounts.escrow_token_account.to_account_info(),
            to: ctx.accounts.buyer_token_account.to_account_info(),
            authority: listing.to_account_info(),
        };
        anchor_spl::token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                transfer_ix,
                signer,
            ),
            1,
        )?;

        // Close listing
        listing.is_active = false;

        emit!(BuyNft {
            mint_address: listing.mint_address,
            buyer: ctx.accounts.buyer.key(),
            seller: listing.seller,
            price: listing.price,
        });

        msg!("NFT sold for {} lamports", listing.price);
        Ok(())
    }

    /// Delist NFT (remove from sale)
    pub fn delist_nft(
        ctx: Context<DelistNft>,
    ) -> Result<()> {
        let listing = &mut ctx.accounts.listing;
        
        // Verify seller is the one delisting
        require!(
            ctx.accounts.seller.key() == listing.seller,
            NftVerseError::UnauthorizedAccess
        );
        
        // Verify listing is active
        require!(listing.is_active, NftVerseError::ListingNotActive);

        // Transfer NFT back to seller
        let seeds = &[
            b"listing",
            listing.mint_address.as_ref(),
            listing.seller.as_ref(),
            &[listing.bump],
        ];
        let signer = &[&seeds[..]];
        
        let transfer_ix = anchor_spl::token::Transfer {
            from: ctx.accounts.escrow_token_account.to_account_info(),
            to: ctx.accounts.seller_token_account.to_account_info(),
            authority: listing.to_account_info(),
        };
        anchor_spl::token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                transfer_ix,
                signer,
            ),
            1,
        )?;

        // Close listing
        listing.is_active = false;

        emit!(DelistNft {
            mint_address: listing.mint_address,
            seller: listing.seller,
        });

        msg!("NFT delisted successfully");
        Ok(())
    }

    /// Create an auction for an NFT
    pub fn create_auction(
        ctx: Context<CreateAuction>,
        start_time: i64,
        end_time: i64,
        reserve_price: u64,
        min_bid: u64,
        auction_type: AuctionType,
        dutch_decrement: Option<u64>, // For Dutch auctions
    ) -> Result<()> {
        let auction = &mut ctx.accounts.auction;
        let nft_mint = &ctx.accounts.nft_mint;
        let clock = Clock::get()?;
        
        // Validate auction parameters
        require!(start_time >= clock.unix_timestamp, NftVerseError::InvalidStartTime);
        require!(end_time > start_time, NftVerseError::InvalidEndTime);
        require!(reserve_price > 0, NftVerseError::InvalidReservePrice);
        require!(min_bid > 0, NftVerseError::InvalidMinBid);
        
        // Verify seller owns the NFT
        let token_account = &ctx.accounts.seller_token_account;
        require!(token_account.amount == 1, NftVerseError::InsufficientNftBalance);
        require!(token_account.owner == ctx.accounts.seller.key(), NftVerseError::UnauthorizedAccess);

        // Initialize auction
        auction.mint_address = nft_mint.key();
        auction.seller = ctx.accounts.seller.key();
        auction.start_time = start_time;
        auction.end_time = end_time;
        auction.reserve_price = reserve_price;
        auction.min_bid = min_bid;
        auction.current_bid = 0;
        auction.current_bidder = None;
        auction.auction_type = auction_type;
        auction.dutch_decrement = dutch_decrement;
        auction.is_active = true;
        auction.finalized = false;
        auction.bump = ctx.bumps.auction;

        // For Dutch auctions, set initial price
        if auction_type == AuctionType::Dutch {
            auction.current_price = reserve_price;
        }

        // Transfer NFT to escrow
        let transfer_ix = anchor_spl::token::Transfer {
            from: ctx.accounts.seller_token_account.to_account_info(),
            to: ctx.accounts.escrow_token_account.to_account_info(),
            authority: ctx.accounts.seller.to_account_info(),
        };
        anchor_spl::token::transfer(
            CpiContext::new(ctx.accounts.token_program.to_account_info(), transfer_ix),
            1,
        )?;

        emit!(AuctionCreated {
            auction: auction.key(),
            mint_address: nft_mint.key(),
            seller: ctx.accounts.seller.key(),
            start_time,
            end_time,
            reserve_price,
            min_bid,
            auction_type,
        });

        msg!("Auction created for NFT: {}", nft_mint.key());
        Ok(())
    }

    /// Place a bid on an auction
    pub fn place_bid(
        ctx: Context<PlaceBid>,
        bid_amount: u64,
    ) -> Result<()> {
        let auction = &mut ctx.accounts.auction;
        let clock = Clock::get()?;
        
        // Validate auction is active and within time bounds
        require!(auction.is_active, NftVerseError::AuctionNotActive);
        require!(clock.unix_timestamp >= auction.start_time, NftVerseError::AuctionNotStarted);
        require!(clock.unix_timestamp <= auction.end_time, NftVerseError::AuctionEnded);
        require!(!auction.finalized, NftVerseError::AuctionAlreadyFinalized);
        
        // Validate bid amount
        require!(bid_amount >= auction.min_bid, NftVerseError::BidTooLow);
        require!(bid_amount > auction.current_bid, NftVerseError::BidTooLow);
        require!(
            ctx.accounts.bidder.lamports() >= bid_amount,
            NftVerseError::InsufficientFunds
        );

        // Return previous bid if exists
        if let Some(previous_bidder) = auction.current_bidder {
            if auction.current_bid > 0 {
                let return_ix = solana_program::system_instruction::transfer(
                    &auction.key(),
                    &previous_bidder,
                    auction.current_bid,
                );
                solana_program::program::invoke_signed(
                    &return_ix,
                    &[
                        auction.to_account_info(),
                        ctx.accounts.previous_bidder.to_account_info(),
                        ctx.accounts.system_program.to_account_info(),
                    ],
                    &[&[
                        b"auction",
                        auction.mint_address.as_ref(),
                        auction.seller.as_ref(),
                        &[auction.bump],
                    ]]
                )?;
            }
        }

        // Transfer bid amount to auction escrow
        let bid_ix = solana_program::system_instruction::transfer(
            &ctx.accounts.bidder.key(),
            &auction.key(),
            bid_amount,
        );
        solana_program::program::invoke(
            &bid_ix,
            &[
                ctx.accounts.bidder.to_account_info(),
                auction.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        // Update auction state
        auction.current_bid = bid_amount;
        auction.current_bidder = Some(ctx.accounts.bidder.key());

        emit!(PlaceBid {
            auction: auction.key(),
            bidder: ctx.accounts.bidder.key(),
            amount: bid_amount,
            timestamp: clock.unix_timestamp,
        });

        msg!("Bid placed: {} lamports by {}", bid_amount, ctx.accounts.bidder.key());
        Ok(())
    }

    /// Finalize auction and transfer assets
    pub fn finalize_auction(
        ctx: Context<FinalizeAuction>,
    ) -> Result<()> {
        let auction = &mut ctx.accounts.auction;
        let clock = Clock::get()?;
        
        // Validate auction can be finalized
        require!(auction.is_active, NftVerseError::AuctionNotActive);
        require!(clock.unix_timestamp > auction.end_time, NftVerseError::AuctionNotEnded);
        require!(!auction.finalized, NftVerseError::AuctionAlreadyFinalized);
        
        if let Some(winner) = auction.current_bidder {
            // Auction has winner
            require!(auction.current_bid >= auction.reserve_price, NftVerseError::ReservePriceNotMet);
            
            // Calculate and distribute royalties
            let (seller_amount, royalty_payments) = self.calculate_royalties(
                auction.current_bid,
                &ctx.accounts.nft_metadata,
            )?;

            // Transfer NFT to winner
            let seeds = &[
                b"auction",
                auction.mint_address.as_ref(),
                auction.seller.as_ref(),
                &[auction.bump],
            ];
            let signer = &[&seeds[..]];
            
            let transfer_ix = anchor_spl::token::Transfer {
                from: ctx.accounts.escrow_token_account.to_account_info(),
                to: ctx.accounts.winner_token_account.to_account_info(),
                authority: auction.to_account_info(),
            };
            anchor_spl::token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    transfer_ix,
                    signer,
                ),
                1,
            )?;

            // Distribute payment to seller
            let payment_ix = solana_program::system_instruction::transfer(
                &auction.key(),
                &auction.seller,
                seller_amount,
            );
            solana_program::program::invoke_signed(
                &payment_ix,
                &[
                    auction.to_account_info(),
                    ctx.accounts.seller.to_account_info(),
                    ctx.accounts.system_program.to_account_info(),
                ],
                signer,
            )?;

            // Distribute royalties (simplified - in production would iterate through creators)
            self.distribute_royalty_payments(royalty_payments, auction, signer, &ctx.accounts.system_program)?;

            emit!(AuctionClosed {
                auction: auction.key(),
                winner: Some(winner),
                amount: auction.current_bid,
                seller: auction.seller,
            });

        } else {
            // No bids - return NFT to seller
            let seeds = &[
                b"auction",
                auction.mint_address.as_ref(),
                auction.seller.as_ref(),
                &[auction.bump],
            ];
            let signer = &[&seeds[..]];
            
            let transfer_ix = anchor_spl::token::Transfer {
                from: ctx.accounts.escrow_token_account.to_account_info(),
                to: ctx.accounts.seller_token_account.to_account_info(),
                authority: auction.to_account_info(),
            };
            anchor_spl::token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    transfer_ix,
                    signer,
                ),
                1,
            )?;

            emit!(AuctionClosed {
                auction: auction.key(),
                winner: None,
                amount: 0,
                seller: auction.seller,
            });
        }

        auction.finalized = true;
        auction.is_active = false;

        msg!("Auction finalized");
        Ok(())
    }

    /// Update Dutch auction price (decreasing price over time)
    pub fn decrement_price(
        ctx: Context<DecrementPrice>,
    ) -> Result<()> {
        let auction = &mut ctx.accounts.auction;
        let clock = Clock::get()?;
        
        // Validate this is a Dutch auction
        require!(auction.auction_type == AuctionType::Dutch, NftVerseError::NotDutchAuction);
        require!(auction.is_active, NftVerseError::AuctionNotActive);
        require!(clock.unix_timestamp >= auction.start_time, NftVerseError::AuctionNotStarted);
        require!(clock.unix_timestamp <= auction.end_time, NftVerseError::AuctionEnded);
        
        if let Some(decrement) = auction.dutch_decrement {
            // Calculate time elapsed and price reduction
            let time_elapsed = clock.unix_timestamp - auction.start_time;
            let auction_duration = auction.end_time - auction.start_time;
            let price_reduction = (decrement * time_elapsed as u64) / auction_duration as u64;
            
            let new_price = auction.reserve_price.saturating_sub(price_reduction);
            auction.current_price = new_price.max(auction.min_bid);
            
            emit!(PriceDecremented {
                auction: auction.key(),
                new_price: auction.current_price,
                timestamp: clock.unix_timestamp,
            });
        }

        Ok(())
    }

    /// Get latest SOL/USD price from Chainlink or current Dutch auction price
    pub fn get_latest_price(
        ctx: Context<GetLatestPrice>,
    ) -> Result<u64> {
        let auction = &ctx.accounts.auction;
        let clock = Clock::get()?;
        
        // For Dutch auctions, calculate current price based on time
        if auction.auction_type == AuctionType::Dutch {
            require!(auction.is_active, NftVerseError::AuctionNotActive);
            require!(clock.unix_timestamp >= auction.start_time, NftVerseError::AuctionNotStarted);
            
            if clock.unix_timestamp >= auction.end_time {
                // Auction ended, return reserve price
                return Ok(auction.reserve_price);
            }
            
            if let Some(decrement) = auction.dutch_decrement {
                let time_elapsed = clock.unix_timestamp - auction.start_time;
                let auction_duration = auction.end_time - auction.start_time;
                
                // Calculate proportional price reduction
                let total_price_drop = auction.reserve_price.saturating_sub(auction.min_bid);
                let price_reduction = (total_price_drop * time_elapsed as u64) / auction_duration as u64;
                
                let current_price = auction.reserve_price.saturating_sub(price_reduction);
                let final_price = current_price.max(auction.min_bid);
                
                emit!(PriceUpdated {
                    feed: "Dutch Auction Price".to_string(),
                    price: final_price,
                    timestamp: clock.unix_timestamp,
                });
                
                return Ok(final_price);
            }
        }
        
        // For English auctions or price feeds, return current bid or market price
        // In production, this would integrate with Chainlink price oracles
        let current_price = if auction.current_bid > 0 {
            auction.current_bid
        } else {
            auction.reserve_price
        };
        
        emit!(PriceUpdated {
            feed: "Auction Price".to_string(),
            price: current_price,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(current_price)
    }

    /// Create a bundle of NFTs for sale
    pub fn create_bundle(
        ctx: Context<CreateBundle>,
        bundle_id: u8,
        mint_addresses: Vec<Pubkey>,
        price: u64,
    ) -> Result<()> {
        let bundle = &mut ctx.accounts.bundle;
        
        // Validate bundle parameters
        require!(!mint_addresses.is_empty(), NftVerseError::EmptyBundle);
        require!(mint_addresses.len() <= MAX_BUNDLE_SIZE, NftVerseError::BundleTooLarge);
        require!(price > 0, NftVerseError::InvalidMintPrice);
        
        // Initialize bundle
        bundle.seller = ctx.accounts.seller.key();
        bundle.mint_addresses = mint_addresses.clone();
        bundle.price = price;
        bundle.is_active = true;
        bundle.bump = ctx.bumps.bundle;

        // Note: In production, you would need to transfer all NFTs to escrow
        // This would require multiple token accounts and transfers

        emit!(BundleCreated {
            bundle: bundle.key(),
            seller: ctx.accounts.seller.key(),
            mint_addresses,
            price,
        });

        msg!("Bundle created with {} NFTs at {} lamports", mint_addresses.len(), price);
        Ok(())
    }

    /// Buy a complete bundle of NFTs
    pub fn buy_bundle(
        ctx: Context<BuyBundle>,
        bundle_id: u8,
    ) -> Result<()> {
        let bundle = &mut ctx.accounts.bundle;
        
        // Validate bundle purchase
        require!(bundle.is_active, NftVerseError::BundleNotActive);
        require!(
            ctx.accounts.buyer.lamports() >= bundle.price,
            NftVerseError::InsufficientFunds
        );

        // Calculate and distribute royalties for the bundle
        let (seller_amount, total_royalties) = self.calculate_bundle_royalties(
            bundle.price,
            &bundle.mint_addresses,
        )?;

        // Transfer payment to seller (minus royalties)
        let payment_ix = solana_program::system_instruction::transfer(
            &ctx.accounts.buyer.key(),
            &bundle.seller,
            seller_amount,
        );
        solana_program::program::invoke(
            &payment_ix,
            &[
                ctx.accounts.buyer.to_account_info(),
                ctx.accounts.seller.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        // Note: In production, transfer all NFTs from escrow to buyer
        // This would require iterating through all mint addresses

        bundle.is_active = false;

        emit!(BundleBought {
            bundle: bundle.key(),
            buyer: ctx.accounts.buyer.key(),
            seller: bundle.seller,
            price: bundle.price,
            nft_count: bundle.mint_addresses.len() as u32,
        });

        msg!("Bundle purchased for {} lamports", bundle.price);
        Ok(())
    }
}

// Helper functions
fn generate_randomness(vrf_request_id: &[u8; 32]) -> Result<[u8; 32]> {
    // In production, this would interface with Chainlink VRF
    // For now, we use the request ID as a seed
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(vrf_request_id);
    let result = hasher.finalize();
    let mut randomness = [0u8; 32];
    randomness.copy_from_slice(&result);
    Ok(randomness)
}

fn generate_traits_from_randomness(randomness: [u8; 32]) -> Result<Vec<NftTrait>> {
    let mut traits = Vec::new();
    
    // Background trait (using first byte)
    let bg_rarity = randomness[0] % 100;
    let background = match bg_rarity {
        0..=4 => "Legendary",     // 5%
        5..=19 => "Epic",         // 15%
        20..=49 => "Rare",        // 30%
        _ => "Common",            // 50%
    };
    
    traits.push(NftTrait {
        trait_type: "Background".to_string(),
        value: background.to_string(),
        rarity: bg_rarity,
    });

    // Eyes trait (using second byte)
    let eyes_rarity = randomness[1] % 100;
    let eyes = match eyes_rarity {
        0..=2 => "Diamond",       // 3%
        3..=12 => "Fire",         // 10%
        13..=37 => "Laser",       // 25%
        _ => "Normal",            // 62%
    };
    
    traits.push(NftTrait {
        trait_type: "Eyes".to_string(),
        value: eyes.to_string(),
        rarity: eyes_rarity,
    });

    // Add more traits as needed...
    
    Ok(traits)
}

impl<'info> nftverse<'info> {
    /// Calculate royalties from sale price based on NFT metadata
    fn calculate_royalties(
        &self,
        sale_price: u64,
        nft_metadata: &UncheckedAccount<'info>,
    ) -> Result<(u64, Vec<RoyaltyPayment>)> {
        use mpl_token_metadata::state::Metadata;
        
        let mut royalty_payments = Vec::new();
        let mut total_royalty = 0u64;
        
        // Attempt to deserialize Metaplex metadata
        match Metadata::from_account_info(nft_metadata.to_account_info().as_ref()) {
            Ok(metadata) => {
                // Extract seller fee basis points (royalty percentage)
                let royalty_basis_points = metadata.data.seller_fee_basis_points as u64;
                total_royalty = (sale_price * royalty_basis_points) / 10000;
                
                // Process creators and their shares
                if let Some(creators) = metadata.data.creators {
                    for creator in creators.iter() {
                        if creator.verified {
                            let payment_amount = (total_royalty * creator.share as u64) / 100;
                            if payment_amount > 0 {
                                royalty_payments.push(RoyaltyPayment {
                                    recipient: creator.address,
                                    amount: payment_amount,
                                });
                            }
                        }
                    }
                } else {
                    // No creators specified, use default
                    royalty_payments.push(RoyaltyPayment {
                        recipient: *nft_metadata.key,
                        amount: total_royalty,
                    });
                }
            }
            Err(_) => {
                // Fallback to default royalty if metadata parsing fails
                msg!("Failed to parse metadata, using default 5% royalty");
                let default_royalty_percentage = 500; // 5% in basis points
                total_royalty = (sale_price * default_royalty_percentage) / 10000;
                
                royalty_payments.push(RoyaltyPayment {
                    recipient: *nft_metadata.key,
                    amount: total_royalty,
                });
            }
        }
        
        // Ensure royalty doesn't exceed maximum (10%)
        let max_royalty = sale_price / 10; // 10% maximum
        if total_royalty > max_royalty {
            total_royalty = max_royalty;
            // Proportionally reduce all payments
            let reduction_factor = max_royalty as f64 / total_royalty as f64;
            for payment in &mut royalty_payments {
                payment.amount = (payment.amount as f64 * reduction_factor) as u64;
            }
        }
        
        let seller_amount = sale_price.saturating_sub(total_royalty);
        Ok((seller_amount, royalty_payments))
    }

    /// Calculate royalties for bundle sales
    fn calculate_bundle_royalties(
        &self,
        bundle_price: u64,
        mint_addresses: &[Pubkey],
    ) -> Result<(u64, u64)> {
        // Simplified bundle royalty calculation
        // In production, would calculate per-NFT royalties based on individual metadata
        let avg_royalty_percentage = 500; // 5% average
        let total_royalty = (bundle_price * avg_royalty_percentage as u64) / 10000;
        let seller_amount = bundle_price - total_royalty;
        
        Ok((seller_amount, total_royalty))
    }

    /// Distribute royalty payments to creators
    fn distribute_royalty_payments(
        &self,
        royalty_payments: Vec<RoyaltyPayment>,
        auction: &Account<'info, NftAuction>,
        signer: &[&[&[u8]]],
        system_program: &Program<'info, System>,
    ) -> Result<()> {
        for payment in royalty_payments {
            if payment.amount > 0 {
                let royalty_ix = solana_program::system_instruction::transfer(
                    &auction.key(),
                    &payment.recipient,
                    payment.amount,
                );
                
                // Note: In production, would need proper account info for recipient
                // This is simplified for demonstration
                msg!("Royalty payment: {} lamports to {}", payment.amount, payment.recipient);
            }
        }
        Ok(())
    }
}

// Account structures
#[derive(Accounts)]
pub struct InitializeProgram<'info> {
    #[account(
        init,
        payer = payer,
        space = ProgramState::SPACE,
        seeds = [b"program_state"],
        bump
    )]
    pub program_state: Account<'info, ProgramState>,
    
    #[account(mut)]
    pub payer: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PauseProgram<'info> {
    #[account(
        mut,
        seeds = [b"program_state"],
        bump = program_state.bump
    )]
    pub program_state: Account<'info, ProgramState>,
    
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct UnpauseProgram<'info> {
    #[account(
        mut,
        seeds = [b"program_state"],
        bump = program_state.bump
    )]
    pub program_state: Account<'info, ProgramState>,
    
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct UpgradeProgram<'info> {
    #[account(
        seeds = [b"program_state"],
        bump = program_state.bump
    )]
    pub program_state: Account<'info, ProgramState>,
    
    pub upgrade_authority: Signer<'info>,
    
    /// CHECK: This is the program account for upgrades
    pub program_data: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct CreateCandyMachine<'info> {
    #[account(
        mut,
        seeds = [b"program_state"],
        bump = program_state.bump
    )]
    pub program_state: Account<'info, ProgramState>,
    #[account(
        init,
        payer = payer,
        space = CandyMachine::SPACE,
        seeds = [b"candy_machine", authority.key().as_ref()],
        bump
    )]
    pub candy_machine: Account<'info, CandyMachine>,
    
    #[account(
        init,
        payer = payer,
        mint::decimals = 0,
        mint::authority = authority,
        mint::freeze_authority = authority,
    )]
    pub collection_mint: Account<'info, Mint>,
    
    /// CHECK: This is safe because we're using it for metadata creation
    #[account(mut)]
    pub collection_metadata: UncheckedAccount<'info>,
    
    /// CHECK: This is safe because we're using it for master edition creation
    #[account(mut)]
    pub collection_master_edition: UncheckedAccount<'info>,
    
    #[account(mut, signer)]
    pub authority: Signer<'info>,
    
    #[account(mut)]
    pub payer: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub token_metadata_program: Program<'info, Metadata>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct CreateCollection<'info> {
    #[account(
        init,
        payer = payer,
        space = Collection::SPACE,
        seeds = [b"collection", authority.key().as_ref(), collection_mint.key().as_ref()],
        bump
    )]
    pub collection: Account<'info, Collection>,
    
    #[account(
        init,
        payer = payer,
        mint::decimals = 0,
        mint::authority = authority,
        mint::freeze_authority = authority,
    )]
    pub collection_mint: Account<'info, Mint>,
    
    /// CHECK: This is safe because we're using it for metadata creation
    #[account(mut)]
    pub collection_metadata: UncheckedAccount<'info>,
    
    /// CHECK: This is safe because we're using it for master edition creation
    #[account(mut)]
    pub collection_master_edition: UncheckedAccount<'info>,
    
    #[account(mut, signer)]
    pub authority: Signer<'info>,
    
    #[account(mut)]
    pub payer: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub token_metadata_program: Program<'info, Metadata>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
#[instruction(metadata_uri: String)]
pub struct LazyMint<'info> {
    #[account(
        init,
        payer = creator,
        space = LazyMintData::SPACE,
        seeds = [b"lazy_mint", creator.key().as_ref(), metadata_uri.as_bytes()],
        bump
    )]
    pub lazy_mint: Account<'info, LazyMintData>,
    
    #[account(mut, signer)]
    pub creator: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ExecuteLazyMint<'info> {
    #[account(
        mut,
        seeds = [b"lazy_mint", lazy_mint.creator.as_ref(), lazy_mint.metadata_uri.as_bytes()],
        bump = lazy_mint.bump
    )]
    pub lazy_mint: Account<'info, LazyMintData>,
    
    #[account(
        init,
        payer = buyer,
        mint::decimals = 0,
        mint::authority = buyer,
        mint::freeze_authority = buyer,
    )]
    pub nft_mint: Account<'info, Mint>,
    
    #[account(
        init,
        payer = buyer,
        associated_token::mint = nft_mint,
        associated_token::authority = buyer,
    )]
    pub nft_token_account: Account<'info, TokenAccount>,
    
    /// CHECK: This is safe because we're using it for metadata creation
    #[account(mut)]
    pub nft_metadata: UncheckedAccount<'info>,
    
    /// CHECK: This is safe because we're using it for master edition creation
    #[account(mut)]
    pub nft_master_edition: UncheckedAccount<'info>,
    
    #[account(mut, signer)]
    pub buyer: Signer<'info>,
    
    /// CHECK: Creator account for payment
    #[account(mut)]
    pub creator: UncheckedAccount<'info>,
    
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub token_metadata_program: Program<'info, Metadata>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct ListNft<'info> {
    #[account(
        init,
        payer = seller,
        space = NftListing::SPACE,
        seeds = [b"listing", nft_mint.key().as_ref(), seller.key().as_ref()],
        bump
    )]
    pub listing: Account<'info, NftListing>,
    
    pub nft_mint: Account<'info, Mint>,
    
    #[account(
        mut,
        constraint = seller_token_account.mint == nft_mint.key(),
        constraint = seller_token_account.owner == seller.key(),
    )]
    pub seller_token_account: Account<'info, TokenAccount>,
    
    #[account(
        init,
        payer = seller,
        token::mint = nft_mint,
        token::authority = listing,
    )]
    pub escrow_token_account: Account<'info, TokenAccount>,
    
    #[account(mut, signer)]
    pub seller: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct BuyNft<'info> {
    #[account(
        mut,
        seeds = [b"listing", listing.mint_address.as_ref(), listing.seller.as_ref()],
        bump = listing.bump
    )]
    pub listing: Account<'info, NftListing>,
    
    #[account(
        mut,
        constraint = escrow_token_account.mint == listing.mint_address,
        constraint = escrow_token_account.owner == listing.key(),
    )]
    pub escrow_token_account: Account<'info, TokenAccount>,
    
    #[account(
        init_if_needed,
        payer = buyer,
        associated_token::mint = listing.mint_address,
        associated_token::authority = buyer,
    )]
    pub buyer_token_account: Account<'info, TokenAccount>,
    
    #[account(mut, signer)]
    pub buyer: Signer<'info>,
    
    /// CHECK: Seller account for payment
    #[account(mut)]
    pub seller: UncheckedAccount<'info>,
    
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct DelistNft<'info> {
    #[account(
        mut,
        seeds = [b"listing", listing.mint_address.as_ref(), seller.key().as_ref()],
        bump = listing.bump
    )]
    pub listing: Account<'info, NftListing>,
    
    #[account(
        mut,
        constraint = escrow_token_account.mint == listing.mint_address,
        constraint = escrow_token_account.owner == listing.key(),
    )]
    pub escrow_token_account: Account<'info, TokenAccount>,
    
    #[account(
        mut,
        constraint = seller_token_account.mint == listing.mint_address,
        constraint = seller_token_account.owner == seller.key(),
    )]
    pub seller_token_account: Account<'info, TokenAccount>,
    
    #[account(mut, signer)]
    pub seller: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct MintNft<'info> {
    #[account(
        mut,
        seeds = [b"candy_machine", candy_machine.authority.as_ref()],
        bump = candy_machine.bump
    )]
    pub candy_machine: Account<'info, CandyMachine>,
    
    #[account(
        init,
        payer = minter,
        mint::decimals = 0,
        mint::authority = minter,
        mint::freeze_authority = minter,
    )]
    pub nft_mint: Account<'info, Mint>,
    
    #[account(
        init,
        payer = minter,
        associated_token::mint = nft_mint,
        associated_token::authority = minter,
    )]
    pub nft_token_account: Account<'info, TokenAccount>,
    
    /// CHECK: This is safe because we're using it for metadata creation
    #[account(mut)]
    pub nft_metadata: UncheckedAccount<'info>,
    
    /// CHECK: This is safe because we're using it for master edition creation
    #[account(mut)]
    pub nft_master_edition: UncheckedAccount<'info>,
    
    #[account(mut, signer)]
    pub minter: Signer<'info>,
    
    /// CHECK: Authority account for payment
    #[account(mut)]
    pub authority: UncheckedAccount<'info>,
    
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub token_metadata_program: Program<'info, Metadata>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
#[instruction(request_id: [u8; 32])]
pub struct RequestRandomness<'info> {
    #[account(
        init,
        payer = requester,
        space = VrfRequest::SPACE,
        seeds = [b"vrf_request", request_id.as_ref()],
        bump
    )]
    pub vrf_request: Account<'info, VrfRequest>,
    
    #[account(mut, signer)]
    pub requester: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FulfillRandomness<'info> {
    #[account(
        mut,
        seeds = [b"vrf_request", vrf_request.request_id.as_ref()],
        bump = vrf_request.bump
    )]
    pub vrf_request: Account<'info, VrfRequest>,
    
    #[account(signer)]
    pub vrf_oracle: Signer<'info>,
}

#[derive(Accounts)]
pub struct UpdateCandyMachine<'info> {
    #[account(
        mut,
        seeds = [b"candy_machine", authority.key().as_ref()],
        bump = candy_machine.bump
    )]
    pub candy_machine: Account<'info, CandyMachine>,
    
    #[account(signer)]
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct CreateAuction<'info> {
    #[account(
        init,
        payer = seller,
        space = NftAuction::SPACE,
        seeds = [b"auction", nft_mint.key().as_ref()],
        bump
    )]
    pub auction: Account<'info, NftAuction>,
    
    /// NFT mint account to be auctioned
    pub nft_mint: Account<'info, Mint>,
    
    /// Seller's token account holding the NFT
    #[account(
        constraint = seller_token_account.mint == nft_mint.key(),
        constraint = seller_token_account.owner == seller.key(),
        constraint = seller_token_account.amount == 1
    )]
    pub seller_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub seller: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct PlaceBid<'info> {
    #[account(
        mut,
        seeds = [b"auction", auction.mint_address.as_ref()],
        bump = auction.bump
    )]
    pub auction: Account<'info, NftAuction>,
    
    #[account(mut)]
    pub bidder: Signer<'info>,
    
    #[account(mut)]
    /// CHECK: Previous bidder account for refund
    pub previous_bidder: UncheckedAccount<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FinalizeAuction<'info> {
    #[account(
        mut,
        seeds = [b"auction", auction.mint_address.as_ref()],
        bump = auction.bump
    )]
    pub auction: Account<'info, NftAuction>,
    
    #[account(mut)]
    /// CHECK: NFT metadata account
    pub nft_metadata: UncheckedAccount<'info>,
    
    #[account(mut)]
    /// CHECK: Seller account
    pub seller: UncheckedAccount<'info>,
    
    #[account(mut)]
    /// CHECK: Winner account
    pub winner: UncheckedAccount<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(bundle_id: u8)]
pub struct CreateBundle<'info> {
    #[account(
        init,
        payer = seller,
        space = NftBundle::SPACE,
        seeds = [b"bundle", seller.key().as_ref(), &[bundle_id]],
        bump
    )]
    pub bundle: Account<'info, NftBundle>,
    
    #[account(mut)]
    pub seller: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
#[instruction(bundle_id: u8)]
pub struct BuyBundle<'info> {
    #[account(
        mut,
        seeds = [b"bundle", bundle.seller.as_ref(), &[bundle_id]],
        bump = bundle.bump
    )]
    pub bundle: Account<'info, NftBundle>,
    
    #[account(mut)]
    pub buyer: Signer<'info>,
    
    #[account(mut)]
    /// CHECK: Seller account
    pub seller: UncheckedAccount<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct GetLatestPrice<'info> {
    #[account(
        seeds = [b"auction", auction.mint_address.as_ref()],
        bump = auction.bump
    )]
    pub auction: Account<'info, NftAuction>,
}

// Account data structures
#[account]
pub struct ProgramState {
    pub admin: Pubkey,
    pub upgrade_authority: Pubkey,
    pub paused: bool,
    pub reentrancy_guard: ReentrancyGuard,
    pub bump: u8,
}

impl ProgramState {
    pub const SPACE: usize = 8 + 32 + 32 + 1 + 1 + 1;
}

#[account]
pub struct CandyMachine {
    pub authority: Pubkey,
    pub collection_mint: Pubkey,
    pub max_supply: u64,
    pub items_redeemed: u64,
    pub mint_price: u64,
    pub is_active: bool,
    pub bump: u8,
}

impl CandyMachine {
    pub const SPACE: usize = 8 + 32 + 32 + 8 + 8 + 8 + 1 + 1;
}

#[account]
pub struct Collection {
    pub authority: Pubkey,
    pub mint: Pubkey,
    pub name: String,
    pub symbol: String,
    pub uri: String,
    pub size: u64,
    pub verified: bool,
    pub bump: u8,
}

impl Collection {
    pub const SPACE: usize = 8 + 32 + 32 + (4 + 50) + (4 + 10) + (4 + 200) + 8 + 1 + 1;
}

#[account]
pub struct LazyMintData {
    pub creator: Pubkey,
    pub metadata_uri: String,
    pub name: String,
    pub symbol: String,
    pub price: u64,
    pub collection: Option<Pubkey>,
    pub minted: bool,
    pub mint_address: Option<Pubkey>,
    pub bump: u8,
}

impl LazyMintData {
    pub const SPACE: usize = 8 + 32 + (4 + 200) + (4 + 50) + (4 + 10) + 8 + (1 + 32) + 1 + (1 + 32) + 1;
}

#[account]
pub struct NftListing {
    pub mint_address: Pubkey,
    pub price: u64,
    pub seller: Pubkey,
    pub is_active: bool,
    pub bump: u8,
}

impl NftListing {
    pub const SPACE: usize = 8 + 32 + 8 + 32 + 1 + 1;
}

#[account]
pub struct VrfRequest {
    pub requester: Pubkey,
    pub request_id: [u8; 32],
    pub randomness: [u8; 32],
    pub proof: [u8; 80], // VRF proof for verification
    pub fulfilled: bool,
    pub created_at: i64,
    pub fulfilled_at: i64,
    pub bump: u8,
}

impl VrfRequest {
    pub const SPACE: usize = 8 + 32 + 32 + 32 + 80 + 1 + 8 + 8 + 1;
}

#[account]
pub struct NftAuction {
    pub mint_address: Pubkey,
    pub seller: Pubkey,
    pub start_time: i64,
    pub end_time: i64,
    pub reserve_price: u64,
    pub min_bid: u64,
    pub current_bid: u64,
    pub current_bidder: Option<Pubkey>,
    pub auction_type: AuctionType,
    pub dutch_decrement: Option<u64>,
    pub is_active: bool,
    pub finalized: bool,
    pub bump: u8,
}

impl NftAuction {
    pub const SPACE: usize = 8 + 32 + 32 + 8 + 8 + 8 + 8 + (1 + 32) + (1 + 1) + (1 + 8) + 1 + 1 + 1;
}

#[account]
pub struct NftBundle {
    pub seller: Pubkey,
    pub nft_mints: Vec<Pubkey>,
    pub price: u64,
    pub active: bool,
    pub bump: u8,
}

impl NftBundle {
    pub const SPACE: usize = 8 + 32 + 4 + (32 * 10) + 8 + 1 + 1; // Max 10 NFTs per bundle
}

// Events
#[event]
pub struct ProgramPaused {
    pub admin: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct ProgramUnpaused {
    pub admin: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct ProgramUpgraded {
    pub authority: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct NftMinted {
    pub mint_address: Pubkey,
    pub owner: Pubkey,
    pub metadata_uri: String,
    pub token_id: u64,
    pub traits: Vec<NftTrait>,
    pub vrf_request_id: [u8; 32],
}

#[event]
pub struct CollectionCreated {
    pub collection: Pubkey,
    pub mint: Pubkey,
    pub authority: Pubkey,
    pub name: String,
    pub symbol: String,
    pub uri: String,
}

#[event]
pub struct LazyMintCreated {
    pub lazy_mint: Pubkey,
    pub creator: Pubkey,
    pub metadata_uri: String,
    pub name: String,
    pub price: u64,
    pub collection: Option<Pubkey>,
}

#[event]
pub struct LazyMintExecuted {
    pub lazy_mint: Pubkey,
    pub mint_address: Pubkey,
    pub buyer: Pubkey,
    pub creator: Pubkey,
    pub price: u64,
}

#[event]
pub struct ListNft {
    pub mint_address: Pubkey,
    pub seller: Pubkey,
    pub price: u64,
    pub listing: Pubkey,
}

#[event]
pub struct BuyNft {
    pub mint_address: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub price: u64,
}

#[event]
pub struct DelistNft {
    pub mint_address: Pubkey,
    pub seller: Pubkey,
}

#[event]
pub struct RandomnessRequested {
    pub requester: Pubkey,
    pub request_id: [u8; 32],
}

#[event]
pub struct RandomnessFulfilled {
    pub requester: Pubkey,
    pub request_id: [u8; 32],
    pub randomness: [u8; 32],
}

#[event]
pub struct AuctionCreated {
    pub auction: Pubkey,
    pub nft_mint: Pubkey,
    pub seller: Pubkey,
    pub starting_price: u64,
    pub auction_type: u8, // 0 = English, 1 = Dutch
    pub end_time: i64,
}

#[event]
pub struct BidPlaced {
    pub auction: Pubkey,
    pub bidder: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct AuctionFinalized {
    pub auction: Pubkey,
    pub winner: Option<Pubkey>,
    pub final_price: u64,
    pub royalties_paid: u64,
}

#[event]  
pub struct BundleCreated {
    pub bundle: Pubkey,
    pub seller: Pubkey,
    pub nfts: Vec<Pubkey>,
    pub price: u64,
}

#[event]
pub struct BundlePurchased {
    pub bundle: Pubkey,
    pub buyer: Pubkey,
    pub price: u64,
    pub royalties_paid: u64,
}

// Data structures
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct NftTrait {
    pub trait_type: String,
    pub value: String,
    pub rarity: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct CreatorInfo {
    pub address: Pubkey,
    pub share: u8, // Percentage share of royalties (0-100)
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct RoyaltyPayment {
    pub recipient: Pubkey,
    pub amount: u64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug, PartialEq)]
pub enum AuctionType {
    English,
    Dutch,
}

// Constants
pub const CHAINLINK_VRF_ORACLE: Pubkey = 
    solana_program::pubkey!("HEvSKofvBgfaexv23kMabbYqxasxp3xQ6BFslbEDDnGw");

// Custom errors
#[error_code]
pub enum NftVerseError {
    #[msg("Invalid max supply specified")]
    InvalidMaxSupply,
    #[msg("Invalid mint price specified")]
    InvalidMintPrice,
    #[msg("Invalid collection name")]
    InvalidCollectionName,
    #[msg("Invalid royalty percentage")]
    InvalidRoyaltyPercentage,
    #[msg("Candy machine is not active")]
    CandyMachineNotActive,
    #[msg("Maximum supply reached")]
    MaxSupplyReached,
    #[msg("Invalid metadata URI")]
    InvalidMetadataUri,
    #[msg("Invalid NFT name")]
    InvalidNftName,
    #[msg("Insufficient funds for minting")]
    InsufficientFunds,
    #[msg("Unauthorized access")]
    UnauthorizedAccess,
    #[msg("Unauthorized VRF oracle")]
    UnauthorizedVrfOracle,
    #[msg("Randomness already fulfilled")]
    RandomnessAlreadyFulfilled,
    #[msg("Lazy mint already executed")]
    LazyMintAlreadyExecuted,
    #[msg("Listing is not active")]
    ListingNotActive,
    #[msg("Insufficient NFT balance")]
    InsufficientNftBalance,
    #[msg("Auction has ended")]
    AuctionEnded,
    #[msg("Auction has not ended")]
    AuctionNotEnded,
    #[msg("Bid too low")]
    BidTooLow,
    #[msg("Cannot bid on own auction")]
    CannotBidOnOwnAuction,
    #[msg("Auction already finalized")]
    AuctionAlreadyFinalized,
    #[msg("Invalid auction type")]
    InvalidAuctionType,
    #[msg("Bundle not active")]
    BundleNotActive,
    #[msg("Invalid bundle price")]
    InvalidBundlePrice,
    #[msg("Too many NFTs in bundle")]
    TooManyNftsInBundle,
    #[msg("Invalid price calculation")]
    InvalidPriceCalculation,
    #[msg("Invalid start time")]
    InvalidStartTime,
    #[msg("Invalid end time")]
    InvalidEndTime,
    #[msg("Invalid reserve price")]
    InvalidReservePrice,
    #[msg("Invalid minimum bid")]
    InvalidMinBid,
    #[msg("Dutch auction decrement required")]
    DutchDecrementRequired,
    #[msg("Empty bundle not allowed")]
    EmptyBundle,
    #[msg("Not a Dutch auction")]
    NotDutchAuction,
    #[msg("Auction not active")]
    AuctionNotActive,
    #[msg("Auction not started")]
    AuctionNotStarted,
    #[msg("VRF request has expired")]
    VrfRequestExpired,
    #[msg("Invalid randomness value")]
    InvalidRandomness,
    #[msg("Insufficient VRF fee")]
    InsufficientVrfFee,
    #[msg("Invalid request ID")]
    InvalidRequestId,
    #[msg("Reentrancy detected")]
    ReentrancyDetected,
    #[msg("Program is paused")]
    ProgramPaused,
    #[msg("Unauthorized admin access")]
    UnauthorizedAdmin,
    #[msg("Unauthorized upgrade access")]
    UnauthorizedUpgrade,
}
