import { describe, it, expect } from '@jest/globals';

describe('Basic Test Suite', () => {
  it('should run a basic test', () => {
    expect(1 + 1).toBe(2);
  });

  it('should test string operations', () => {
    const testString = 'NFTVerse';
    expect(testString.toLowerCase()).toBe('nftverse');
    expect(testString.length).toBe(8);
  });

  it('should test array operations', () => {
    const testArray = [1, 2, 3, 4, 5];
    expect(testArray.length).toBe(5);
    expect(testArray[0]).toBe(1);
    expect(testArray.includes(3)).toBe(true);
  });
});

describe('Environment Tests', () => {
  it('should have test environment variables set', () => {
    expect(process.env.NODE_ENV).toBe('test');
  });

  it('should test configuration loading', () => {
    const { config } = require('../src/config');
    expect(config).toBeDefined();
    expect(config.NODE_ENV).toBe('test'); // Should be test in test environment
    expect(typeof config.PORT).toBe('number');
  });
});
