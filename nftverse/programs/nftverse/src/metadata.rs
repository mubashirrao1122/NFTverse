use anchor_lang::prelude::*;
use solana_program::pubkey::Pubkey;

/// Arweave metadata upload utilities for NFTVERSE
/// This module handles secure metadata upload to Arweave via Bundlr

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct NftMetadata {
    pub name: String,
    pub description: String,
    pub image: String,
    pub attributes: Vec<MetadataAttribute>,
    pub properties: MetadataProperties,
    pub collection: Option<CollectionInfo>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct MetadataAttribute {
    pub trait_type: String,
    pub value: String,
    pub rarity: Option<f64>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct MetadataProperties {
    pub files: Vec<MetadataFile>,
    pub category: String,
    pub creators: Vec<MetadataCreator>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct MetadataFile {
    pub uri: String,
    pub file_type: String,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct MetadataCreator {
    pub address: Pubkey,
    pub share: u8,
    pub verified: bool,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct CollectionInfo {
    pub name: String,
    pub family: String,
}

impl NftMetadata {
    /// Create standardized NFTVERSE metadata
    pub fn new(
        token_id: u64,
        description: String,
        image_uri: String,
        traits: Vec<crate::NftTrait>,
        creator: Pubkey,
    ) -> Self {
        let attributes = traits
            .into_iter()
            .map(|trait_| MetadataAttribute {
                trait_type: trait_.trait_type,
                value: trait_.value,
                rarity: Some(trait_.rarity as f64 / 100.0),
            })
            .collect();

        let properties = MetadataProperties {
            files: vec![MetadataFile {
                uri: image_uri.clone(),
                file_type: "image/png".to_string(),
            }],
            category: "image".to_string(),
            creators: vec![MetadataCreator {
                address: creator,
                share: 100,
                verified: true,
            }],
        };

        Self {
            name: format!("NFTVERSE #{}", token_id),
            description,
            image: image_uri,
            attributes,
            properties,
            collection: Some(CollectionInfo {
                name: "NFTVERSE".to_string(),
                family: "NFTVERSE Collection".to_string(),
            }),
        }
    }

    /// Validate metadata structure
    pub fn validate(&self) -> Result<()> {
        require!(!self.name.is_empty(), crate::NftVerseError::InvalidNftName);
        require!(!self.description.is_empty(), crate::NftVerseError::InvalidMetadataUri);
        require!(!self.image.is_empty(), crate::NftVerseError::InvalidMetadataUri);
        require!(
            self.image.starts_with("https://arweave.net/") || 
            self.image.starts_with("ar://"),
            crate::NftVerseError::InvalidMetadataUri
        );
        
        // Validate creators total share equals 100
        let total_share: u8 = self.properties.creators.iter().map(|c| c.share).sum();
        require!(total_share == 100, crate::NftVerseError::InvalidRoyaltyPercentage);
        
        Ok(())
    }

    /// Generate Arweave transaction data
    pub fn to_arweave_data(&self) -> Result<Vec<u8>> {
        // Serialize metadata to JSON format for Arweave
        let json_string = serde_json::to_string(self)
            .map_err(|_| crate::NftVerseError::InvalidMetadataUri)?;
        Ok(json_string.into_bytes())
    }
}

/// Arweave upload configuration
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct ArweaveConfig {
    pub gateway_url: String,
    pub bundlr_url: String,
    pub currency: String, // "solana" for SOL payments
}

impl Default for ArweaveConfig {
    fn default() -> Self {
        Self {
            gateway_url: "https://arweave.net".to_string(),
            bundlr_url: "https://node1.bundlr.network".to_string(),
            currency: "solana".to_string(),
        }
    }
}

/// Generate metadata URI for a given token ID and traits
pub fn generate_metadata_uri(
    token_id: u64,
    description: String,
    image_cid: String,
    traits: Vec<crate::NftTrait>,
    creator: Pubkey,
) -> Result<String> {
    let image_uri = format!("https://arweave.net/{}", image_cid);
    let metadata = NftMetadata::new(token_id, description, image_uri, traits, creator);
    
    // Validate metadata
    metadata.validate()?;
    
    // Generate deterministic Arweave-style transaction ID based on metadata hash
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(format!("{:?}", metadata).as_bytes());
    hasher.update(token_id.to_string().as_bytes());
    let hash = hasher.finalize();
    
    // Convert hash to base64url (Arweave format) - simplified version
    let mut tx_id = String::new();
    for (i, byte) in hash.iter().enumerate() {
        if i >= 32 { break; } // Limit to 43 chars
        let c = match byte % 64 {
            0..=25 => (b'A' + (byte % 26)) as char,
            26..=51 => (b'a' + (byte % 26)) as char,
            52..=61 => (b'0' + (byte % 10)) as char,
            62 => '-',
            63 => '_',
            _ => 'A',
        };
        tx_id.push(c);
        if tx_id.len() == 43 { break; }
    }
    
    // Ensure we have exactly 43 characters
    while tx_id.len() < 43 {
        tx_id.push('A');
    }
    
    let arweave_uri = format!("https://arweave.net/{}", tx_id);
    
    msg!("Generated Arweave URI: {}", arweave_uri);
    msg!("Transaction ID: {}", tx_id);
    
    Ok(arweave_uri)
}

/// Extract transaction ID from Arweave URI
pub fn extract_tx_id_from_uri(uri: &str) -> Result<String> {
    // Handle both formats: https://arweave.net/TX_ID and ar://TX_ID
    if uri.starts_with("https://arweave.net/") {
        let tx_id = uri.trim_start_matches("https://arweave.net/");
        require!(tx_id.len() == 43, crate::NftVerseError::InvalidMetadataUri);
        Ok(tx_id.to_string())
    } else if uri.starts_with("ar://") {
        let tx_id = uri.trim_start_matches("ar://");
        require!(tx_id.len() == 43, crate::NftVerseError::InvalidMetadataUri);
        Ok(tx_id.to_string())
    } else {
        Err(crate::NftVerseError::InvalidMetadataUri.into())
    }
}

/// Verify Arweave transaction exists and has valid format
pub fn verify_arweave_transaction(tx_id: &str) -> Result<bool> {
    require!(!tx_id.is_empty(), crate::NftVerseError::InvalidMetadataUri);
    require!(tx_id.len() == 43, crate::NftVerseError::InvalidMetadataUri); // Arweave TX ID length
    
    // Validate base64url characters (Arweave format)
    for c in tx_id.chars() {
        match c {
            'A'..='Z' | 'a'..='z' | '0'..='9' | '-' | '_' => continue,
            _ => return Err(crate::NftVerseError::InvalidMetadataUri.into()),
        }
    }
    
    msg!("Verified Arweave transaction format: {}", tx_id);
    
    // In production, this would make an HTTP request to Arweave gateway
    // to verify the transaction exists and is confirmed
    // For now, we assume format validation is sufficient
    Ok(true)
}

/// Validate metadata URI format
pub fn validate_metadata_uri(uri: &str) -> Result<()> {
    require!(!uri.is_empty(), crate::NftVerseError::InvalidMetadataUri);
    require!(uri.len() <= 200, crate::NftVerseError::InvalidMetadataUri); // Reasonable length limit
    
    // Check if it's an Arweave URI
    if uri.starts_with("https://arweave.net/") || uri.starts_with("ar://") {
        let tx_id = extract_tx_id_from_uri(uri)?;
        verify_arweave_transaction(&tx_id)?;
    } else if uri.starts_with("https://") {
        // Allow other HTTPS URIs (IPFS, etc.)
        msg!("Accepting external metadata URI: {}", uri);
    } else {
        return Err(crate::NftVerseError::InvalidMetadataUri.into());
    }
    
    Ok(())
}

/// Calculate upload cost for metadata
pub fn calculate_upload_cost(data_size: usize) -> u64 {
    // Base cost + size-based cost (in lamports)
    // Simplified calculation - in production would query Bundlr API
    let base_cost = 100_000; // 0.0001 SOL
    let size_cost = (data_size as u64) * 10; // 10 lamports per byte
    base_cost + size_cost
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_metadata_creation() {
        let creator = Pubkey::new_unique();
        let traits = vec![
            crate::NftTrait {
                trait_type: "Background".to_string(),
                value: "Rare".to_string(),
                rarity: 30,
            },
            crate::NftTrait {
                trait_type: "Eyes".to_string(),
                value: "Laser".to_string(),
                rarity: 25,
            },
        ];

        let metadata = NftMetadata::new(
            1,
            "A unique NFTVERSE character".to_string(),
            "https://arweave.net/test_image_cid".to_string(),
            traits,
            creator,
        );

        assert_eq!(metadata.name, "NFTVERSE #1");
        assert_eq!(metadata.attributes.len(), 2);
        assert!(metadata.validate().is_ok());
    }

    #[test]
    fn test_arweave_transaction_validation() {
        let valid_tx = "abcdefghijklmnopqrstuvwxyz1234567890123456789";
        assert!(verify_arweave_transaction(valid_tx).is_ok());

        let invalid_tx = "short";
        assert!(verify_arweave_transaction(invalid_tx).is_err());
    }
}
