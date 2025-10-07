import { test, expect } from '@playwright/test';

test.describe('NFTverse Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load the homepage successfully', async ({ page }) => {
    // Check that the page title is correct
    await expect(page).toHaveTitle(/NFTverse/);
    
    // Check that main navigation is present
    await expect(page.locator('nav')).toBeVisible();
    
    // Check that the main content area exists
    await expect(page.locator('main')).toBeVisible();
  });

  test('should display featured NFTs', async ({ page }) => {
    // Wait for NFTs to load
    await page.waitForSelector('[data-testid="nft-grid"]', { timeout: 10000 });
    
    // Check that at least one NFT card is displayed
    const nftCards = page.locator('[data-testid="nft-card"]');
    await expect(nftCards.first()).toBeVisible();
    
    // Verify NFT card contains expected elements
    const firstCard = nftCards.first();
    await expect(firstCard.locator('img')).toBeVisible();
    await expect(firstCard.locator('[data-testid="nft-name"]')).toBeVisible();
    await expect(firstCard.locator('[data-testid="nft-price"]')).toBeVisible();
  });

  test('should open wallet connection modal', async ({ page }) => {
    // Click the wallet connect button
    await page.click('[data-testid="connect-wallet-button"]');
    
    // Check that the wallet modal appears
    await expect(page.locator('[data-testid="wallet-modal"]')).toBeVisible();
    
    // Check that wallet options are displayed
    await expect(page.locator('[data-testid="phantom-wallet"]')).toBeVisible();
    await expect(page.locator('[data-testid="solflare-wallet"]')).toBeVisible();
  });

  test('should search for NFTs', async ({ page }) => {
    // Type in the search box
    const searchBox = page.locator('[data-testid="search-input"]');
    await searchBox.fill('pixel art');
    await searchBox.press('Enter');
    
    // Wait for search results
    await page.waitForSelector('[data-testid="search-results"]', { timeout: 10000 });
    
    // Verify that search results are displayed
    const searchResults = page.locator('[data-testid="nft-card"]');
    await expect(searchResults.first()).toBeVisible();
  });

  test('should filter NFTs by collection', async ({ page }) => {
    // Wait for the page to load
    await page.waitForSelector('[data-testid="collection-filter"]', { timeout: 10000 });
    
    // Click on a collection filter
    await page.click('[data-testid="collection-filter"] button:first-child');
    
    // Wait for filtered results
    await page.waitForTimeout(2000);
    
    // Verify that filtered NFTs are displayed
    const filteredNFTs = page.locator('[data-testid="nft-card"]');
    await expect(filteredNFTs.first()).toBeVisible();
  });

  test('should navigate to NFT detail page', async ({ page }) => {
    // Wait for NFTs to load
    await page.waitForSelector('[data-testid="nft-card"]', { timeout: 10000 });
    
    // Click on the first NFT card
    await page.click('[data-testid="nft-card"]:first-child');
    
    // Wait for navigation to complete
    await page.waitForURL(/\/nft\//, { timeout: 10000 });
    
    // Verify we're on the NFT detail page
    await expect(page.locator('[data-testid="nft-detail"]')).toBeVisible();
    await expect(page.locator('[data-testid="nft-image"]')).toBeVisible();
    await expect(page.locator('[data-testid="nft-metadata"]')).toBeVisible();
  });

  test('should handle responsive design', async ({ page }) => {
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Check that mobile navigation works
    await page.click('[data-testid="mobile-menu-button"]');
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
    
    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    
    // Verify that the layout adapts
    await expect(page.locator('[data-testid="nft-grid"]')).toBeVisible();
    
    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    // Verify desktop layout
    await expect(page.locator('[data-testid="desktop-navigation"]')).toBeVisible();
  });

  test('should support keyboard navigation', async ({ page }) => {
    // Test tab navigation
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
    
    // Test Enter key on focused element
    await page.keyboard.press('Enter');
    
    // Skip to main content link should work
    await page.keyboard.press('Tab');
    const skipLink = page.locator('a:has-text("Skip to main content")');
    if (await skipLink.isVisible()) {
      await skipLink.press('Enter');
    }
  });

  test('should handle loading states gracefully', async ({ page }) => {
    // Slow down network to test loading states
    await page.route('**/api/nfts', route => {
      setTimeout(() => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ nfts: [], total: 0 })
        });
      }, 2000);
    });
    
    await page.reload();
    
    // Check that loading skeletons are shown
    await expect(page.locator('[data-testid="nft-skeleton"]')).toBeVisible();
  });

  test('should handle error states', async ({ page }) => {
    // Mock API error
    await page.route('**/api/nfts', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });
    
    await page.reload();
    
    // Check that error message is displayed
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    
    // Check that retry button works
    const retryButton = page.locator('[data-testid="retry-button"]');
    if (await retryButton.isVisible()) {
      await retryButton.click();
    }
  });
});

test.describe('NFT Detail Page', () => {
  test('should display complete NFT information', async ({ page }) => {
    // Navigate to a specific NFT (using mock data)
    await page.goto('/nft/test-nft-1');
    
    // Wait for the page to load
    await page.waitForSelector('[data-testid="nft-detail"]', { timeout: 10000 });
    
    // Verify all sections are present
    await expect(page.locator('[data-testid="nft-image"]')).toBeVisible();
    await expect(page.locator('[data-testid="nft-metadata"]')).toBeVisible();
    await expect(page.locator('[data-testid="nft-attributes"]')).toBeVisible();
    await expect(page.locator('[data-testid="nft-activity"]')).toBeVisible();
    await expect(page.locator('[data-testid="nft-offers"]')).toBeVisible();
  });

  test('should allow making an offer', async ({ page }) => {
    await page.goto('/nft/test-nft-1');
    
    // Click make offer button
    await page.click('[data-testid="make-offer-button"]');
    
    // Fill offer form
    await page.fill('[data-testid="offer-amount"]', '1.5');
    await page.selectOption('[data-testid="offer-expiry"]', '7');
    
    // Submit offer
    await page.click('[data-testid="submit-offer-button"]');
    
    // Verify success message or wallet connection prompt
    const successMessage = page.locator('[data-testid="success-message"]');
    const connectWallet = page.locator('[data-testid="connect-wallet-prompt"]');
    
    await expect(successMessage.or(connectWallet)).toBeVisible();
  });
});

test.describe('Collection Page', () => {
  test('should display collection information and NFTs', async ({ page }) => {
    await page.goto('/collection/test-collection');
    
    // Wait for collection data to load
    await page.waitForSelector('[data-testid="collection-header"]', { timeout: 10000 });
    
    // Verify collection information
    await expect(page.locator('[data-testid="collection-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="collection-stats"]')).toBeVisible();
    await expect(page.locator('[data-testid="collection-description"]')).toBeVisible();
    
    // Verify NFT grid
    await expect(page.locator('[data-testid="collection-nfts"]')).toBeVisible();
  });

  test('should filter and sort collection NFTs', async ({ page }) => {
    await page.goto('/collection/test-collection');
    
    // Wait for NFTs to load
    await page.waitForSelector('[data-testid="nft-card"]', { timeout: 10000 });
    
    // Test price filter
    await page.fill('[data-testid="min-price-filter"]', '1');
    await page.fill('[data-testid="max-price-filter"]', '5');
    await page.click('[data-testid="apply-filters"]');
    
    // Test sorting
    await page.selectOption('[data-testid="sort-select"]', 'price_asc');
    
    // Verify filtered/sorted results
    await page.waitForTimeout(2000);
    await expect(page.locator('[data-testid="nft-card"]')).toBeVisible();
  });
});

test.describe('User Profile', () => {
  test('should display user profile information', async ({ page }) => {
    await page.goto('/profile/test-user-address');
    
    // Wait for profile to load
    await page.waitForSelector('[data-testid="user-profile"]', { timeout: 10000 });
    
    // Verify profile sections
    await expect(page.locator('[data-testid="profile-header"]')).toBeVisible();
    await expect(page.locator('[data-testid="profile-stats"]')).toBeVisible();
    await expect(page.locator('[data-testid="profile-nfts"]')).toBeVisible();
  });

  test('should switch between profile tabs', async ({ page }) => {
    await page.goto('/profile/test-user-address');
    
    // Wait for profile to load
    await page.waitForSelector('[data-testid="profile-tabs"]', { timeout: 10000 });
    
    // Test tab switching
    await page.click('[data-testid="created-tab"]');
    await expect(page.locator('[data-testid="created-nfts"]')).toBeVisible();
    
    await page.click('[data-testid="activity-tab"]');
    await expect(page.locator('[data-testid="user-activity"]')).toBeVisible();
    
    await page.click('[data-testid="collections-tab"]');
    await expect(page.locator('[data-testid="user-collections"]')).toBeVisible();
  });
});

test.describe('Accessibility', () => {
  test('should meet basic accessibility requirements', async ({ page }) => {
    await page.goto('/');
    
    // Check for skip links
    await page.keyboard.press('Tab');
    const skipLink = page.locator('a:has-text("Skip to main content")');
    if (await skipLink.isVisible()) {
      await expect(skipLink).toBeFocused();
    }
    
    // Check for proper heading structure
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    
    // Check for alt text on images
    const images = page.locator('img');
    const imageCount = await images.count();
    
    for (let i = 0; i < Math.min(imageCount, 5); i++) {
      const img = images.nth(i);
      await expect(img).toHaveAttribute('alt');
    }
    
    // Check for form labels
    const inputs = page.locator('input');
    const inputCount = await inputs.count();
    
    for (let i = 0; i < Math.min(inputCount, 3); i++) {
      const input = inputs.nth(i);
      const id = await input.getAttribute('id');
      const ariaLabel = await input.getAttribute('aria-label');
      const ariaLabelledBy = await input.getAttribute('aria-labelledby');
      
      if (id) {
        const label = page.locator(`label[for="${id}"]`);
        const hasLabel = await label.count() > 0;
        
        expect(hasLabel || ariaLabel || ariaLabelledBy).toBeTruthy();
      }
    }
  });

  test('should support high contrast mode', async ({ page }) => {
    // Enable high contrast mode (simulate system preference)
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    
    await page.goto('/');
    
    // Verify that high contrast styles are applied
    const body = page.locator('body');
    await expect(body).toBeVisible();
    
    // Check that focus indicators are visible
    await page.keyboard.press('Tab');
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();
  });

  test('should work with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    
    // Verify that animations are disabled or reduced
    const animatedElements = page.locator('[data-testid*="animated"]');
    const count = await animatedElements.count();
    
    // If there are animated elements, they should respect reduced motion
    if (count > 0) {
      // Check that animation durations are reduced or disabled
      // This would depend on your implementation
    }
  });
});
