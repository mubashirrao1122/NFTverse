describe('NFTverse E2E Tests', () => {
  beforeEach(() => {
    // Set up API mocks and wallet connection
    cy.mockApiResponses();
    cy.mockWalletConnection();
    
    // Visit the homepage
    cy.visitAndWait('/');
  });

  describe('Homepage and Navigation', () => {
    it('should load the homepage successfully', () => {
      cy.get('h1').should('contain', 'NFTverse');
      cy.get('[data-testid="nft-grid"]').should('be.visible');
      cy.checkA11y();
    });

    it('should navigate through the main sections', () => {
      // Test navigation links
      cy.get('nav').within(() => {
        cy.contains('Explore').click();
      });
      cy.url().should('include', '/nfts');
      
      cy.get('nav').within(() => {
        cy.contains('Collections').click();
      });
      cy.url().should('include', '/collections');
      
      cy.get('nav').within(() => {
        cy.contains('Create').click();
      });
      cy.url().should('include', '/create');
    });

    it('should support theme switching', () => {
      // Find and click theme toggle
      cy.get('[data-testid="theme-toggle"]').click();
      
      // Check if dark mode is applied
      cy.get('html').should('have.class', 'dark');
      
      // Switch back to light mode
      cy.get('[data-testid="theme-toggle"]').click();
      cy.get('html').should('not.have.class', 'dark');
    });

    it('should support language switching', () => {
      // Open language selector
      cy.get('[data-testid="language-switcher"]').click();
      
      // Switch to Spanish
      cy.contains('Español').click();
      
      // Verify language change (check for Spanish text)
      cy.get('nav').should('contain', 'Explorar');
      
      // Switch back to English
      cy.get('[data-testid="language-switcher"]').click();
      cy.contains('English').click();
      cy.get('nav').should('contain', 'Explore');
    });
  });

  describe('Wallet Connection', () => {
    it('should connect wallet successfully', () => {
      // Click connect wallet button
      cy.contains('Connect Wallet').click();
      
      // Mock wallet should connect
      cy.contains('mockPublicKey123456789').should('be.visible');
      
      // Disconnect wallet
      cy.get('[data-testid="wallet-dropdown"]').click();
      cy.contains('Disconnect').click();
      cy.contains('Connect Wallet').should('be.visible');
    });

    it('should handle wallet connection errors gracefully', () => {
      // Mock wallet connection failure
      cy.window().then((win) => {
        win.solana.connect = cy.stub().rejects(new Error('User rejected connection'));
      });

      cy.contains('Connect Wallet').click();
      cy.contains('Failed to connect wallet').should('be.visible');
    });
  });

  describe('NFT Browsing', () => {
    beforeEach(() => {
      cy.visitAndWait('/nfts');
    });

    it('should display NFT grid with proper information', () => {
      cy.get('[data-testid="nft-grid"]').should('be.visible');
      cy.get('[data-testid="nft-card"]').should('have.length.greaterThan', 0);
      
      // Check NFT card content
      cy.get('[data-testid="nft-card"]').first().within(() => {
        cy.get('img').should('have.attr', 'alt');
        cy.get('[data-testid="nft-name"]').should('be.visible');
        cy.get('[data-testid="nft-price"]').should('be.visible');
        cy.get('[data-testid="like-button"]').should('be.visible');
      });
    });

    it('should filter NFTs correctly', () => {
      // Open filters
      cy.get('[data-testid="filters-toggle"]').click();
      
      // Apply price filter
      cy.get('[data-testid="price-min"]').type('1');
      cy.get('[data-testid="price-max"]').type('5');
      cy.get('[data-testid="apply-filters"]').click();
      
      // Verify filtered results
      cy.get('[data-testid="nft-card"]').should('exist');
      cy.wait('@getNFTs');
    });

    it('should search NFTs by name', () => {
      // Search for specific NFT
      cy.get('[data-testid="search-input"]').type('Cool Cat');
      cy.get('[data-testid="search-button"]').click();
      
      // Verify search results
      cy.wait('@getNFTs');
      cy.get('[data-testid="nft-card"]').should('contain', 'Cool Cat');
    });

    it('should like/unlike NFTs', () => {
      // Click like button on first NFT
      cy.get('[data-testid="nft-card"]').first().within(() => {
        cy.get('[data-testid="like-button"]').click();
      });
      
      // Should show liked state
      cy.get('[data-testid="nft-card"]').first().within(() => {
        cy.get('[data-testid="like-button"]').should('have.class', 'liked');
      });
      
      // Click again to unlike
      cy.get('[data-testid="nft-card"]').first().within(() => {
        cy.get('[data-testid="like-button"]').click();
      });
      
      // Should show unliked state
      cy.get('[data-testid="nft-card"]').first().within(() => {
        cy.get('[data-testid="like-button"]').should('not.have.class', 'liked');
      });
    });
  });

  describe('NFT Details and Purchasing', () => {
    beforeEach(() => {
      cy.visitAndWait('/nfts');
      // Navigate to first NFT detail page
      cy.get('[data-testid="nft-card"]').first().click();
    });

    it('should display NFT details correctly', () => {
      cy.get('[data-testid="nft-image"]').should('be.visible');
      cy.get('[data-testid="nft-title"]').should('be.visible');
      cy.get('[data-testid="nft-description"]').should('be.visible');
      cy.get('[data-testid="nft-attributes"]').should('be.visible');
      cy.get('[data-testid="nft-price"]').should('be.visible');
      cy.get('[data-testid="buy-button"]').should('be.visible');
    });

    it('should handle NFT purchase flow', () => {
      // Must be connected to wallet first
      cy.contains('Connect Wallet').click();
      
      // Click buy button
      cy.get('[data-testid="buy-button"]').click();
      
      // Confirm purchase modal
      cy.get('[data-testid="purchase-modal"]').should('be.visible');
      cy.get('[data-testid="confirm-purchase"]').click();
      
      // Wait for transaction
      cy.wait('@buyNFT');
      
      // Should show success message
      cy.contains('Purchase successful').should('be.visible');
    });

    it('should handle bidding on auction NFTs', () => {
      // Navigate to auction NFT
      cy.visitAndWait('/nfts');
      cy.get('[data-testid="nft-card"]').contains('auction').click();
      
      // Connect wallet
      cy.contains('Connect Wallet').click();
      
      // Place bid
      cy.get('[data-testid="bid-amount"]').type('2.5');
      cy.get('[data-testid="place-bid"]').click();
      
      // Confirm bid modal
      cy.get('[data-testid="bid-modal"]').should('be.visible');
      cy.get('[data-testid="confirm-bid"]').click();
      
      // Wait for bid transaction
      cy.wait('@placeBid');
      
      // Should show bid confirmation
      cy.contains('Bid placed successfully').should('be.visible');
    });
  });

  describe('Collection Pages', () => {
    beforeEach(() => {
      cy.visitAndWait('/collections');
    });

    it('should display collection grid', () => {
      cy.get('[data-testid="collection-grid"]').should('be.visible');
      cy.get('[data-testid="collection-card"]').should('have.length.greaterThan', 0);
    });

    it('should navigate to collection detail page', () => {
      // Click on first collection
      cy.get('[data-testid="collection-card"]').first().click();
      
      // Should be on collection detail page
      cy.url().should('include', '/collections/');
      
      // Should show collection information
      cy.get('[data-testid="collection-banner"]').should('be.visible');
      cy.get('[data-testid="collection-stats"]').should('be.visible');
      cy.get('[data-testid="collection-nfts"]').should('be.visible');
    });

    it('should display collection statistics', () => {
      cy.get('[data-testid="collection-card"]').first().click();
      
      // Check stats are displayed
      cy.get('[data-testid="collection-stats"]').within(() => {
        cy.contains('Floor Price').should('be.visible');
        cy.contains('Total Volume').should('be.visible');
        cy.contains('Items').should('be.visible');
        cy.contains('Owners').should('be.visible');
      });
    });
  });

  describe('User Profile and Listing', () => {
    beforeEach(() => {
      // Connect wallet first
      cy.mockWalletConnection();
      cy.visitAndWait('/');
      cy.contains('Connect Wallet').click();
    });

    it('should access user profile', () => {
      // Navigate to profile
      cy.get('[data-testid="wallet-dropdown"]').click();
      cy.contains('Profile').click();
      
      // Should be on profile page
      cy.url().should('include', '/profile/');
      
      // Should show user information
      cy.get('[data-testid="user-avatar"]').should('be.visible');
      cy.get('[data-testid="user-stats"]').should('be.visible');
      cy.get('[data-testid="owned-nfts"]').should('be.visible');
    });

    it('should edit user profile', () => {
      // Navigate to profile
      cy.get('[data-testid="wallet-dropdown"]').click();
      cy.contains('Profile').click();
      
      // Click edit profile
      cy.get('[data-testid="edit-profile"]').click();
      
      // Edit profile modal should open
      cy.get('[data-testid="profile-modal"]').should('be.visible');
      
      // Update bio
      cy.get('[data-testid="bio-input"]').clear().type('Updated bio for testing');
      
      // Save changes
      cy.get('[data-testid="save-profile"]').click();
      
      // Should show success message
      cy.contains('Profile updated').should('be.visible');
    });

    it('should list an NFT for sale', () => {
      // Navigate to profile
      cy.get('[data-testid="wallet-dropdown"]').click();
      cy.contains('Profile').click();
      
      // Find an unlisted NFT and click list
      cy.get('[data-testid="owned-nfts"]').within(() => {
        cy.get('[data-testid="nft-card"]').first().within(() => {
          cy.get('[data-testid="list-nft"]').click();
        });
      });
      
      // Listing modal should open
      cy.get('[data-testid="listing-modal"]').should('be.visible');
      
      // Set price and duration
      cy.get('[data-testid="listing-price"]').type('2.5');
      cy.get('[data-testid="listing-duration"]').select('7 days');
      
      // Confirm listing
      cy.get('[data-testid="confirm-listing"]').click();
      
      // Wait for listing transaction
      cy.wait('@createListing');
      
      // Should show success message
      cy.contains('NFT listed successfully').should('be.visible');
    });
  });

  describe('Create/Mint NFT', () => {
    beforeEach(() => {
      // Connect wallet first
      cy.mockWalletConnection();
      cy.visitAndWait('/');
      cy.contains('Connect Wallet').click();
      
      // Navigate to create page
      cy.get('nav').within(() => {
        cy.contains('Create').click();
      });
    });

    it('should display create NFT form', () => {
      cy.get('[data-testid="create-form"]').should('be.visible');
      cy.get('[data-testid="nft-name"]').should('be.visible');
      cy.get('[data-testid="nft-description"]').should('be.visible');
      cy.get('[data-testid="file-upload"]').should('be.visible');
      cy.get('[data-testid="mint-button"]').should('be.visible');
    });

    it('should mint a new NFT', () => {
      // Fill out the form
      cy.get('[data-testid="nft-name"]').type('Test NFT #001');
      cy.get('[data-testid="nft-description"]').type('A test NFT created during E2E testing');
      
      // Mock file upload
      cy.get('[data-testid="file-upload"]').selectFile({
        contents: 'cypress/fixtures/test-image.png',
        fileName: 'test-nft.png',
        mimeType: 'image/png'
      });
      
      // Add attributes
      cy.get('[data-testid="add-attribute"]').click();
      cy.get('[data-testid="attribute-name"]').type('Color');
      cy.get('[data-testid="attribute-value"]').type('Blue');
      
      // Set royalty
      cy.get('[data-testid="royalty-percentage"]').type('5');
      
      // Mint NFT
      cy.get('[data-testid="mint-button"]').click();
      
      // Confirm minting modal
      cy.get('[data-testid="mint-modal"]').should('be.visible');
      cy.get('[data-testid="confirm-mint"]').click();
      
      // Wait for mint transaction
      cy.wait('@mintNFT');
      
      // Should show success message with NFT details
      cy.contains('NFT minted successfully').should('be.visible');
      cy.get('[data-testid="minted-nft-link"]').should('be.visible');
    });

    it('should validate form inputs', () => {
      // Try to mint without required fields
      cy.get('[data-testid="mint-button"]').click();
      
      // Should show validation errors
      cy.contains('Name is required').should('be.visible');
      cy.contains('Description is required').should('be.visible');
      cy.contains('Image is required').should('be.visible');
    });
  });

  describe('Responsive Design and Accessibility', () => {
    it('should work on mobile viewport', () => {
      cy.viewport('iphone-x');
      cy.visitAndWait('/');
      
      // Mobile menu should be visible
      cy.get('[data-testid="mobile-menu-toggle"]').should('be.visible');
      cy.get('[data-testid="mobile-menu-toggle"]').click();
      
      // Navigation should be in mobile menu
      cy.get('[data-testid="mobile-menu"]').should('be.visible');
      cy.get('[data-testid="mobile-menu"]').contains('Explore').should('be.visible');
    });

    it('should work on tablet viewport', () => {
      cy.viewport('ipad-2');
      cy.visitAndWait('/');
      
      // Should display properly on tablet
      cy.get('[data-testid="nft-grid"]').should('be.visible');
      cy.get('[data-testid="nft-card"]').should('have.length.greaterThan', 0);
    });

    it('should support keyboard navigation', () => {
      cy.visitAndWait('/');
      
      // Tab through interactive elements
      cy.get('body').tab();
      cy.focused().should('have.attr', 'role', 'button').or('have.prop', 'tagName', 'BUTTON');
      
      // Press Enter on focused element
      cy.focused().type('{enter}');
    });

    it('should have proper ARIA labels and roles', () => {
      cy.visitAndWait('/');
      cy.checkA11y();
      
      // Check specific accessibility features
      cy.get('[role="main"]').should('exist');
      cy.get('[role="navigation"]').should('exist');
      cy.get('button').should('have.attr', 'aria-label').or('have.attr', 'aria-labelledby');
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', () => {
      // Mock API error
      cy.intercept('GET', '/api/nfts*', {
        statusCode: 500,
        body: { error: 'Internal Server Error' }
      }).as('getApiError');
      
      cy.visitAndWait('/nfts');
      cy.wait('@getApiError');
      
      // Should show error message
      cy.contains('Failed to load NFTs').should('be.visible');
      cy.get('[data-testid="retry-button"]').should('be.visible');
    });

    it('should handle wallet connection errors', () => {
      // Mock wallet error
      cy.window().then((win) => {
        win.solana = undefined;
      });
      
      cy.visitAndWait('/');
      cy.contains('Connect Wallet').click();
      
      // Should show wallet not found error
      cy.contains('No wallet found').should('be.visible');
    });

    it('should handle transaction failures', () => {
      // Mock transaction failure
      cy.intercept('POST', '/api/transactions/buy', {
        statusCode: 400,
        body: { error: 'Insufficient funds' }
      }).as('buyError');
      
      cy.visitAndWait('/nfts');
      cy.get('[data-testid="nft-card"]').first().click();
      cy.contains('Connect Wallet').click();
      cy.get('[data-testid="buy-button"]').click();
      cy.get('[data-testid="confirm-purchase"]').click();
      
      cy.wait('@buyError');
      
      // Should show error message
      cy.contains('Insufficient funds').should('be.visible');
    });
  });
});
