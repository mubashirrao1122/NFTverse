import { PublicKey, Keypair } from "@solana/web3.js";
import Bundlr from "@bundlr-network/client";
import { createHash } from "crypto";

/**
 * NFTVERSE Metadata Upload Utilities
 * Handles secure upload of NFT metadata to Arweave via Bundlr
 */

export interface NftMetadata {
  name: string;
  description: string;
  image: string;
  attributes: MetadataAttribute[];
  properties: MetadataProperties;
  collection?: CollectionInfo;
}

export interface MetadataAttribute {
  trait_type: string;
  value: string;
  rarity?: number;
}

export interface MetadataProperties {
  files: MetadataFile[];
  category: string;
  creators: MetadataCreator[];
}

export interface MetadataFile {
  uri: string;
  type: string;
}

export interface MetadataCreator {
  address: string;
  share: number;
  verified: boolean;
}

export interface CollectionInfo {
  name: string;
  family: string;
}

export interface NftTrait {
  trait_type: string;
  value: string;
  rarity: number;
}

export class ArweaveUploader {
  private bundlr: Bundlr;
  
  constructor(privateKey: Uint8Array, bundlrUrl: string = "https://node1.bundlr.network") {
    this.bundlr = new Bundlr(bundlrUrl, "solana", privateKey);
  }

  /**
   * Upload NFT metadata to Arweave
   */
  async uploadMetadata(metadata: NftMetadata): Promise<string> {
    try {
      // Validate metadata
      this.validateMetadata(metadata);

      // Convert to JSON
      const jsonData = JSON.stringify(metadata, null, 2);
      const dataBuffer = Buffer.from(jsonData);

      // Add tags for better discoverability
      const tags = [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "NFTVERSE" },
        { name: "Type", value: "NFT-Metadata" },
        { name: "Version", value: "1.0.0" },
      ];

      // Upload to Arweave
      const tx = this.bundlr.createTransaction(dataBuffer, { tags });
      await tx.sign();
      await tx.upload();

      const arweaveId = tx.id;
      console.log(`Metadata uploaded to Arweave: https://arweave.net/${arweaveId}`);
      
      return `https://arweave.net/${arweaveId}`;
    } catch (error) {
      console.error("Error uploading metadata:", error);
      throw new Error(`Failed to upload metadata: ${error.message}`);
    }
  }

  /**
   * Upload image file to Arweave
   */
  async uploadImage(imageBuffer: Buffer, contentType: string): Promise<string> {
    try {
      const tags = [
        { name: "Content-Type", value: contentType },
        { name: "App-Name", value: "NFTVERSE" },
        { name: "Type", value: "NFT-Image" },
      ];

      const tx = this.bundlr.createTransaction(imageBuffer, { tags });
      await tx.sign();
      await tx.upload();

      const arweaveId = tx.id;
      console.log(`Image uploaded to Arweave: https://arweave.net/${arweaveId}`);
      
      return `https://arweave.net/${arweaveId}`;
    } catch (error) {
      console.error("Error uploading image:", error);
      throw new Error(`Failed to upload image: ${error.message}`);
    }
  }

  /**
   * Get upload cost estimate
   */
  async getUploadCost(dataSize: number): Promise<number> {
    try {
      const price = await this.bundlr.getPrice(dataSize);
      return parseInt(price.toString());
    } catch (error) {
      console.error("Error getting upload cost:", error);
      throw new Error(`Failed to get upload cost: ${error.message}`);
    }
  }

  /**
   * Check Bundlr balance
   */
  async getBalance(): Promise<number> {
    try {
      const balance = await this.bundlr.getLoadedBalance();
      return parseInt(balance.toString());
    } catch (error) {
      console.error("Error getting balance:", error);
      throw new Error(`Failed to get balance: ${error.message}`);
    }
  }

  /**
   * Fund Bundlr account
   */
  async fundAccount(amount: number): Promise<void> {
    try {
      await this.bundlr.fund(amount);
      console.log(`Funded Bundlr account with ${amount} lamports`);
    } catch (error) {
      console.error("Error funding account:", error);
      throw new Error(`Failed to fund account: ${error.message}`);
    }
  }

  /**
   * Validate metadata structure
   */
  private validateMetadata(metadata: NftMetadata): void {
    if (!metadata.name || metadata.name.trim().length === 0) {
      throw new Error("Metadata name is required");
    }

    if (!metadata.description || metadata.description.trim().length === 0) {
      throw new Error("Metadata description is required");
    }

    if (!metadata.image || !this.isValidUrl(metadata.image)) {
      throw new Error("Valid metadata image URL is required");
    }

    if (!metadata.attributes || !Array.isArray(metadata.attributes)) {
      throw new Error("Metadata attributes must be an array");
    }

    if (!metadata.properties || !metadata.properties.creators) {
      throw new Error("Metadata properties and creators are required");
    }

    // Validate creators total share equals 100
    const totalShare = metadata.properties.creators.reduce((sum, creator) => sum + creator.share, 0);
    if (totalShare !== 100) {
      throw new Error("Total creator shares must equal 100");
    }
  }

  /**
   * Check if string is valid URL
   */
  private isValidUrl(str: string): boolean {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Generate standardized NFTVERSE metadata
 */
export function generateNftMetadata(
  tokenId: number,
  description: string,
  imageUri: string,
  traits: NftTrait[],
  creator: PublicKey
): NftMetadata {
  const attributes: MetadataAttribute[] = traits.map(trait => ({
    trait_type: trait.trait_type,
    value: trait.value,
    rarity: trait.rarity,
  }));

  const properties: MetadataProperties = {
    files: [
      {
        uri: imageUri,
        type: "image/png",
      },
    ],
    category: "image",
    creators: [
      {
        address: creator.toString(),
        share: 100,
        verified: true,
      },
    ],
  };

  return {
    name: `NFTVERSE #${tokenId}`,
    description,
    image: imageUri,
    attributes,
    properties,
    collection: {
      name: "NFTVERSE",
      family: "NFTVERSE Collection",
    },
  };
}

/**
 * Generate random traits for NFT
 */
export function generateRandomTraits(seed?: string): NftTrait[] {
  const hash = seed ? createHash("sha256").update(seed).digest() : crypto.getRandomValues(new Uint8Array(32));
  
  const traits: NftTrait[] = [];

  // Background trait
  const bgRarity = hash[0] % 100;
  const background = bgRarity <= 5 ? "Legendary" : 
                    bgRarity <= 20 ? "Epic" : 
                    bgRarity <= 50 ? "Rare" : "Common";
  
  traits.push({
    trait_type: "Background",
    value: background,
    rarity: bgRarity,
  });

  // Eyes trait
  const eyesRarity = hash[1] % 100;
  const eyes = eyesRarity <= 3 ? "Diamond" :
               eyesRarity <= 13 ? "Fire" :
               eyesRarity <= 38 ? "Laser" : "Normal";
  
  traits.push({
    trait_type: "Eyes",
    value: eyes,
    rarity: eyesRarity,
  });

  // Body trait
  const bodyRarity = hash[2] % 100;
  const body = bodyRarity <= 8 ? "Robot" :
               bodyRarity <= 25 ? "Armor" :
               bodyRarity <= 55 ? "Casual" : "Basic";
  
  traits.push({
    trait_type: "Body",
    value: body,
    rarity: bodyRarity,
  });

  // Accessory trait
  const accessoryRarity = hash[3] % 100;
  const accessory = accessoryRarity <= 2 ? "Crown" :
                    accessoryRarity <= 10 ? "Hat" :
                    accessoryRarity <= 30 ? "Glasses" : "None";
  
  traits.push({
    trait_type: "Accessory",
    value: accessory,
    rarity: accessoryRarity,
  });

  return traits;
}

/**
 * Verify Arweave transaction exists
 */
export async function verifyArweaveTransaction(txId: string): Promise<boolean> {
  try {
    const response = await fetch(`https://arweave.net/tx/${txId}/status`);
    return response.ok;
  } catch (error) {
    console.error("Error verifying Arweave transaction:", error);
    return false;
  }
}

/**
 * Get metadata from Arweave
 */
export async function getMetadataFromArweave(uri: string): Promise<NftMetadata | null> {
  try {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const metadata = await response.json();
    return metadata as NftMetadata;
  } catch (error) {
    console.error("Error fetching metadata from Arweave:", error);
    return null;
  }
}

export default ArweaveUploader;
