variable "aws_region" {
  description = "AWS region for resources"
  type        = string
  default     = "us-west-2"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "prod"
}

variable "domain_name" {
  description = "Base domain name for the application"
  type        = string
  default     = "nftverse.com"
}

variable "api_domain_name" {
  description = "API domain name"
  type        = string
  default     = "api.nftverse.com"
}

variable "project_name" {
  description = "Name of the project"
  type        = string
  default     = "nftverse"
}

variable "tags" {
  description = "Common tags for all resources"
  type        = map(string)
  default = {
    Project     = "NFTVerse"
    ManagedBy   = "Terraform"
    Repository  = "nftverse-backend"
  }
}
