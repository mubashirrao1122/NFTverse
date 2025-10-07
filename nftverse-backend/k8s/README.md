# NFTVerse Backend - AWS EKS Deployment Guide

## Prerequisites

Before deploying to AWS EKS, ensure you have the following tools installed:

- **AWS CLI v2**: [Installation Guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)
- **kubectl**: [Installation Guide](https://kubernetes.io/docs/tasks/tools/)
- **eksctl**: [Installation Guide](https://eksctl.io/installation/)
- **Docker**: [Installation Guide](https://docs.docker.com/get-docker/)
- **Helm**: [Installation Guide](https://helm.sh/docs/intro/install/)

## AWS Configuration

1. **Configure AWS credentials:**
   ```bash
   aws configure
   ```

2. **Set up required environment variables:**
   ```bash
   export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
   export AWS_REGION=us-east-1
   export CLUSTER_NAME=nftverse-cluster
   ```

## Deployment Options

### Option 1: Automated Deployment (Recommended)

Use the provided deployment script for automated setup:

```bash
# Full deployment (creates cluster, deploys app, sets up monitoring)
./k8s/deploy.sh deploy

# Update application only (rebuilds and redeploys)
./k8s/deploy.sh update

# Get service information
./k8s/deploy.sh info

# Cleanup resources
./k8s/deploy.sh cleanup
```

### Option 2: Manual Deployment

If you prefer manual control over each step:

#### Step 1: Create EKS Cluster

```bash
# Create cluster using eksctl
eksctl create cluster -f k8s/cluster-config.yaml

# Update kubeconfig
aws eks update-kubeconfig --region us-east-1 --name nftverse-cluster
```

#### Step 2: Install Required Add-ons

```bash
# AWS Load Balancer Controller
kubectl apply -k "github.com/aws/eks-charts/stable/aws-load-balancer-controller//crds?ref=master"
helm repo add eks https://aws.github.io/eks-charts
helm upgrade --install aws-load-balancer-controller eks/aws-load-balancer-controller \
  -n kube-system \
  --set clusterName=nftverse-cluster \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller

# cert-manager
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml

# metrics-server
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
```

#### Step 3: Build and Push Docker Image to ECR

```bash
# Create ECR repository
aws ecr create-repository --repository-name nftverse/backend --region us-east-1

# Get login token and login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build and tag image
docker build -t nftverse/backend:latest .
docker tag nftverse/backend:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/nftverse/backend:latest

# Push image
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/nftverse/backend:latest
```

#### Step 4: Deploy Application

```bash
# Apply Kubernetes manifests
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/database-deployment.yaml

# Wait for deployments
kubectl wait --for=condition=available --timeout=300s deployment/nftverse-backend -n nftverse
```

## Configuration

### Environment Variables

Update the following secrets in `k8s/backend-deployment.yaml`:

```yaml
stringData:
  MONGODB_URI: "mongodb://mongodb-service:27017/nftverse"
  SOLANA_RPC_URL: "https://api.mainnet-beta.solana.com"
  JWT_SECRET: "your-production-jwt-secret"
  CORS_ORIGIN: "https://your-domain.com"
  AWS_ACCESS_KEY_ID: "your-aws-access-key"
  AWS_SECRET_ACCESS_KEY: "your-aws-secret-key"
  WALLET_PRIVATE_KEY: "your-solana-wallet-private-key"
```

### SSL/TLS Configuration

The deployment includes automatic SSL certificate provisioning using cert-manager and Let's Encrypt:

1. Update the domain in `backend-deployment.yaml`:
   ```yaml
   spec:
     tls:
     - hosts:
       - api.your-domain.com
   ```

2. Ensure your domain's DNS points to the Load Balancer created by the ingress.

## Monitoring and Logging

### Prometheus and Grafana

Access monitoring dashboards:

```bash
# Port forward to Grafana
kubectl port-forward -n monitoring svc/prometheus-grafana 3000:80

# Access at http://localhost:3000
# Username: admin, Password: admin123
```

### CloudWatch Logs

Logs are automatically shipped to CloudWatch under the log group:
`/aws/eks/nftverse-cluster/cluster`

### Application Metrics

Application metrics are exposed on port 9090 and automatically scraped by Prometheus.

## Scaling

### Horizontal Pod Autoscaler (HPA)

The deployment includes HPA configuration that scales based on:
- CPU utilization (target: 70%)
- Memory utilization (target: 80%)
- Min replicas: 3
- Max replicas: 10

### Cluster Autoscaler

Node groups will automatically scale between 2-10 instances based on pod resource requirements.

## Health Checks

The application includes comprehensive health checks:

- **Liveness Probe**: `/health` endpoint
- **Readiness Probe**: `/health` endpoint
- **Startup Probe**: 30-second initial delay

## Security Features

### Pod Security

- Non-root user execution
- Read-only root filesystem
- Dropped capabilities
- Security contexts applied

### Network Security

- Private subnets for worker nodes
- Security groups for traffic control
- TLS termination at ingress
- CORS configuration

### Secrets Management

- Kubernetes secrets for sensitive data
- AWS IAM roles for service accounts
- ECR image scanning enabled

## Troubleshooting

### Common Issues

1. **Pod Stuck in Pending State**
   ```bash
   kubectl describe pod <pod-name> -n nftverse
   ```

2. **Application Not Accessible**
   ```bash
   kubectl get ingress -n nftverse
   kubectl describe ingress nftverse-backend-ingress -n nftverse
   ```

3. **Database Connection Issues**
   ```bash
   kubectl logs deployment/nftverse-backend -n nftverse
   kubectl exec -it deployment/mongodb -n nftverse -- mongo
   ```

### Useful Commands

```bash
# Get all resources in namespace
kubectl get all -n nftverse

# Check pod logs
kubectl logs -f deployment/nftverse-backend -n nftverse

# Get cluster information
kubectl cluster-info

# Check node status
kubectl get nodes -o wide

# Check resource usage
kubectl top nodes
kubectl top pods -n nftverse
```

## Cost Optimization

### Instance Types

- **Development**: Use `t3.small` instances
- **Production**: Use `t3.medium` or `c5.large` instances
- **High Traffic**: Use `c5.xlarge` or higher

### Storage

- Use `gp3` EBS volumes for better performance/cost ratio
- Implement lifecycle policies for log retention
- Consider using EFS for shared storage needs

### Networking

- Use single NAT gateway for cost savings (non-production)
- Enable VPC endpoints for AWS services to reduce data transfer costs

## Backup Strategy

### Database Backups

```bash
# Create MongoDB backup job
kubectl create job --from=cronjob/mongodb-backup mongodb-backup-manual -n nftverse
```

### Persistent Volume Snapshots

```bash
# Create EBS snapshot
aws ec2 create-snapshot --volume-id <volume-id> --description "nftverse-backup-$(date +%Y-%m-%d)"
```

## CI/CD Integration

### GitHub Actions

Example workflow for automated deployments:

```yaml
name: Deploy to EKS
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v2
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-east-1
    - name: Deploy to EKS
      run: ./k8s/deploy.sh update
```

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review pod logs and events
3. Consult AWS EKS documentation
4. Open an issue in the project repository
