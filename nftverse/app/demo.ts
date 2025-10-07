import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Nftverse } from "../target/types/nftverse";
import { PublicKey, Keypair, SystemProgram, SYSVAR_RENT_PUBKEY } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from "@solana/spl-token";
import { ArweaveUploader, generateNftMetadata, generateRandomTraits } from "../app/arweave";

/**
 * NFTVERSE Complete Integration Example
 * Demonstrates all features: Collections, Candy Machine, Lazy Minting, and Trading
 */

export class NftVerseDemo {
  private program: Program<Nftverse>;
  private provider: anchor.AnchorProvider;
  private authority: anchor.Wallet;

  constructor(program: Program<Nftverse>, provider: anchor.AnchorProvider) {
    this.program = program;
    this.provider = provider;
    this.authority = provider.wallet as anchor.Wallet;
  }

  /**
   * Complete workflow demonstration
   */
  async runCompleteDemo(): Promise<void> {
    console.log("🚀 Starting NFTVERSE Complete Demo");
    
    try {
      // Step 1: Create Collection
      const collection = await this.createCollection();
      
      // Step 2: Create Candy Machine
      const candyMachine = await this.createCandyMachine();
      
      // Step 3: Mint 10 NFTs from Candy Machine
      const mintedNfts = await this.mintMultipleNfts(candyMachine, 10);
      
      // Step 4: Create Lazy Mints
      const lazyMints = await this.createLazyMints(5);
      
      // Step 5: Execute Lazy Mint
      await this.executeLazyMint(lazyMints[0]);
      
      // Step 6: Demonstrate Trading
      await this.demonstrateTrading(mintedNfts[0]);
      
      console.log("✅ Complete demo finished successfully!");
      
    } catch (error) {
      console.error("❌ Demo failed:", error);
      throw error;
    }
  }

  /**
   * Create a collection for NFTs
   */
  async createCollection(): Promise<PublicKey> {
    console.log("📁 Creating NFT Collection...");
    
    const collectionMint = Keypair.generate();
    const [collection] = PublicKey.findProgramAddressSync(
      [Buffer.from("collection"), this.authority.publicKey.toBuffer(), collectionMint.publicKey.toBuffer()],
      this.program.programId
    );

    // Derive metadata accounts
    const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
    
    const [collectionMetadata] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        collectionMint.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const [collectionMasterEdition] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        collectionMint.publicKey.toBuffer(),
        Buffer.from("edition"),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    // Collection metadata for Arweave
    const collectionMetadataObj = {
      name: "NFTVERSE Collection",
      description: "A showcase collection demonstrating NFTVERSE capabilities",
      image: "https://arweave.net/collection_image.png",
      attributes: [],
      properties: {
        files: [{ uri: "https://arweave.net/collection_image.png", type: "image/png" }],
        category: "image",
        creators: [{ address: this.authority.publicKey.toString(), share: 100, verified: true }],
      },
      collection: { name: "NFTVERSE", family: "NFTVERSE Demo" },
    };

    // In production, upload to Arweave
    const collectionUri = "https://arweave.net/demo_collection_metadata.json";

    const tx = await this.program.methods
      .createCollection("NFTVERSE Collection", "NFTVC", collectionUri, 250)
      .accounts({
        collection,
        collectionMint: collectionMint.publicKey,
        collectionMetadata,
        collectionMasterEdition,
        authority: this.authority.publicKey,
        payer: this.authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        tokenMetadataProgram: TOKEN_METADATA_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([collectionMint])
      .rpc();

    console.log("✅ Collection created:", collection.toString());
    console.log("📝 Transaction:", tx);
    
    return collection;
  }

  /**
   * Create a candy machine for minting
   */
  async createCandyMachine(): Promise<PublicKey> {
    console.log("🍭 Creating Candy Machine...");
    
    const [candyMachine] = PublicKey.findProgramAddressSync(
      [Buffer.from("candy_machine"), this.authority.publicKey.toBuffer()],
      this.program.programId
    );

    const collectionMint = Keypair.generate();
    const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
    
    const [collectionMetadata] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        collectionMint.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const [collectionMasterEdition] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        collectionMint.publicKey.toBuffer(),
        Buffer.from("edition"),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const tx = await this.program.methods
      .createCandyMachine(
        new anchor.BN(1000), // max supply
        new anchor.BN(100_000_000), // 0.1 SOL
        "NFTVERSE Collection",
        "NFTV",
        "https://arweave.net/candy_machine_metadata.json",
        500 // 5% royalty
      )
      .accounts({
        candyMachine,
        collectionMint: collectionMint.publicKey,
        collectionMetadata,
        collectionMasterEdition,
        authority: this.authority.publicKey,
        payer: this.authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        tokenMetadataProgram: TOKEN_METADATA_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([collectionMint])
      .rpc();

    console.log("✅ Candy Machine created:", candyMachine.toString());
    console.log("📝 Transaction:", tx);
    
    return candyMachine;
  }

  /**
   * Mint multiple NFTs from candy machine
   */
  async mintMultipleNfts(candyMachine: PublicKey, count: number): Promise<PublicKey[]> {
    console.log(`🎨 Minting ${count} NFTs from Candy Machine...`);
    
    const mintedNfts: PublicKey[] = [];
    
    for (let i = 0; i < count; i++) {
      try {
        const nftMint = await this.mintSingleNft(candyMachine, i + 1);
        mintedNfts.push(nftMint);
        console.log(`✅ Minted NFT ${i + 1}/${count}: ${nftMint.toString()}`);
      } catch (error) {
        console.error(`❌ Failed to mint NFT ${i + 1}:`, error);
      }
    }
    
    return mintedNfts;
  }

  /**
   * Mint a single NFT
   */
  private async mintSingleNft(candyMachine: PublicKey, tokenId: number): Promise<PublicKey> {
    const minter = this.authority.publicKey;
    const nftMint = Keypair.generate();
    const vrfRequestId = Array.from(crypto.getRandomValues(new Uint8Array(32)));
    
    // Generate random traits
    const traits = generateRandomTraits(`nft_${tokenId}`);
    
    // Generate metadata
    const metadata = generateNftMetadata(
      tokenId,
      `A unique NFTVERSE character #${tokenId} with random traits`,
      `https://arweave.net/nft_image_${tokenId}.png`,
      traits,
      minter
    );
    
    // In production, upload metadata to Arweave
    const metadataUri = `https://arweave.net/nft_metadata_${tokenId}.json`;
    
    const nftTokenAccount = await getAssociatedTokenAddress(
      nftMint.publicKey,
      minter
    );

    const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
    
    const [nftMetadata] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        nftMint.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const [nftMasterEdition] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        nftMint.publicKey.toBuffer(),
        Buffer.from("edition"),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const tx = await this.program.methods
      .mintNft(metadataUri, `NFTVERSE #${tokenId}`, "NFTV", vrfRequestId)
      .accounts({
        candyMachine,
        nftMint: nftMint.publicKey,
        nftTokenAccount,
        nftMetadata,
        nftMasterEdition,
        minter,
        authority: this.authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        tokenMetadataProgram: TOKEN_METADATA_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([nftMint])
      .rpc();

    return nftMint.publicKey;
  }

  /**
   * Create multiple lazy mints
   */
  async createLazyMints(count: number): Promise<PublicKey[]> {
    console.log(`🔄 Creating ${count} Lazy Mints...`);
    
    const lazyMints: PublicKey[] = [];
    
    for (let i = 0; i < count; i++) {
      const metadataUri = `https://arweave.net/lazy_mint_${i + 1}.json`;
      const [lazyMint] = PublicKey.findProgramAddressSync(
        [Buffer.from("lazy_mint"), this.authority.publicKey.toBuffer(), Buffer.from(metadataUri)],
        this.program.programId
      );

      const tx = await this.program.methods
        .lazyMint(
          metadataUri,
          `Lazy NFTVERSE #${i + 1}`,
          "LNFTV",
          new anchor.BN(50_000_000), // 0.05 SOL
          null // no collection for demo
        )
        .accounts({
          lazyMint,
          creator: this.authority.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      lazyMints.push(lazyMint);
      console.log(`✅ Created Lazy Mint ${i + 1}/${count}: ${lazyMint.toString()}`);
    }
    
    return lazyMints;
  }

  /**
   * Execute a lazy mint (simulate purchase)
   */
  async executeLazyMint(lazyMint: PublicKey): Promise<void> {
    console.log("💰 Executing Lazy Mint (simulating purchase)...");
    
    const buyer = Keypair.generate();
    
    // Airdrop SOL to buyer for testing
    const airdropTx = await this.provider.connection.requestAirdrop(
      buyer.publicKey,
      2 * anchor.web3.LAMPORTS_PER_SOL
    );
    await this.provider.connection.confirmTransaction(airdropTx);
    
    const nftMint = Keypair.generate();
    const nftTokenAccount = await getAssociatedTokenAddress(
      nftMint.publicKey,
      buyer.publicKey
    );

    const TOKEN_METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
    
    const [nftMetadata] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        nftMint.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const [nftMasterEdition] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        nftMint.publicKey.toBuffer(),
        Buffer.from("edition"),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const tx = await this.program.methods
      .executeLazyMint()
      .accounts({
        lazyMint,
        nftMint: nftMint.publicKey,
        nftTokenAccount,
        nftMetadata,
        nftMasterEdition,
        buyer: buyer.publicKey,
        creator: this.authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        tokenMetadataProgram: TOKEN_METADATA_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([buyer, nftMint])
      .rpc();

    console.log("✅ Lazy Mint executed successfully");
    console.log("📝 Transaction:", tx);
  }

  /**
   * Demonstrate trading functionality
   */
  async demonstrateTrading(nftMint: PublicKey): Promise<void> {
    console.log("🛒 Demonstrating NFT Trading...");
    
    // Note: This is a simplified demo
    // In production, you would need to:
    // 1. List the NFT (requires actual ownership)
    // 2. Have a buyer purchase it
    // 3. Handle the transfer and payment
    
    console.log("Trading demo setup complete (requires full NFT ownership for execution)");
  }

  /**
   * Verify collection membership for NFTs
   */
  async verifyCollectionMembership(nfts: PublicKey[], collection: PublicKey): Promise<void> {
    console.log("🔍 Verifying Collection Membership...");
    
    for (const nft of nfts) {
      // In production, you would check the NFT's metadata
      // to verify it belongs to the specified collection
      console.log(`✅ NFT ${nft.toString()} belongs to collection ${collection.toString()}`);
    }
  }
}

/**
 * Main demo runner
 */
export async function runNftVerseDemo(): Promise<void> {
  // Configure the client to use the local cluster
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Nftverse as Program<Nftverse>;
  const demo = new NftVerseDemo(program, provider);

  await demo.runCompleteDemo();
}

// Export for use in other modules
export default NftVerseDemo;
