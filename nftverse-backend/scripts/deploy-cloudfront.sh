#!/bin/bash

# Terraform Deployment Script for CloudFront CDN
set -e

# Configuration
ENVIRONMENT="${ENVIRONMENT:-prod}"
AWS_REGION="${AWS_REGION:-us-west-2}"
TERRAFORM_DIR="infra"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check if Terraform is installed
    if ! command -v terraform &> /dev/null; then
        error "Terraform is not installed. Please install it first."
    fi
    
    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        error "AWS CLI is not installed. Please install it first."
    fi
    
    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        error "AWS credentials not configured. Please run 'aws configure'."
    fi
    
    # Check if zip is installed (for Lambda function)
    if ! command -v zip &> /dev/null; then
        error "zip utility is not installed. Please install it first."
    fi
    
    log "Prerequisites check passed"
}

# Prepare Lambda function
prepare_lambda() {
    log "Preparing Lambda@Edge function..."
    
    cd "$TERRAFORM_DIR"
    
    # Create Lambda deployment package
    zip -j rate_limit.zip rate_limit.js
    
    if [ ! -f rate_limit.zip ]; then
        error "Failed to create Lambda deployment package"
    fi
    
    log "Lambda function package created"
    cd ..
}

# Initialize Terraform
terraform_init() {
    log "Initializing Terraform..."
    
    cd "$TERRAFORM_DIR"
    
    terraform init
    
    if [ $? -ne 0 ]; then
        error "Terraform initialization failed"
    fi
    
    log "Terraform initialized successfully"
}

# Validate Terraform configuration
terraform_validate() {
    log "Validating Terraform configuration..."
    
    terraform validate
    
    if [ $? -ne 0 ]; then
        error "Terraform validation failed"
    fi
    
    log "Terraform configuration is valid"
}

# Plan Terraform deployment
terraform_plan() {
    log "Planning Terraform deployment..."
    
    terraform plan \
        -var="environment=$ENVIRONMENT" \
        -var="aws_region=$AWS_REGION" \
        -out=tfplan
    
    if [ $? -ne 0 ]; then
        error "Terraform planning failed"
    fi
    
    log "Terraform plan created successfully"
}

# Apply Terraform configuration
terraform_apply() {
    log "Applying Terraform configuration..."
    
    if [ "$AUTO_APPROVE" = "true" ]; then
        terraform apply -auto-approve tfplan
    else
        terraform apply tfplan
    fi
    
    if [ $? -ne 0 ]; then
        error "Terraform apply failed"
    fi
    
    log "Terraform applied successfully"
}

# Show outputs
show_outputs() {
    log "Deployment outputs:"
    
    terraform output
    
    # Save outputs to file for CI/CD
    terraform output -json > terraform-outputs.json
    
    log "Outputs saved to terraform-outputs.json"
}

# Cleanup function
cleanup() {
    log "Cleaning up temporary files..."
    
    if [ -f "$TERRAFORM_DIR/rate_limit.zip" ]; then
        rm -f "$TERRAFORM_DIR/rate_limit.zip"
    fi
    
    if [ -f "$TERRAFORM_DIR/tfplan" ]; then
        rm -f "$TERRAFORM_DIR/tfplan"
    fi
}

# Main deployment function
deploy() {
    log "Starting CloudFront CDN deployment with Terraform..."
    
    check_prerequisites
    prepare_lambda
    terraform_init
    terraform_validate
    terraform_plan
    
    # Show plan summary
    log "Terraform plan summary:"
    terraform show -no-color tfplan | head -50
    
    # Confirm deployment in interactive mode
    if [ "$CI" != "true" ] && [ "$AUTO_APPROVE" != "true" ]; then
        echo
        read -p "Do you want to proceed with the deployment? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log "Deployment cancelled"
            cleanup
            exit 0
        fi
    fi
    
    terraform_apply
    show_outputs
    
    log "CloudFront CDN deployment completed successfully!"
    
    # Show important URLs
    log "Important URLs:"
    API_URL=$(terraform output -raw api_url 2>/dev/null || echo "Not available")
    ASSETS_URL=$(terraform output -raw assets_url 2>/dev/null || echo "Not available")
    CLOUDFRONT_URL=$(terraform output -raw cloudfront_domain_name 2>/dev/null || echo "Not available")
    
    echo "  API URL: $API_URL"
    echo "  Assets URL: $ASSETS_URL"
    echo "  CloudFront URL: https://$CLOUDFRONT_URL"
}

# Handle script interruption
trap cleanup EXIT

# Check command line arguments
case "${1:-deploy}" in
    "init")
        check_prerequisites
        cd "$TERRAFORM_DIR"
        terraform_init
        ;;
    "plan")
        check_prerequisites
        prepare_lambda
        cd "$TERRAFORM_DIR"
        terraform_init
        terraform_validate
        terraform_plan
        ;;
    "apply")
        export AUTO_APPROVE=true
        deploy
        ;;
    "destroy")
        log "Destroying CloudFront CDN infrastructure..."
        cd "$TERRAFORM_DIR"
        terraform init
        terraform destroy -var="environment=$ENVIRONMENT" -var="aws_region=$AWS_REGION"
        ;;
    "output")
        cd "$TERRAFORM_DIR"
        show_outputs
        ;;
    "deploy"|*)
        deploy
        ;;
esac
