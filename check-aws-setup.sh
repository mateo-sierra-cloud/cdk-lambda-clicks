#!/bin/bash

echo "AWS Credentials Verification Script"
echo "=================================="

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "❌ AWS CLI is not installed"
    echo "Install with: brew install awscli (macOS) or pip install awscli"
    exit 1
fi

echo "✅ AWS CLI is installed: $(aws --version)"

# Check if credentials are configured
echo ""
echo "Checking AWS credentials..."
if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS credentials not configured or invalid"
    echo ""
    echo "🔧 How to fix:"
    echo "1. Configure with AWS CLI:"
    echo "   aws configure"
    echo ""
    echo "2. Or set environment variables:"
    echo "   export AWS_ACCESS_KEY_ID=\"your-key\""
    echo "   export AWS_SECRET_ACCESS_KEY=\"your-secret\""
    echo "   export AWS_DEFAULT_REGION=\"us-east-1\""
    echo ""
    echo "3. Or use AWS SSO:"
    echo "   aws configure sso"
    echo "   aws sso login"
    exit 1
fi

# Display current identity
echo "✅ AWS credentials are valid"
echo ""
echo "Current AWS Identity:"
echo "Account: $(aws sts get-caller-identity --query Account --output text)"
echo "User/Role: $(aws sts get-caller-identity --query Arn --output text)"
echo "Region: $(aws configure get region || echo "not set - will use us-east-1")"

# Check required permissions by testing key services
echo ""
echo "Testing AWS permissions..."

# Test CloudFormation
if aws cloudformation list-stacks --max-items 1 &> /dev/null; then
    echo "✅ CloudFormation access"
else
    echo "❌ CloudFormation access denied"
fi

# Test Lambda
if aws lambda list-functions --max-items 1 &> /dev/null; then
    echo "✅ Lambda access"
else
    echo "❌ Lambda access denied"
fi

# Test EventBridge
if aws events list-rules --max-items 1 &> /dev/null; then
    echo "✅ EventBridge access"
else
    echo "❌ EventBridge access denied"
fi

# Test Secrets Manager
if aws secretsmanager list-secrets --max-items 1 &> /dev/null; then
    echo "✅ Secrets Manager access"
else
    echo "❌ Secrets Manager access denied"
fi

# Test S3 (needed for CDK assets)
if aws s3 ls &> /dev/null; then
    echo "✅ S3 access"
else
    echo "❌ S3 access denied"
fi

# Check if CDK is installed
echo ""
echo "Checking CDK installation..."
if ! command -v cdk &> /dev/null; then
    echo "❌ AWS CDK is not installed"
    echo "Install with: npm install -g aws-cdk"
    exit 1
fi

echo "✅ AWS CDK is installed: $(cdk --version)"

# Check if CDK is bootstrapped
echo ""
echo "Checking CDK bootstrap status..."
AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=$(aws configure get region || echo "us-east-1")

if aws cloudformation describe-stacks --stack-name CDKToolkit --region $AWS_REGION &> /dev/null; then
    echo "✅ CDK is bootstrapped in $AWS_REGION"
else
    echo "⚠️  CDK is not bootstrapped in $AWS_REGION"
    echo "Run: cdk bootstrap aws://$AWS_ACCOUNT/$AWS_REGION"
fi

echo ""
echo "🎉 Verification completed!"
echo ""
echo "Next steps:"
echo "1. If CDK not bootstrapped: cdk bootstrap aws://$AWS_ACCOUNT/$AWS_REGION"
echo "2. Create MongoDB secret: aws secretsmanager create-secret --name mongodb-uri --secret-string '{\"uri\":\"your-mongodb-uri\"}'"
echo "3. Deploy project: ./deploy.sh"