"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NFTValidationRules = exports.validationPlugin = exports.InputValidator = void 0;
var validator_1 = require("validator");
var InputValidator = /** @class */ (function () {
    function InputValidator() {
    }
    /**
     * Validate request body against validation rules
     */
    InputValidator.validateBody = function (body, rules) {
        var errors = [];
        for (var _i = 0, rules_1 = rules; _i < rules_1.length; _i++) {
            var rule = rules_1[_i];
            var value = body[rule.field];
            var error = this.validateField(rule.field, value, rule, body);
            if (error) {
                errors.push(error);
            }
        }
        return errors;
    };
    /**
     * Validate a single field
     */
    InputValidator.validateField = function (fieldName, value, rule, body) {
        // Check if field is required
        if (rule.required && (value === undefined || value === null || value === '')) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " is required"),
                value: value
            };
        }
        // Skip validation if field is not required and empty
        if (!rule.required && (value === undefined || value === null || value === '')) {
            return null;
        }
        // Convert to string for validation
        var stringValue = String(value);
        // Sanitize input first
        var sanitizedValue = this.sanitizeInput(stringValue);
        if (body) {
            body[rule.field] = sanitizedValue;
        }
        switch (rule.type) {
            case 'string':
                return this.validateString(fieldName, sanitizedValue, rule);
            case 'email':
                return this.validateEmail(fieldName, sanitizedValue, rule);
            case 'url':
                return this.validateUrl(fieldName, sanitizedValue, rule);
            case 'uuid':
                return this.validateUuid(fieldName, sanitizedValue, rule);
            case 'numeric':
                return this.validateNumeric(fieldName, value, rule);
            case 'alphanumeric':
                return this.validateAlphanumeric(fieldName, sanitizedValue, rule);
            case 'length':
                return this.validateLength(fieldName, sanitizedValue, rule);
            case 'custom':
                return this.validateCustom(fieldName, value, rule);
            default:
                return null;
        }
    };
    /**
     * Sanitize input to prevent XSS and injection attacks
     */
    InputValidator.sanitizeInput = function (input) {
        if (typeof input !== 'string') {
            return input;
        }
        // Escape HTML characters
        var sanitized = validator_1.default.escape(input);
        // Remove or escape potentially dangerous characters
        sanitized = sanitized.replace(/[<>]/g, '');
        // Trim whitespace
        sanitized = sanitized.trim();
        return sanitized;
    };
    /**
     * Validate Solana public key format
     */
    InputValidator.validateSolanaAddress = function (address) {
        // Solana addresses are base58 encoded and 32-44 characters long
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
    };
    /**
     * Validate NFT mint address
     */
    InputValidator.validateMintAddress = function (mintAddress) {
        return this.validateSolanaAddress(mintAddress);
    };
    /**
     * Validate price format (positive number with max 9 decimals)
     */
    InputValidator.validatePrice = function (price) {
        var numPrice = Number(price);
        return !isNaN(numPrice) && numPrice >= 0 && numPrice <= 1000000 &&
            /^\d+(\.\d{1,9})?$/.test(String(price));
    };
    InputValidator.validateString = function (fieldName, value, rule) {
        if (rule.minLength && value.length < rule.minLength) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be at least ").concat(rule.minLength, " characters"),
                value: value
            };
        }
        if (rule.maxLength && value.length > rule.maxLength) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be at most ").concat(rule.maxLength, " characters"),
                value: value
            };
        }
        if (rule.pattern && !rule.pattern.test(value)) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " format is invalid"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateEmail = function (fieldName, value, rule) {
        if (!validator_1.default.isEmail(value)) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be a valid email address"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateUrl = function (fieldName, value, rule) {
        if (!validator_1.default.isURL(value, { protocols: ['http', 'https'] })) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be a valid URL"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateUuid = function (fieldName, value, rule) {
        if (!validator_1.default.isUUID(value)) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be a valid UUID"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateNumeric = function (fieldName, value, rule) {
        var numValue = Number(value);
        if (isNaN(numValue)) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be a number"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateAlphanumeric = function (fieldName, value, rule) {
        if (!validator_1.default.isAlphanumeric(value, 'en-US')) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must contain only letters and numbers"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateLength = function (fieldName, value, rule) {
        if (rule.minLength && value.length < rule.minLength) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be at least ").concat(rule.minLength, " characters"),
                value: value
            };
        }
        if (rule.maxLength && value.length > rule.maxLength) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " must be at most ").concat(rule.maxLength, " characters"),
                value: value
            };
        }
        return null;
    };
    InputValidator.validateCustom = function (fieldName, value, rule) {
        if (rule.customValidator && !rule.customValidator(value)) {
            return {
                field: fieldName,
                message: rule.errorMessage || "".concat(fieldName, " is invalid"),
                value: value
            };
        }
        return null;
    };
    return InputValidator;
}());
exports.InputValidator = InputValidator;
/**
 * Fastify plugin for input validation
 */
var validationPlugin = function (fastify) { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        fastify.decorate('validateInput', function (body, rules) {
            return InputValidator.validateBody(body, rules);
        });
        // Add validation hook
        fastify.addHook('preHandler', function (request, reply) { return __awaiter(void 0, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // Skip validation for GET requests and health checks
                if (request.method === 'GET' || request.url === '/health' || request.url === '/metrics') {
                    return [2 /*return*/];
                }
                // Basic sanitization for all POST/PUT requests
                if (request.body && typeof request.body === 'object') {
                    sanitizeObject(request.body);
                }
                return [2 /*return*/];
            });
        }); });
        return [2 /*return*/];
    });
}); };
exports.validationPlugin = validationPlugin;
/**
 * Recursively sanitize object properties
 */
function sanitizeObject(obj) {
    if (!obj || typeof obj !== 'object')
        return;
    for (var key in obj) {
        if (typeof obj[key] === 'string') {
            obj[key] = InputValidator.sanitizeInput(obj[key]);
        }
        else if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitizeObject(obj[key]);
        }
    }
}
/**
 * Common validation rules for NFT endpoints
 */
exports.NFTValidationRules = {
    mintNFT: [
        { field: 'name', type: 'string', required: true, minLength: 1, maxLength: 100 },
        { field: 'symbol', type: 'string', required: true, minLength: 1, maxLength: 10 },
        { field: 'description', type: 'string', required: false, maxLength: 1000 },
        { field: 'image', type: 'url', required: false },
        { field: 'creator', type: 'custom', required: true,
            customValidator: InputValidator.validateSolanaAddress },
        { field: 'collection', type: 'string', required: false, maxLength: 50 }
    ],
    createListing: [
        { field: 'mint_address', type: 'custom', required: true,
            customValidator: InputValidator.validateMintAddress },
        { field: 'price', type: 'custom', required: true,
            customValidator: InputValidator.validatePrice },
        { field: 'currency', type: 'string', required: true, pattern: /^(SOL|USDC)$/ },
        { field: 'seller', type: 'custom', required: true,
            customValidator: InputValidator.validateSolanaAddress },
        { field: 'expires_in_days', type: 'numeric', required: false }
    ],
    createBundle: [
        { field: 'name', type: 'string', required: true, minLength: 1, maxLength: 100 },
        { field: 'description', type: 'string', required: false, maxLength: 1000 },
        { field: 'bundle_price', type: 'custom', required: true,
            customValidator: InputValidator.validatePrice },
        { field: 'creator', type: 'custom', required: true,
            customValidator: InputValidator.validateSolanaAddress }
    ],
    updateProfile: [
        { field: 'username', type: 'alphanumeric', required: false, minLength: 3, maxLength: 20 },
        { field: 'twitter_handle', type: 'string', required: false,
            pattern: /^@?[A-Za-z0-9_]{1,15}$/ }
    ]
};
exports.default = InputValidator;
