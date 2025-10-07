# CloudFront distribution for NFTVerse API
resource "aws_cloudfront_distribution" "nftverse_api" {
  origin {
    domain_name = var.api_domain_name
    origin_id   = "nftverse-api-origin"
    
    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
    
    origin_shield {
      enabled              = true
      origin_shield_region = var.aws_region
    }
  }

  # Additional origin for static assets (S3 bucket)
  origin {
    domain_name = aws_s3_bucket.nftverse_assets.bucket_regional_domain_name
    origin_id   = "nftverse-assets-origin"
    
    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.nftverse_oai.cloudfront_access_identity_path
    }
  }

  enabled         = true
  is_ipv6_enabled = true
  comment         = "NFTVerse API and Assets CDN"
  
  aliases = [
    var.api_domain_name,
    "assets.${var.domain_name}"
  ]

  # API Cache behavior
  default_cache_behavior {
    allowed_methods  = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods   = ["GET", "HEAD", "OPTIONS"]
    target_origin_id = "nftverse-api-origin"

    forwarded_values {
      query_string = true
      headers      = ["Authorization", "Content-Type", "Origin", "Accept"]
      
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 0
    max_ttl                = 0
    compress               = true

    # Lambda@Edge function for API rate limiting
    lambda_function_association {
      event_type   = "viewer-request"
      lambda_arn   = aws_lambda_function.rate_limit.qualified_arn
      include_body = false
    }
  }

  # GraphQL endpoint cache behavior
  ordered_cache_behavior {
    path_pattern     = "/graphql"
    allowed_methods  = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods   = ["GET", "HEAD", "OPTIONS"]
    target_origin_id = "nftverse-api-origin"

    forwarded_values {
      query_string = true
      headers      = ["Authorization", "Content-Type", "Origin", "Accept"]
      
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 0
    max_ttl                = 0
    compress               = true
  }

  # NFT metadata cache behavior (longer cache)
  ordered_cache_behavior {
    path_pattern     = "/nfts/*/metadata"
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "nftverse-api-origin"

    forwarded_values {
      query_string = false
      headers      = ["Origin", "Accept"]
      
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 3600   # 1 hour
    default_ttl            = 86400  # 24 hours
    max_ttl                = 604800 # 7 days
    compress               = true
  }

  # Static assets cache behavior
  ordered_cache_behavior {
    path_pattern     = "/assets/*"
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "nftverse-assets-origin"

    forwarded_values {
      query_string = false
      headers      = ["Origin", "Access-Control-Request-Headers", "Access-Control-Request-Method"]
      
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 31536000 # 1 year
    default_ttl            = 31536000 # 1 year
    max_ttl                = 31536000 # 1 year
    compress               = true
  }

  # Health check cache behavior (no cache)
  ordered_cache_behavior {
    path_pattern     = "/health"
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "nftverse-api-origin"

    forwarded_values {
      query_string = false
      
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 0
    max_ttl                = 0
    compress               = false
  }

  # Metrics endpoint cache behavior (no cache)
  ordered_cache_behavior {
    path_pattern     = "/metrics"
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "nftverse-api-origin"

    forwarded_values {
      query_string = false
      
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 0
    max_ttl                = 0
    compress               = false
  }

  price_class = "PriceClass_All"

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn            = aws_acm_certificate.nftverse_cert.arn
    ssl_support_method             = "sni-only"
    minimum_protocol_version       = "TLSv1.2_2021"
    cloudfront_default_certificate = false
  }

  web_acl_id = aws_wafv2_web_acl.nftverse_waf.arn

  custom_error_response {
    error_code         = 404
    response_code      = 404
    response_page_path = "/error.html"
  }

  custom_error_response {
    error_code         = 500
    response_code      = 500
    response_page_path = "/error.html"
  }

  tags = {
    Name        = "NFTVerse API CDN"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

# S3 bucket for static assets
resource "aws_s3_bucket" "nftverse_assets" {
  bucket = "nftverse-assets-${var.environment}-${random_id.bucket_suffix.hex}"

  tags = {
    Name        = "NFTVerse Assets"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

resource "aws_s3_bucket_public_access_block" "nftverse_assets" {
  bucket = aws_s3_bucket.nftverse_assets.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "nftverse_assets" {
  bucket = aws_s3_bucket.nftverse_assets.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_versioning" "nftverse_assets" {
  bucket = aws_s3_bucket.nftverse_assets.id
  
  versioning_configuration {
    status = "Enabled"
  }
}

# CloudFront Origin Access Identity
resource "aws_cloudfront_origin_access_identity" "nftverse_oai" {
  comment = "OAI for NFTVerse assets bucket"
}

# S3 bucket policy for CloudFront
resource "aws_s3_bucket_policy" "nftverse_assets" {
  bucket = aws_s3_bucket.nftverse_assets.id

  policy = jsonencode({
    Version = "2012-10-17"
    Id      = "PolicyForCloudFrontPrivateContent"
    Statement = [
      {
        Sid    = "AllowCloudFrontAccess"
        Effect = "Allow"
        Principal = {
          AWS = aws_cloudfront_origin_access_identity.nftverse_oai.iam_arn
        }
        Action   = "s3:GetObject"
        Resource = "${aws_s3_bucket.nftverse_assets.arn}/*"
      }
    ]
  })
}

# ACM Certificate for CloudFront
resource "aws_acm_certificate" "nftverse_cert" {
  provider          = aws.us_east_1  # CloudFront requires certs in us-east-1
  domain_name       = var.domain_name
  validation_method = "DNS"

  subject_alternative_names = [
    "*.${var.domain_name}",
    var.api_domain_name,
    "assets.${var.domain_name}"
  ]

  lifecycle {
    create_before_destroy = true
  }

  tags = {
    Name        = "NFTVerse SSL Certificate"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

# Route53 records for certificate validation
resource "aws_route53_record" "nftverse_cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.nftverse_cert.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      record = dvo.resource_record_value
      type   = dvo.resource_record_type
    }
  }

  allow_overwrite = true
  name            = each.value.name
  records         = [each.value.record]
  ttl             = 60
  type            = each.value.type
  zone_id         = data.aws_route53_zone.main.zone_id
}

# ACM Certificate validation
resource "aws_acm_certificate_validation" "nftverse_cert" {
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.nftverse_cert.arn
  validation_record_fqdns = [for record in aws_route53_record.nftverse_cert_validation : record.fqdn]

  timeouts {
    create = "5m"
  }
}

# Route53 A record for API domain
resource "aws_route53_record" "api" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = var.api_domain_name
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.nftverse_api.domain_name
    zone_id                = aws_cloudfront_distribution.nftverse_api.hosted_zone_id
    evaluate_target_health = false
  }
}

# Route53 A record for assets subdomain
resource "aws_route53_record" "assets" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = "assets.${var.domain_name}"
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.nftverse_api.domain_name
    zone_id                = aws_cloudfront_distribution.nftverse_api.hosted_zone_id
    evaluate_target_health = false
  }
}

# WAF Web ACL for CloudFront
resource "aws_wafv2_web_acl" "nftverse_waf" {
  name  = "nftverse-waf-${var.environment}"
  scope = "CLOUDFRONT"

  default_action {
    allow {}
  }

  # Rate limiting rule
  rule {
    name     = "RateLimitRule"
    priority = 1

    override_action {
      none {}
    }

    statement {
      rate_based_statement {
        limit              = 2000
        aggregate_key_type = "IP"

        scope_down_statement {
          geo_match_statement {
            country_codes = ["US", "CA", "GB", "DE", "FR", "JP", "AU", "BR", "IN"]
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "RateLimitRule"
      sampled_requests_enabled   = true
    }

    action {
      block {}
    }
  }

  # Known bad inputs rule
  rule {
    name     = "AWSManagedRulesKnownBadInputsRuleSet"
    priority = 2

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesKnownBadInputsRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "KnownBadInputsRule"
      sampled_requests_enabled   = true
    }
  }

  # SQL injection rule
  rule {
    name     = "AWSManagedRulesSQLiRuleSet"
    priority = 3

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesSQLiRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "SQLiRule"
      sampled_requests_enabled   = true
    }
  }

  tags = {
    Name        = "NFTVerse WAF"
    Environment = var.environment
    Project     = "NFTVerse"
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "nftverseWAF"
    sampled_requests_enabled   = true
  }
}

# Lambda@Edge function for additional rate limiting
resource "aws_lambda_function" "rate_limit" {
  provider      = aws.us_east_1  # Lambda@Edge requires us-east-1
  filename      = "rate_limit.zip"
  function_name = "nftverse-rate-limit-${var.environment}"
  role          = aws_iam_role.lambda_edge_role.arn
  handler       = "index.handler"
  runtime       = "nodejs18.x"
  timeout       = 5

  tags = {
    Name        = "NFTVerse Rate Limit Lambda"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

# IAM role for Lambda@Edge
resource "aws_iam_role" "lambda_edge_role" {
  name = "nftverse-lambda-edge-role-${var.environment}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = [
            "lambda.amazonaws.com",
            "edgelambda.amazonaws.com"
          ]
        }
      }
    ]
  })

  tags = {
    Name        = "NFTVerse Lambda Edge Role"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

# IAM policy attachment for Lambda@Edge
resource "aws_iam_role_policy_attachment" "lambda_edge_policy" {
  role       = aws_iam_role.lambda_edge_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# CloudWatch Log Group for Lambda@Edge
resource "aws_cloudwatch_log_group" "rate_limit_logs" {
  provider          = aws.us_east_1
  name              = "/aws/lambda/nftverse-rate-limit-${var.environment}"
  retention_in_days = 14

  tags = {
    Name        = "NFTVerse Rate Limit Logs"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

# Random ID for unique bucket naming
resource "random_id" "bucket_suffix" {
  byte_length = 4
}

# Data sources
data "aws_route53_zone" "main" {
  name         = var.domain_name
  private_zone = false
}

# CloudWatch alarms for monitoring
resource "aws_cloudwatch_metric_alarm" "cloudfront_4xx_errors" {
  alarm_name          = "nftverse-cloudfront-4xx-errors-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "4xxErrorRate"
  namespace           = "AWS/CloudFront"
  period              = "300"
  statistic           = "Average"
  threshold           = "5"
  alarm_description   = "This metric monitors CloudFront 4xx error rate"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DistributionId = aws_cloudfront_distribution.nftverse_api.id
  }

  tags = {
    Name        = "NFTVerse CloudFront 4XX Errors"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

resource "aws_cloudwatch_metric_alarm" "cloudfront_5xx_errors" {
  alarm_name          = "nftverse-cloudfront-5xx-errors-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "5xxErrorRate"
  namespace           = "AWS/CloudFront"
  period              = "300"
  statistic           = "Average"
  threshold           = "1"
  alarm_description   = "This metric monitors CloudFront 5xx error rate"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DistributionId = aws_cloudfront_distribution.nftverse_api.id
  }

  tags = {
    Name        = "NFTVerse CloudFront 5XX Errors"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}

# SNS topic for alerts
resource "aws_sns_topic" "alerts" {
  name = "nftverse-alerts-${var.environment}"

  tags = {
    Name        = "NFTVerse Alerts"
    Environment = var.environment
    Project     = "NFTVerse"
  }
}
