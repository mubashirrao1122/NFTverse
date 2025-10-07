import validator from 'validator';
import { FastifyRequest, FastifyReply } from 'fastify';

export interface ValidationRule {
  field: string;
  type: 'string' | 'email' | 'url' | 'uuid' | 'numeric' | 'alphanumeric' | 'length' | 'custom';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  customValidator?: (value: any) => boolean;
  errorMessage?: string;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export class InputValidator {
  
  /**
   * Validate request body against validation rules
   */
  static validateBody(body: any, rules: ValidationRule[]): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      const value = body[rule.field];
      const error = this.validateField(rule.field, value, rule, body);
      if (error) {
        errors.push(error);
      }
    }

    return errors;
  }

  /**
   * Validate a single field
   */
  static validateField(fieldName: string, value: any, rule: ValidationRule, body?: any): ValidationError | null {
    // Check if field is required
    if (rule.required && (value === undefined || value === null || value === '')) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} is required`,
        value
      };
    }

    // Skip validation if field is not required and empty
    if (!rule.required && (value === undefined || value === null || value === '')) {
      return null;
    }

    // Convert to string for validation
    const stringValue = String(value);

    // Sanitize input first
    const sanitizedValue = this.sanitizeInput(stringValue);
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
  }

  /**
   * Sanitize input to prevent XSS and injection attacks
   */
  static sanitizeInput(input: string): string {
    if (typeof input !== 'string') {
      return input;
    }

    // Escape HTML characters
    let sanitized = validator.escape(input);
    
    // Remove or escape potentially dangerous characters
    sanitized = sanitized.replace(/[<>]/g, '');
    
    // Trim whitespace
    sanitized = sanitized.trim();
    
    return sanitized;
  }

  /**
   * Validate Solana public key format
   */
  static validateSolanaAddress(address: string): boolean {
    // Solana addresses are base58 encoded and 32-44 characters long
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  }

  /**
   * Validate NFT mint address
   */
  static validateMintAddress(mintAddress: string): boolean {
    return this.validateSolanaAddress(mintAddress);
  }

  /**
   * Validate price format (positive number with max 9 decimals)
   */
  static validatePrice(price: any): boolean {
    const numPrice = Number(price);
    return !isNaN(numPrice) && numPrice >= 0 && numPrice <= 1000000 && 
           /^\d+(\.\d{1,9})?$/.test(String(price));
  }

  private static validateString(fieldName: string, value: string, rule: ValidationRule): ValidationError | null {
    if (rule.minLength && value.length < rule.minLength) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be at least ${rule.minLength} characters`,
        value
      };
    }

    if (rule.maxLength && value.length > rule.maxLength) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be at most ${rule.maxLength} characters`,
        value
      };
    }

    if (rule.pattern && !rule.pattern.test(value)) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} format is invalid`,
        value
      };
    }

    return null;
  }

  private static validateEmail(fieldName: string, value: string, rule: ValidationRule): ValidationError | null {
    if (!validator.isEmail(value)) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be a valid email address`,
        value
      };
    }
    return null;
  }

  private static validateUrl(fieldName: string, value: string, rule: ValidationRule): ValidationError | null {
    if (!validator.isURL(value, { protocols: ['http', 'https'] })) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be a valid URL`,
        value
      };
    }
    return null;
  }

  private static validateUuid(fieldName: string, value: string, rule: ValidationRule): ValidationError | null {
    if (!validator.isUUID(value)) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be a valid UUID`,
        value
      };
    }
    return null;
  }

  private static validateNumeric(fieldName: string, value: any, rule: ValidationRule): ValidationError | null {
    const numValue = Number(value);
    if (isNaN(numValue)) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be a number`,
        value
      };
    }
    return null;
  }

  private static validateAlphanumeric(fieldName: string, value: string, rule: ValidationRule): ValidationError | null {
    if (!validator.isAlphanumeric(value, 'en-US')) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must contain only letters and numbers`,
        value
      };
    }
    return null;
  }

  private static validateLength(fieldName: string, value: string, rule: ValidationRule): ValidationError | null {
    if (rule.minLength && value.length < rule.minLength) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be at least ${rule.minLength} characters`,
        value
      };
    }

    if (rule.maxLength && value.length > rule.maxLength) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} must be at most ${rule.maxLength} characters`,
        value
      };
    }

    return null;
  }

  private static validateCustom(fieldName: string, value: any, rule: ValidationRule): ValidationError | null {
    if (rule.customValidator && !rule.customValidator(value)) {
      return {
        field: fieldName,
        message: rule.errorMessage || `${fieldName} is invalid`,
        value
      };
    }
    return null;
  }
}

/**
 * Fastify plugin for input validation
 */
export const validationPlugin = async (fastify: any) => {
  fastify.decorate('validateInput', (body: any, rules: ValidationRule[]) => {
    return InputValidator.validateBody(body, rules);
  });

  // Add validation hook
  fastify.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    // Skip validation for GET requests and health checks
    if (request.method === 'GET' || request.url === '/health' || request.url === '/metrics') {
      return;
    }

    // Basic sanitization for all POST/PUT requests
    if (request.body && typeof request.body === 'object') {
      sanitizeObject(request.body);
    }
  });
};

/**
 * Recursively sanitize object properties
 */
function sanitizeObject(obj: any): void {
  if (!obj || typeof obj !== 'object') return;

  for (const key in obj) {
    if (typeof obj[key] === 'string') {
      obj[key] = InputValidator.sanitizeInput(obj[key]);
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
}

/**
 * Common validation rules for NFT endpoints
 */
export const NFTValidationRules = {
  mintNFT: [
    { field: 'name', type: 'string' as const, required: true, minLength: 1, maxLength: 100 },
    { field: 'symbol', type: 'string' as const, required: true, minLength: 1, maxLength: 10 },
    { field: 'description', type: 'string' as const, required: false, maxLength: 1000 },
    { field: 'image', type: 'url' as const, required: false },
    { field: 'creator', type: 'custom' as const, required: true, 
      customValidator: InputValidator.validateSolanaAddress },
    { field: 'collection', type: 'string' as const, required: false, maxLength: 50 }
  ],

  createListing: [
    { field: 'mint_address', type: 'custom' as const, required: true,
      customValidator: InputValidator.validateMintAddress },
    { field: 'price', type: 'custom' as const, required: true,
      customValidator: InputValidator.validatePrice },
    { field: 'currency', type: 'string' as const, required: true, pattern: /^(SOL|USDC)$/ },
    { field: 'seller', type: 'custom' as const, required: true,
      customValidator: InputValidator.validateSolanaAddress },
    { field: 'expires_in_days', type: 'numeric' as const, required: false }
  ],

  createBundle: [
    { field: 'name', type: 'string' as const, required: true, minLength: 1, maxLength: 100 },
    { field: 'description', type: 'string' as const, required: false, maxLength: 1000 },
    { field: 'bundle_price', type: 'custom' as const, required: true,
      customValidator: InputValidator.validatePrice },
    { field: 'creator', type: 'custom' as const, required: true,
      customValidator: InputValidator.validateSolanaAddress }
  ],

  updateProfile: [
    { field: 'username', type: 'alphanumeric' as const, required: false, minLength: 3, maxLength: 20 },
    { field: 'twitter_handle', type: 'string' as const, required: false, 
      pattern: /^@?[A-Za-z0-9_]{1,15}$/ }
  ]
};

export default InputValidator;
