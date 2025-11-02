# cdk-lambda-clicks

AWS CDK project that deploys a Lambda function to insert random click metrics into DynamoDB every 2 minutes.

## Overview

This project implements Part 2 of the challenge requirements:
- AWS Lambda function that runs every 2 minutes using EventBridge schedule
- Connects to DynamoDB and inserts click metrics with random values
- Fully serverless architecture with AWS native services
- Fully automated deployment with AWS CDK (TypeScript)

## Architecture

```
EventBridge Rule (rate: 2 minutes) 
    ↓
AWS Lambda Function
    ↓
DynamoDB Table (clicks)
```

**Data Structure:**
```json
{
  "id": "1729877320123-abc123def",
  "timestamp": "2025-10-08T14:02:00Z", 
  "clicks": 57
}
```

**DynamoDB Table Schema:**
- **Table Name:** `ClicksTable`
- **Partition Key:** `id` (String)
- **Billing Mode:** Pay-per-request (on-demand)
- **Encryption:** AWS managed keys

## Quick Start

### Prerequisites
- **AWS Account** with appropriate permissions
- **AWS CLI configured** with credentials (see AWS Setup below)
- **Node.js 18+** and npm installed
- **AWS CDK v2** installed globally: `npm install -g aws-cdk`

### AWS Setup
You need AWS credentials configured. Choose one option:

**Option 1: AWS CLI (Recommended for local development)**
```bash
aws configure
# Enter your AWS Access Key ID, Secret Access Key, region, and output format
```

**Option 2: Environment Variables**
```bash
export AWS_ACCESS_KEY_ID="your-access-key"
export AWS_SECRET_ACCESS_KEY="your-secret-key"
export AWS_DEFAULT_REGION="us-east-1"
```

**Option 3: AWS SSO**
```bash
aws configure sso
aws sso login
```

**Required Permissions:**
Your AWS user/role needs permissions for:
- CloudFormation (full access)
- IAM (roles and policies management)
- Lambda (full access)
- EventBridge (full access)
- DynamoDB (full access)
- CloudWatch Logs
- S3 (for CDK assets)

## Deployment

### Quick Deploy
```bash
# Install dependencies
npm install

# Deploy to AWS
npm run deploy
```

### Manual Steps
```bash
# 1. Install dependencies
npm install

# 2. Synthesize CloudFormation template
npm run synth

# 3. Deploy to AWS
npm run deploy

# 4. (Optional) View deployed resources
aws dynamodb describe-table --table-name ClicksTable
aws events list-rules --name-prefix ClicksSchedule
```

## Project Structure

```
cdk-lambda-clicks/
├── bin/cdk-lambda-clicks.ts        # CDK App entry point
├── lib/cdk-lambda-clicks-stack.ts  # Stack definition
├── lambda/handler.ts               # Lambda function code
├── test/cdk-lambda-clicks.test.ts  # CDK integration tests
├── .github/workflows/cdk.yml       # CI/CD pipeline
└── deploy.sh                       # Deployment script
```

## Testing

```bash
# Run unit tests
npm test

# Test Lambda function manually
aws lambda invoke \
  --function-name <FUNCTION_NAME> \
  --payload '{}' \
  response.json
```

## Available Scripts

- `npm run build` - Compile TypeScript
- `npm run test` - Run unit tests
- `npm run deploy` - Build and deploy to AWS
- `npm run destroy` - Remove all AWS resources
- `npm run synth` - Synthesize CloudFormation template
- `npm run diff` - Show deployment differences

## Security Features

- DynamoDB table with encryption at rest using AWS managed keys
- Lambda has minimal IAM permissions (only write access to specific DynamoDB table)
- Point-in-time recovery enabled for data protection
- No hardcoded credentials or sensitive data in code

## CI/CD

GitHub Actions workflow provides **manual deployment control**:
- **Manual-only execution** (no automatic deployments)
- **Validates and tests** code before deployment
- **Choose action:** deploy, destroy, or synth
- **Post-deployment verification** of all resources
- **Automatic cleanup** on deployment failures

### GitHub Actions Setup

**Required GitHub Environment:**
1. Go to `Settings → Environments → New environment`
2. Name: `production`
3. Add protection rules (optional):
   - Required reviewers
   - Wait timer
   - Deployment branches: `main` only

**OIDC Role Configuration:**
- Uses existing role: `arn:aws:iam::397952075453:role/github-actions-role`
- No additional secrets needed (uses OIDC token exchange)
- Automatic credential management via AWS STS

### How to Deploy

**All operations are manual via GitHub Actions:**

#### 🚀 Deploy Infrastructure
1. **Go to Actions tab** → **"Deploy CDK Lambda Clicks"**
2. **Click "Run workflow"** → **Choose action:**
   - **`deploy`** - Deploy infrastructure to AWS
   - **`synth`** - Generate CloudFormation template only
3. **Click "Run workflow"** to execute

#### 🗑️ Destroy Infrastructure  
1. **Go to Actions tab** → **"Destroy CDK Lambda Clicks"**
2. **Click "Run workflow"**
3. **Type "DESTROY"** in confirmation field (exact match required)
4. **Choose environment:** production
5. **Click "Run workflow"** to execute

**⚠️ Destroy is irreversible and requires explicit confirmation!**

### Quick Access
- **Deploy:** `Actions → Deploy CDK Lambda Clicks → Run workflow`
- **Destroy:** `Actions → Destroy CDK Lambda Clicks → Run workflow → Type "DESTROY"`

## Cost Estimation

- Lambda: ~$0.20/month (22,000 executions)
- EventBridge: ~$1.00/month (22,000 events)
- DynamoDB: ~$0.25/month (on-demand pricing for low volume)
- **Total: ~$1.45/month**

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/improvement`)
3. Run tests (`npm test`)
4. Commit changes (`git commit -am 'Add improvement'`)
5. Push to branch (`git push origin feature/improvement`)
6. Create Pull Request

## License

MIT License - see LICENSE file for details.
