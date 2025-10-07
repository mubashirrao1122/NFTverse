terraform {
  required_version = ">= 1.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.1"
    }
  }

  # Backend configuration for state management
  backend "s3" {
    bucket         = "nftverse-terraform-state"
    key            = "cloudfront/terraform.tfstate"
    region         = "us-west-2"
    encrypt        = true
    dynamodb_table = "nftverse-terraform-locks"
  }
}

# Default AWS provider
provider "aws" {
  region = var.aws_region

  default_tags {
    tags = merge(var.tags, {
      Environment = var.environment
    })
  }
}

# AWS provider for us-east-1 (required for CloudFront resources)
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = merge(var.tags, {
      Environment = var.environment
    })
  }
}
