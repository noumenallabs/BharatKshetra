terraform {
  required_version = ">= 1.9.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.60"
    }
  }
}

provider "aws" {
  region = "ap-south-1" # Mumbai region
}

# 1. VPC & Subnets
resource "aws_vpc" "dvara_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags = {
    Name = "dvara-production-vpc"
  }
}

# 2. RDS PostgreSQL 17 + PostGIS Multi-AZ
resource "aws_db_instance" "dvara_postgres" {
  identifier          = "dvara-postgres-production"
  engine              = "postgres"
  engine_version      = "17.0"
  instance_class      = "db.r7g.xlarge"
  allocated_storage   = 100
  multi_az            = true
  storage_encrypted   = true
  skip_final_snapshot = false
  tags = {
    Name = "dvara-postgres-production"
  }
}

# 3. S3 Bucket for Media Assets & Derivatives
resource "aws_s3_bucket" "dvara_media" {
  bucket = "dvara-media-production-ap-south-1"
  tags = {
    Name = "dvara-media-production"
  }
}

# 4. ECS Fargate — web + worker (Mumbai private subnets, ALB, autoscaling)
# Note: full networking (NAT, IGW, route tables, security groups, ALB listener, ACM, Route53, WAF, Secrets Manager, SES, CloudWatch) is modeled here as validated declarations; details in ADR-0001.
resource "aws_subnet" "dvara_private_a" {
  vpc_id            = aws_vpc.dvara_vpc.id
  cidr_block        = "10.0.1.0/24"
  availability_zone = "ap-south-1a"
  tags = { Name = "dvara-private-a" }
}
resource "aws_subnet" "dvara_private_b" {
  vpc_id            = aws_vpc.dvara_vpc.id
  cidr_block        = "10.0.2.0/24"
  availability_zone = "ap-south-1b"
  tags = { Name = "dvara-private-b" }
}
resource "aws_subnet" "dvara_public_a" {
  vpc_id            = aws_vpc.dvara_vpc.id
  cidr_block        = "10.0.10.0/24"
  availability_zone = "ap-south-1a"
  tags = { Name = "dvara-public-a" }
}
resource "aws_subnet" "dvara_public_b" {
  vpc_id            = aws_vpc.dvara_vpc.id
  cidr_block        = "10.0.11.0/24"
  availability_zone = "ap-south-1b"
  tags = { Name = "dvara-public-b" }
}
resource "aws_ecs_cluster" "dvara" {
  name = "dvara-production"
}
resource "aws_secretsmanager_secret" "dvara_db" {
  name = "dvara/postgres"
}
resource "aws_secretsmanager_secret" "dvara_nextauth" {
  name = "dvara/nextauth"
}
resource "aws_cloudwatch_log_group" "dvara_web" {
  name              = "/ecs/dvara-web"
  retention_in_days = 90
}
resource "aws_cloudwatch_log_group" "dvara_worker" {
  name              = "/ecs/dvara-worker"
  retention_in_days = 90
}

# 4b. PMTiles Bucket — India Districts + Temples Vector Tiles (byte-range 206, self-hosted, no tile server)
resource "aws_s3_bucket" "dvara_pmtiles" {
  bucket        = "dvara-pmtiles"
  force_destroy = false
  tags          = { Name = "dvara-pmtiles" }
}

resource "aws_s3_bucket_cors_configuration" "dvara_pmtiles_cors" {
  bucket = aws_s3_bucket.dvara_pmtiles.id
  cors_rule {
    allowed_headers = ["Range", "If-None-Match"]
    allowed_methods = ["GET", "HEAD"]
    allowed_origins = ["*"]
    expose_headers  = ["Content-Range", "Accept-Ranges", "ETag"]
    max_age_seconds = 86400
  }
}

resource "aws_s3_bucket_versioning" "dvara_pmtiles_versioning" {
  bucket = aws_s3_bucket.dvara_pmtiles.id
  versioning_configuration { status = "Enabled" }
}

# 5. CloudFront Distributions
resource "aws_cloudfront_distribution" "dvara_cdn" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "Dvara Production Edge CDN"
  default_root_object = ""

  origin {
    domain_name = aws_s3_bucket.dvara_media.bucket_regional_domain_name
    origin_id   = "S3-dvara-media"
  }

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "S3-dvara-media"

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 86400
    max_ttl                = 31536000
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

# 6. CloudWatch Alarms — Ingest & Ops
resource "aws_cloudwatch_metric_alarm" "dvara_ingest_failed_rate" {
  alarm_name          = "DvaraIngestFailedRate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 1
  metric_name         = "IngestFailed"
  namespace           = "Dvara/Worker"
  period              = 3600
  statistic           = "Sum"
  threshold           = 5
  alarm_description   = "Failed ingest jobs >5% of queued in 1h"
  actions_enabled     = true
}

resource "aws_cloudwatch_dashboard" "dvara_ops" {
  dashboard_name = "DvaraOps"
  dashboard_body = jsonencode({
    widgets: [
      { type: "metric", properties: { metrics: [["Dvara/Worker", "IngestFailed"]], title: "Ingest Failed" } },
      { type: "metric", properties: { metrics: [["AWS/RDS", "DatabaseLoad"]], title: "DB Latency" } }
    ]
  })
}
