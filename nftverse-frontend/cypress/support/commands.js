// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

// Mock wallet connection command
Cypress.Commands.add('mockWalletConnection', () => {
  cy.window().then((win) => {
    // Mock Solana wallet adapter
    win.solana = {
      connect: cy.stub().resolves({
        publicKey: 'mockPublicKey123456789'
      }),
      disconnect: cy.stub().resolves(),
      signTransaction: cy.stub().resolves('mockSignedTransaction'),
      signMessage: cy.stub().resolves('mockSignedMessage'),
      isConnected: true,
      publicKey: 'mockPublicKey123456789'
    };

    // Mock wallet adapter context
    win.__WALLET_ADAPTER_MOCK__ = {
      connected: true,
      connecting: false,
      publicKey: 'mockPublicKey123456789',
      wallet: { adapter: { name: 'Mock Wallet' } }
    };
  });
});

// Mock API responses
Cypress.Commands.add('mockApiResponses', () => {
  // Intercept NFT listings
  cy.intercept('GET', '/api/nfts*', {
    fixture: 'nfts.json'
  }).as('getNFTs');

  // Intercept collections
  cy.intercept('GET', '/api/collections*', {
    fixture: 'collections.json'
  }).as('getCollections');

  // Intercept user profiles
  cy.intercept('GET', '/api/users/*', {
    fixture: 'user.json'
  }).as('getUser');

  // Intercept transaction endpoints
  cy.intercept('POST', '/api/transactions/mint', {
    statusCode: 201,
    body: {
      success: true,
      transactionId: 'mock-transaction-id',
      nftMint: 'mock-nft-mint-address'
    }
  }).as('mintNFT');

  cy.intercept('POST', '/api/transactions/buy', {
    statusCode: 200,
    body: {
      success: true,
      transactionId: 'mock-buy-transaction-id'
    }
  }).as('buyNFT');

  cy.intercept('POST', '/api/transactions/bid', {
    statusCode: 200,
    body: {
      success: true,
      bidId: 'mock-bid-id',
      transactionId: 'mock-bid-transaction-id'
    }
  }).as('placeBid');

  cy.intercept('POST', '/api/listings', {
    statusCode: 201,
    body: {
      success: true,
      listingId: 'mock-listing-id'
    }
  }).as('createListing');
});

// Custom command to wait for page load
Cypress.Commands.add('waitForPageLoad', () => {
  cy.get('[data-testid="page-loader"]', { timeout: 1000 }).should('not.exist');
  cy.get('body').should('be.visible');
});

// Custom command to navigate and wait
Cypress.Commands.add('visitAndWait', (url) => {
  cy.visit(url);
  cy.waitForPageLoad();
});

// Custom command to check accessibility
Cypress.Commands.add('checkA11y', () => {
  // Basic accessibility checks
  cy.get('img').each(($img) => {
    cy.wrap($img).should('have.attr', 'alt');
  });
  
  cy.get('button').each(($button) => {
    cy.wrap($button).should('be.visible');
  });
  
  cy.get('[role]').should('exist');
});
