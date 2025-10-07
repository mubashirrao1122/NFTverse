#!/bin/bash

# NFTVerse Backend Deployment Script for EKS
set -e

# Configuration
CLUSTER_NAME="${EKS_CLUSTER_NAME:-nftverse-cluster}"
REGION="${AWS_REGION:-us-west-2}"
NAMESPACE="${KUBERNETES_NAMESPACE:-production}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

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
    
    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        error "AWS CLI is not installed. Please install it first."
    fi
    
    # Check if kubectl is installed
    if ! command -v kubectl &> /dev/null; then
        error "kubectl is not installed. Please install it first."
    fi
    
    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        error "AWS credentials not configured. Please run 'aws configure'."
    fi
    
    log "Prerequisites check passed"
}

# Update kubeconfig
update_kubeconfig() {
    log "Updating kubeconfig for cluster: $CLUSTER_NAME in region: $REGION"
    
    aws eks update-kubeconfig --region "$REGION" --name "$CLUSTER_NAME"
    
    if [ $? -ne 0 ]; then
        error "Failed to update kubeconfig. Please check cluster name and region."
    fi
    
    log "Kubeconfig updated successfully"
}

# Create namespace if it doesn't exist
create_namespace() {
    log "Creating namespace: $NAMESPACE"
    
    kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -
    
    log "Namespace $NAMESPACE is ready"
}

# Apply secrets
apply_secrets() {
    log "Applying Kubernetes secrets..."
    
    # Check if secrets exist
    if kubectl get secret nftverse-secrets -n "$NAMESPACE" &> /dev/null; then
        warn "Secret 'nftverse-secrets' already exists. Skipping creation."
    else
        # Create secrets from environment variables or prompt for input
        kubectl create secret generic nftverse-secrets \
            --from-literal=mongodb-uri="${MONGODB_URI:-mongodb://localhost:27017/nftverse}" \
            --from-literal=solana-rpc-url="${SOLANA_RPC_URL:-https://api.mainnet-beta.solana.com}" \
            --from-literal=redis-url="${REDIS_URL:-redis://localhost:6379}" \
            --from-literal=jwt-secret="${JWT_SECRET:-$(openssl rand -base64 32)}" \
            -n "$NAMESPACE"
        
        log "Secrets created successfully"
    fi
}

# Update image tag in deployment
update_image_tag() {
    log "Updating image tag to: $IMAGE_TAG"
    
    # Create a temporary file with updated image tag
    sed "s|nftverse-backend:latest|nftverse-backend:$IMAGE_TAG|g" k8s/backend.yaml > /tmp/backend-deploy.yaml
    
    log "Image tag updated in deployment manifest"
}

# Apply Kubernetes manifests
apply_manifests() {
    log "Applying Kubernetes manifests..."
    
    kubectl apply -f /tmp/backend-deploy.yaml -n "$NAMESPACE"
    
    if [ $? -ne 0 ]; then
        error "Failed to apply Kubernetes manifests"
    fi
    
    log "Manifests applied successfully"
}

# Wait for deployment to be ready
wait_for_deployment() {
    log "Waiting for deployment to be ready..."
    
    kubectl rollout status deployment/nftverse-backend -n "$NAMESPACE" --timeout=600s
    
    if [ $? -ne 0 ]; then
        error "Deployment failed or timed out"
    fi
    
    log "Deployment is ready"
}

# Verify deployment
verify_deployment() {
    log "Verifying deployment..."
    
    # Get pod status
    kubectl get pods -n "$NAMESPACE" -l app=nftverse-backend
    
    # Get service status
    kubectl get service -n "$NAMESPACE" nftverse-backend-service
    
    # Test health endpoint
    log "Testing health endpoint..."
    
    # Port forward to test locally
    kubectl port-forward service/nftverse-backend-service 8080:80 -n "$NAMESPACE" &
    PORT_FORWARD_PID=$!
    
    sleep 5
    
    # Test health endpoint
    if curl -f http://localhost:8080/health &> /dev/null; then
        log "Health check passed"
    else
        warn "Health check failed, but deployment may still be starting"
    fi
    
    # Test metrics endpoint
    if curl -f http://localhost:8080/metrics &> /dev/null; then
        log "Metrics endpoint is accessible"
    else
        warn "Metrics endpoint not accessible"
    fi
    
    # Clean up port forward
    kill $PORT_FORWARD_PID 2>/dev/null || true
    
    log "Deployment verification completed"
}

# Cleanup function
cleanup() {
    log "Cleaning up temporary files..."
    rm -f /tmp/backend-deploy.yaml
    
    # Kill any remaining port forwarding
    pkill -f "kubectl port-forward" 2>/dev/null || true
}

# Main deployment function
deploy() {
    log "Starting NFTVerse Backend deployment to EKS..."
    
    check_prerequisites
    update_kubeconfig
    create_namespace
    apply_secrets
    update_image_tag
    apply_manifests
    wait_for_deployment
    verify_deployment
    
    log "Deployment completed successfully!"
    log "Application is running in namespace: $NAMESPACE"
    
    # Show service information
    log "Service information:"
    kubectl get service nftverse-backend-service -n "$NAMESPACE" -o wide
    
    # Show ingress information if available
    if kubectl get ingress nftverse-backend-ingress -n "$NAMESPACE" &> /dev/null; then
        log "Ingress information:"
        kubectl get ingress nftverse-backend-ingress -n "$NAMESPACE"
    fi
}

# Handle script interruption
trap cleanup EXIT

# Check if running in CI/CD or local environment
if [ "$CI" = "true" ]; then
    log "Running in CI/CD environment"
    export NAMESPACE="${KUBERNETES_NAMESPACE:-production}"
else
    log "Running in local environment"
    
    # Prompt for confirmation in local environment
    read -p "Are you sure you want to deploy to $NAMESPACE namespace? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log "Deployment cancelled"
        exit 0
    fi
fi

# Execute deployment
deploy
