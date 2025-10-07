#!/bin/bash

# NFTVerse Backend - AWS EKS Deployment Script
# This script automates the deployment of NFTVerse backend to AWS EKS

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
CLUSTER_NAME="nftverse-cluster"
REGION="us-east-1"
NAMESPACE="nftverse"
IMAGE_TAG=${1:-"latest"}
ECR_REPOSITORY="nftverse/backend"

echo -e "${BLUE}=== NFTVerse Backend AWS EKS Deployment ===${NC}"

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    commands=("kubectl" "eksctl" "aws" "docker")
    for cmd in "${commands[@]}"; do
        if ! command -v $cmd &> /dev/null; then
            print_error "$cmd is not installed or not in PATH"
            exit 1
        fi
    done
    
    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        print_error "AWS credentials not configured"
        exit 1
    fi
    
    print_status "Prerequisites check passed"
}

# Create EKS cluster
create_cluster() {
    print_status "Creating EKS cluster..."
    
    if eksctl get cluster --name $CLUSTER_NAME --region $REGION &> /dev/null; then
        print_warning "Cluster $CLUSTER_NAME already exists"
    else
        print_status "Creating new EKS cluster $CLUSTER_NAME..."
        eksctl create cluster -f k8s/cluster-config.yaml
        print_status "Cluster created successfully"
    fi
    
    # Update kubeconfig
    aws eks update-kubeconfig --region $REGION --name $CLUSTER_NAME
    print_status "Kubeconfig updated"
}

# Install required add-ons
install_addons() {
    print_status "Installing EKS add-ons..."
    
    # Install AWS Load Balancer Controller
    print_status "Installing AWS Load Balancer Controller..."
    kubectl apply -k "github.com/aws/eks-charts/stable/aws-load-balancer-controller//crds?ref=master"
    
    helm repo add eks https://aws.github.io/eks-charts
    helm repo update
    
    helm upgrade --install aws-load-balancer-controller eks/aws-load-balancer-controller \
        -n kube-system \
        --set clusterName=$CLUSTER_NAME \
        --set serviceAccount.create=false \
        --set serviceAccount.name=aws-load-balancer-controller
    
    # Install cert-manager
    print_status "Installing cert-manager..."
    kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
    
    # Install metrics-server
    print_status "Installing metrics-server..."
    kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
    
    # Install Cluster Autoscaler
    print_status "Installing Cluster Autoscaler..."
    kubectl apply -f https://raw.githubusercontent.com/kubernetes/autoscaler/master/cluster-autoscaler/cloudprovider/aws/examples/cluster-autoscaler-autodiscover.yaml
    kubectl patch deployment cluster-autoscaler -n kube-system -p '{"spec":{"template":{"metadata":{"annotations":{"cluster-autoscaler.kubernetes.io/safe-to-evict":"false"}}}}}'
    kubectl patch deployment cluster-autoscaler -n kube-system -p "{\"spec\":{\"template\":{\"spec\":{\"containers\":[{\"name\":\"cluster-autoscaler\",\"command\":[\"./cluster-autoscaler\",\"--v=4\",\"--stderrthreshold=info\",\"--cloud-provider=aws\",\"--skip-nodes-with-local-storage=false\",\"--expander=least-waste\",\"--node-group-auto-discovery=asg:tag=k8s.io/cluster-autoscaler/enabled,k8s.io/cluster-autoscaler/$CLUSTER_NAME\"]}]}}}}"
    
    print_status "Add-ons installed successfully"
}

# Build and push Docker image to ECR
build_and_push_image() {
    print_status "Building and pushing Docker image..."
    
    # Get AWS account ID
    AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    ECR_URI="$AWS_ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$ECR_REPOSITORY"
    
    # Create ECR repository if it doesn't exist
    aws ecr describe-repositories --repository-names $ECR_REPOSITORY --region $REGION || \
    aws ecr create-repository --repository-name $ECR_REPOSITORY --region $REGION
    
    # Login to ECR
    aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ECR_URI
    
    # Build and tag image
    docker build -t $ECR_REPOSITORY:$IMAGE_TAG .
    docker tag $ECR_REPOSITORY:$IMAGE_TAG $ECR_URI:$IMAGE_TAG
    docker tag $ECR_REPOSITORY:$IMAGE_TAG $ECR_URI:latest
    
    # Push image
    docker push $ECR_URI:$IMAGE_TAG
    docker push $ECR_URI:latest
    
    print_status "Image pushed to ECR: $ECR_URI:$IMAGE_TAG"
    
    # Update deployment manifest with ECR image
    sed -i "s|nftverse/backend:latest|$ECR_URI:$IMAGE_TAG|g" k8s/backend-deployment.yaml
}

# Deploy application
deploy_application() {
    print_status "Deploying NFTVerse backend to EKS..."
    
    # Apply Kubernetes manifests
    kubectl apply -f k8s/backend-deployment.yaml
    kubectl apply -f k8s/database-deployment.yaml
    
    print_status "Waiting for deployments to be ready..."
    kubectl wait --for=condition=available --timeout=300s deployment/nftverse-backend -n $NAMESPACE
    kubectl wait --for=condition=available --timeout=300s deployment/mongodb -n $NAMESPACE
    kubectl wait --for=condition=available --timeout=300s deployment/redis -n $NAMESPACE
    
    print_status "Application deployed successfully"
}

# Setup monitoring and logging
setup_monitoring() {
    print_status "Setting up monitoring and logging..."
    
    # Install Prometheus and Grafana
    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
    helm repo add grafana https://grafana.github.io/helm-charts
    helm repo update
    
    kubectl create namespace monitoring || true
    
    helm upgrade --install prometheus prometheus-community/kube-prometheus-stack \
        --namespace monitoring \
        --set grafana.adminPassword=admin123 \
        --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false \
        --set prometheus.prometheusSpec.podMonitorSelectorNilUsesHelmValues=false
    
    # Install Fluent Bit for logging
    helm repo add fluent https://fluent.github.io/helm-charts
    helm upgrade --install fluent-bit fluent/fluent-bit \
        --namespace kube-system \
        --set cloudWatch.enabled=true \
        --set cloudWatch.region=$REGION \
        --set cloudWatch.logGroupName="/aws/eks/$CLUSTER_NAME/cluster"
    
    print_status "Monitoring and logging setup complete"
}

# Get service information
get_service_info() {
    print_status "Getting service information..."
    
    echo -e "\n${BLUE}=== Cluster Information ===${NC}"
    kubectl cluster-info
    
    echo -e "\n${BLUE}=== Namespaces ===${NC}"
    kubectl get namespaces
    
    echo -e "\n${BLUE}=== Deployments in $NAMESPACE ===${NC}"
    kubectl get deployments -n $NAMESPACE
    
    echo -e "\n${BLUE}=== Services in $NAMESPACE ===${NC}"
    kubectl get services -n $NAMESPACE
    
    echo -e "\n${BLUE}=== Ingress in $NAMESPACE ===${NC}"
    kubectl get ingress -n $NAMESPACE
    
    echo -e "\n${BLUE}=== Pod Status in $NAMESPACE ===${NC}"
    kubectl get pods -n $NAMESPACE -o wide
    
    # Get Load Balancer URL
    print_status "Waiting for Load Balancer to be ready..."
    kubectl wait --for=condition=ready --timeout=300s ingress/nftverse-backend-ingress -n $NAMESPACE
    
    LOAD_BALANCER_URL=$(kubectl get ingress nftverse-backend-ingress -n $NAMESPACE -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
    if [ ! -z "$LOAD_BALANCER_URL" ]; then
        echo -e "\n${GREEN}=== NFTVerse Backend is accessible at: https://$LOAD_BALANCER_URL ===${NC}"
    fi
}

# Cleanup function
cleanup() {
    print_warning "Cleaning up resources..."
    
    read -p "Are you sure you want to delete the EKS cluster? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        eksctl delete cluster --name $CLUSTER_NAME --region $REGION
        print_status "Cluster deleted successfully"
    fi
}

# Main execution
main() {
    case "${1:-deploy}" in
        "deploy")
            check_prerequisites
            create_cluster
            install_addons
            build_and_push_image
            deploy_application
            setup_monitoring
            get_service_info
            ;;
        "update")
            check_prerequisites
            build_and_push_image
            deploy_application
            get_service_info
            ;;
        "info")
            get_service_info
            ;;
        "cleanup")
            cleanup
            ;;
        *)
            echo "Usage: $0 {deploy|update|info|cleanup}"
            echo "  deploy  - Full deployment (default)"
            echo "  update  - Update application only"
            echo "  info    - Get service information"
            echo "  cleanup - Delete EKS cluster"
            exit 1
            ;;
    esac
}

# Run main function with all arguments
main "$@"
