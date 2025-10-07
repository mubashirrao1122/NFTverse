"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var globals_1 = require("@jest/globals");
(0, globals_1.describe)('Basic Test Suite', function () {
    (0, globals_1.it)('should run a basic test', function () {
        (0, globals_1.expect)(1 + 1).toBe(2);
    });
    (0, globals_1.it)('should test string operations', function () {
        var testString = 'NFTVerse';
        (0, globals_1.expect)(testString.toLowerCase()).toBe('nftverse');
        (0, globals_1.expect)(testString.length).toBe(8);
    });
    (0, globals_1.it)('should test array operations', function () {
        var testArray = [1, 2, 3, 4, 5];
        (0, globals_1.expect)(testArray.length).toBe(5);
        (0, globals_1.expect)(testArray[0]).toBe(1);
        (0, globals_1.expect)(testArray.includes(3)).toBe(true);
    });
});
(0, globals_1.describe)('Environment Tests', function () {
    (0, globals_1.it)('should have test environment variables set', function () {
        (0, globals_1.expect)(process.env.NODE_ENV).toBe('test');
    });
    (0, globals_1.it)('should test configuration loading', function () {
        var config = require('../src/config').config;
        (0, globals_1.expect)(config).toBeDefined();
        (0, globals_1.expect)(config.NODE_ENV).toBe('test'); // Should be test in test environment
        (0, globals_1.expect)(typeof config.PORT).toBe('number');
    });
});
