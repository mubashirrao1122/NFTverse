'use strict';

const AWS = require('aws-sdk');

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 60; // 1 minute window
const RATE_LIMIT_REQUESTS = 100; // Max requests per window
const BLOCKED_IPS = new Set(); // In-memory blocked IPs (consider using ElastiCache for production)

exports.handler = async (event, context) => {
    const request = event.Records[0].cf.request;
    const clientIP = request.clientIp;
    const headers = request.headers;
    
    try {
        // Skip rate limiting for health checks and monitoring
        if (request.uri === '/health' || request.uri === '/metrics') {
            return request;
        }
        
        // Check if IP is in blocked list
        if (BLOCKED_IPS.has(clientIP)) {
            return {
                status: '429',
                statusDescription: 'Too Many Requests',
                headers: {
                    'content-type': [{
                        key: 'Content-Type',
                        value: 'application/json'
                    }],
                    'cache-control': [{
                        key: 'Cache-Control',
                        value: 'no-cache, no-store, must-revalidate'
                    }],
                    'retry-after': [{
                        key: 'Retry-After',
                        value: '60'
                    }]
                },
                body: JSON.stringify({
                    error: 'Rate limit exceeded',
                    message: 'Too many requests from this IP address'
                })
            };
        }
        
        // Check for suspicious patterns
        const userAgent = headers['user-agent'] ? headers['user-agent'][0].value : '';
        const suspiciousPatterns = [
            /bot/i,
            /crawler/i,
            /spider/i,
            /scraper/i,
            /curl/i,
            /wget/i,
            /python/i,
            /scanner/i
        ];
        
        // Allow legitimate bots but rate limit them more aggressively
        const isBot = suspiciousPatterns.some(pattern => pattern.test(userAgent));
        const requestLimit = isBot ? 10 : RATE_LIMIT_REQUESTS;
        
        // Implement basic rate limiting logic
        // In production, use ElastiCache or DynamoDB for distributed rate limiting
        const currentTime = Math.floor(Date.now() / 1000);
        const windowStart = currentTime - RATE_LIMIT_WINDOW;
        
        // Simple in-memory rate limiting (not suitable for production)
        if (!global.rateLimitStore) {
            global.rateLimitStore = new Map();
        }
        
        const requestHistory = global.rateLimitStore.get(clientIP) || [];
        
        // Clean old requests outside the window
        const recentRequests = requestHistory.filter(timestamp => timestamp > windowStart);
        
        if (recentRequests.length >= requestLimit) {
            // Block IP temporarily
            BLOCKED_IPS.add(clientIP);
            setTimeout(() => BLOCKED_IPS.delete(clientIP), 300000); // Unblock after 5 minutes
            
            return {
                status: '429',
                statusDescription: 'Too Many Requests',
                headers: {
                    'content-type': [{
                        key: 'Content-Type',
                        value: 'application/json'
                    }],
                    'cache-control': [{
                        key: 'Cache-Control',
                        value: 'no-cache, no-store, must-revalidate'
                    }],
                    'retry-after': [{
                        key: 'Retry-After',
                        value: '60'
                    }],
                    'x-ratelimit-limit': [{
                        key: 'X-RateLimit-Limit',
                        value: requestLimit.toString()
                    }],
                    'x-ratelimit-remaining': [{
                        key: 'X-RateLimit-Remaining',
                        value: '0'
                    }],
                    'x-ratelimit-reset': [{
                        key: 'X-RateLimit-Reset',
                        value: (currentTime + RATE_LIMIT_WINDOW).toString()
                    }]
                },
                body: JSON.stringify({
                    error: 'Rate limit exceeded',
                    message: `Maximum ${requestLimit} requests per minute exceeded`,
                    retryAfter: 60
                })
            };
        }
        
        // Add current request to history
        recentRequests.push(currentTime);
        global.rateLimitStore.set(clientIP, recentRequests);
        
        // Add rate limit headers to response
        request.headers['x-ratelimit-limit'] = [{
            key: 'X-RateLimit-Limit',
            value: requestLimit.toString()
        }];
        request.headers['x-ratelimit-remaining'] = [{
            key: 'X-RateLimit-Remaining',
            value: (requestLimit - recentRequests.length).toString()
        }];
        request.headers['x-ratelimit-reset'] = [{
            key: 'X-RateLimit-Reset',
            value: (currentTime + RATE_LIMIT_WINDOW).toString()
        }];
        
        // Security headers
        request.headers['x-content-type-options'] = [{
            key: 'X-Content-Type-Options',
            value: 'nosniff'
        }];
        request.headers['x-frame-options'] = [{
            key: 'X-Frame-Options',
            value: 'DENY'
        }];
        request.headers['x-xss-protection'] = [{
            key: 'X-XSS-Protection',
            value: '1; mode=block'
        }];
        
        // CORS headers for API requests
        if (request.method === 'OPTIONS') {
            return {
                status: '200',
                statusDescription: 'OK',
                headers: {
                    'access-control-allow-origin': [{
                        key: 'Access-Control-Allow-Origin',
                        value: '*'
                    }],
                    'access-control-allow-methods': [{
                        key: 'Access-Control-Allow-Methods',
                        value: 'GET, POST, PUT, DELETE, OPTIONS'
                    }],
                    'access-control-allow-headers': [{
                        key: 'Access-Control-Allow-Headers',
                        value: 'Content-Type, Authorization, X-Requested-With'
                    }],
                    'access-control-max-age': [{
                        key: 'Access-Control-Max-Age',
                        value: '86400'
                    }],
                    'cache-control': [{
                        key: 'Cache-Control',
                        value: 'max-age=86400'
                    }]
                }
            };
        }
        
        return request;
        
    } catch (error) {
        console.error('Lambda@Edge error:', error);
        
        // Return original request on error to avoid blocking legitimate traffic
        return request;
    }
};
