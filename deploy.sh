#!/bin/bash

echo "CDK Lambda Clicks - Deployment Script"
echo "===================================="

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "Error: AWS CLI is not installed. Please install it first."
    exit 1
fi

# Check AWS credentials
echo "Checking AWS credentials..."
if ! aws sts get-caller-identity &> /dev/null; then
    echo "Error: AWS credentials not configured or invalid."
    echo "Please configure AWS credentials using one of these methods:"
    echo "1. aws configure"
    echo "2. Set environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)"
    echo "3. Use IAM roles (if running on EC2)"
    echo "4. aws configure sso (for SSO)"
    exit 1
fi

# Display current AWS identity
AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=$(aws configure get region || echo "us-east-1")
echo "AWS Account: $AWS_ACCOUNT"
echo "AWS Region: $AWS_REGION"

# Check if CDK is installed
if ! command -v cdk &> /dev/null; then
    echo "Error: AWS CDK is not installed. Please install it first:"
    echo "npm install -g aws-cdk"
    exit 1
fi

# Check if Node.js dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "Installing Node.js dependencies..."
    npm install
fi

# Check for MongoDB secret
echo "Checking for MongoDB secret in AWS Secrets Manager..."
SECRET_NAME="mongodb-uri"
if ! aws secretsmanager describe-secret --secret-id "$SECRET_NAME" &> /dev/null; then
    echo "Warning: MongoDB secret '$SECRET_NAME' not found in Secrets Manager."
    echo "Please create it first with:"
    echo "aws secretsmanager create-secret --name $SECRET_NAME --secret-string '{\"uri\":\"your-mongodb-connection-string\"}'"
    read -p "Do you want to continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Build the project
echo "Building TypeScript project..."
npm run build

# Synthesize CDK
echo "Synthesizing CDK template..."
npm run synth

# Show diff if stack exists
echo "Checking for changes..."
if aws cloudformation describe-stacks --stack-name CdkLambdaClicksStack &> /dev/null; then
    echo "Stack exists, showing differences..."
    npm run diff
else
    echo "Stack does not exist, will create new stack."
fi

# Ask for confirmation
read -p "Deploy to AWS? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 0
fi

# Deploy
echo "Deploying to AWS..."
npm run deploy

# Verify deployment
echo "Verifying deployment..."
FUNCTION_NAME=$(aws lambda list-functions --query 'Functions[?starts_with(FunctionName, `CdkLambdaClicksStack`)].FunctionName' --output text)
RULE_NAME=$(aws events list-rules --query 'Rules[?starts_with(Name, `CdkLambdaClicksStack`)].Name' --output text)

if [ ! -z "$FUNCTION_NAME" ]; then
    echo "✅ Lambda function deployed: $FUNCTION_NAME"
else
    echo "❌ Lambda function not found"
fi

if [ ! -z "$RULE_NAME" ]; then
    echo "✅ EventBridge rule deployed: $RULE_NAME"
else
    echo "❌ EventBridge rule not found"
fi

echo ""
echo "Deployment completed!"
echo "The Lambda function will run every 2 minutes and insert click data into MongoDB."
echo ""
echo "To test the function manually:"
echo "aws lambda invoke --function-name $FUNCTION_NAME --payload '{}' response.json"
echo ""
echo "To destroy the stack:"
echo "npm run destroy"