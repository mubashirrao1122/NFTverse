# NFTVerse Backend CI/CD Documentation

This document describes the CI/CD pipeline setup for the NFTVerse backend application, including GitHub Actions workflows, EKS deployment, and CloudFront CDN configuration.

## 🏗️ Infrastructure Overview

### Components
- **GitHub Actions**: Automated CI/CD pipeline
- **Amazon EKS**: Kubernetes cluster for container orchestration
- **Amazon ECR**: Container image registry
- **CloudFront CDN**: Content delivery network with edge caching
- **AWS WAF**: Web application firewall for security
- **Lambda@Edge**: Request processing at edge locations
- **Terraform**: Infrastructure as Code for CloudFront setup

## 🚀 CI/CD Pipeline

### Workflow Structure

#### 1. Main CI/CD Pipeline (`.github/workflows/ci.yml`)
```yaml
Triggers: Push to main/develop, Pull requests to main
Jobs:
  - lint: ESLint and TypeScript compilation
  - test: Unit and integration tests with MongoDB/Redis
  - security: Security audits and vulnerability scanning
  - build-and-push: Docker image build and push to ECR
  - deploy-staging: Deploy to staging environment (develop branch)
  - deploy-production: Deploy to production environment (main branch)
  - cleanup: Clean up old ECR images
```

#### 2. Infrastructure Pipeline (`.github/workflows/infrastructure.yml`)
```yaml
Triggers: Changes to infra/ directory, Manual workflow dispatch
Jobs:
  - terraform: Deploy/destroy CloudFront infrastructure
```

### Environment Variables

Required secrets in GitHub:
```
AWS_ACCESS_KEY_ID: AWS access key for deployment
AWS_SECRET_ACCESS_KEY: AWS secret key for deployment
SNYK_TOKEN: Snyk security scanning token
SLACK_WEBHOOK_URL: Slack notifications webhook
```

Environment-specific variables:
```
MONGODB_URI: MongoDB connection string
SOLANA_RPC_URL: Solana RPC endpoint
REDIS_URL: Redis connection string
JWT_SECRET: JWT signing secret
```

## 🎯 EKS Deployment

### Prerequisites
- AWS CLI configured with appropriate permissions
- kubectl installed and configured
- EKS cluster created and accessible
- ECR repository created

### Deployment Script
```bash
# Make deployment script executable
chmod +x scripts/deploy-eks.sh

# Deploy to production
./scripts/deploy-eks.sh

# Deploy with specific configuration
CLUSTER_NAME=my-cluster NAMESPACE=staging ./scripts/deploy-eks.sh
```

### Kubernetes Resources
The deployment creates:
- **Deployment**: NFTVerse backend application pods
- **Service**: ClusterIP service for internal communication
- **Ingress**: External access with SSL termination
- **Secret**: Application secrets and credentials
- **ConfigMap**: Application configuration

### Environment Variables for Deployment
```bash
export EKS_CLUSTER_NAME="nftverse-cluster"
export AWS_REGION="us-west-2"
export KUBERNETES_NAMESPACE="production"
export IMAGE_TAG="latest"
```

## 🌐 CloudFront CDN Setup

### Infrastructure Components
```
CloudFront Distribution:
├── Origins:
│   ├── API Origin (EKS Load Balancer)
│   └── Assets Origin (S3 Bucket)
├── Behaviors:
│   ├── Default: API requests (no cache)
│   ├── /graphql: GraphQL endpoint (no cache)
│   ├── /nfts/*/metadata: NFT metadata (24h cache)
│   ├── /assets/*: Static assets (1 year cache)
│   ├── /health: Health checks (no cache)
│   └── /metrics: Metrics endpoint (no cache)
├── Security:
│   ├── SSL Certificate (ACM)
│   ├── WAF Web ACL
│   └── Lambda@Edge Rate Limiting
└── Monitoring:
    ├── CloudWatch Alarms
    └── SNS Notifications
```

### Terraform Deployment
```bash
# Initialize Terraform
./scripts/deploy-cloudfront.sh init

# Plan deployment
./scripts/deploy-cloudfront.sh plan

# Deploy infrastructure
./scripts/deploy-cloudfront.sh deploy

# Destroy infrastructure
./scripts/deploy-cloudfront.sh destroy
```

### Cache Behaviors
| Path Pattern | Cache Duration | Purpose |
|-------------|----------------|---------|
| Default | No cache | API requests |
| `/graphql` | No cache | GraphQL queries |
| `/nfts/*/metadata` | 24 hours | NFT metadata |
| `/assets/*` | 1 year | Static assets |
| `/health` | No cache | Health checks |
| `/metrics` | No cache | Monitoring |

## 🔒 Security Features

### Rate Limiting
- **CloudFront**: 2000 requests/minute per IP
- **Lambda@Edge**: 100 requests/minute for regular users, 10 for bots
- **Application**: 100 requests/minute via fastify-rate-limit

### WAF Protection
- Known bad inputs rule set
- SQL injection protection
- Geographic restrictions (configurable)
- Rate-based blocking

### Security Headers
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
```

## 📊 Monitoring & Alerting

### CloudWatch Metrics
- CloudFront 4XX/5XX error rates
- Request count and origin latency
- Cache hit ratios
- WAF blocked requests

### Alarms
- **4XX Error Rate**: Threshold 5%, Period 5 minutes
- **5XX Error Rate**: Threshold 1%, Period 5 minutes
- **Origin Latency**: Threshold 30 seconds

### Notifications
- Slack integration for deployment status
- SNS topics for infrastructure alerts
- Email notifications for critical issues

## 🛠️ Local Development

### Testing the Pipeline Locally
```bash
# Install act for local GitHub Actions testing
curl https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash

# Run lint job locally
act -j lint

# Run tests locally with services
docker-compose up -d mongodb redis
npm run test
docker-compose down
```

### Manual Deployment Steps
```bash
# 1. Build and tag image
docker build -t nftverse-backend:latest .

# 2. Push to ECR
aws ecr get-login-password --region us-west-2 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-west-2.amazonaws.com
docker tag nftverse-backend:latest <account>.dkr.ecr.us-west-2.amazonaws.com/nftverse-backend:latest
docker push <account>.dkr.ecr.us-west-2.amazonaws.com/nftverse-backend:latest

# 3. Deploy to EKS
./scripts/deploy-eks.sh

# 4. Deploy CloudFront (if needed)
./scripts/deploy-cloudfront.sh
```

## 🐛 Troubleshooting

### Common Issues

#### Deployment Fails
```bash
# Check cluster connectivity
kubectl cluster-info

# Check pod status
kubectl get pods -n production

# Check pod logs
kubectl logs -f deployment/nftverse-backend -n production
```

#### CloudFront Issues
```bash
# Check distribution status
aws cloudfront get-distribution --id <distribution-id>

# Invalidate cache
aws cloudfront create-invalidation --distribution-id <distribution-id> --paths "/*"
```

#### Lambda@Edge Issues
```bash
# Check function logs (in us-east-1)
aws logs describe-log-groups --log-group-name-prefix "/aws/lambda/nftverse-rate-limit" --region us-east-1
```

### Health Checks
```bash
# Test API health
curl https://api.nftverse.com/health

# Test metrics endpoint
curl https://api.nftverse.com/metrics

# Test GraphQL endpoint
curl -X POST https://api.nftverse.com/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "{ __schema { types { name } } }"}'
```

## 📈 Performance Optimization

### Caching Strategy
- **Static Assets**: Long-term caching (1 year)
- **NFT Metadata**: Medium-term caching (24 hours)
- **API Responses**: No caching for dynamic data
- **Health/Metrics**: No caching for monitoring

### Cost Optimization
- ECR image cleanup (keep latest 10 images)
- CloudFront PriceClass_All for global coverage
- S3 lifecycle policies for log retention
- Lambda@Edge timeout optimization (5 seconds)

## 🔄 Rollback Procedures

### Application Rollback
```bash
# Rollback to previous deployment
kubectl rollout undo deployment/nftverse-backend -n production

# Rollback to specific revision
kubectl rollout undo deployment/nftverse-backend --to-revision=2 -n production
```

### Infrastructure Rollback
```bash
# Revert Terraform changes
git revert <commit-hash>
./scripts/deploy-cloudfront.sh deploy
```

## 📝 Best Practices

### Development
- Always test changes in staging environment first
- Use feature flags for gradual rollouts
- Monitor deployment metrics during and after deployment
- Keep infrastructure changes in version control

### Security
- Rotate secrets regularly
- Monitor security alerts and update dependencies
- Review WAF logs for attack patterns
- Test disaster recovery procedures

### Operations
- Set up proper monitoring and alerting
- Document all manual procedures
- Automate repetitive tasks
- Maintain runbooks for common issues
