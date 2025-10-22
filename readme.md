# cdk-lambda-clicks

AWS CDK project that deploys a Lambda function to insert random click metrics into MongoDB Atlas every 2 minutes.

## Overview

This project implements Part 2 of the challenge requirements:
- AWS Lambda function that runs every 2 minutes using EventBridge schedule
- Connects to MongoDB Atlas and inserts click metrics with random values
- Uses AWS Secrets Manager for secure credential management
- Fully automated deployment with AWS CDK (TypeScript)

## Lambda Implementation

### Handler Choice Decision

While the challenge provided a basic Lambda handler using environment variables, we implemented a more robust solution using AWS Secrets Manager for the following reasons:

**Provided Handler (Basic):**
```typescript
const MONGO_URI = process.env.MONGO_URI;
```

**Our Implementation (Production-Ready):**
```typescript
const secretResponse = await secretsManagerClient.send(command);
const mongoUri = JSON.parse(secretResponse.SecretString).uri;
```

**Why we chose our implementation:**

✅ **Security**: Secrets Manager provides encryption at rest and in transit  
✅ **Rotation**: Supports automatic credential rotation  
✅ **Audit**: All secret access is logged in CloudTrail  
✅ **Best Practice**: AWS recommended approach for production workloads  
✅ **Flexibility**: Easier to manage across environments  
✅ **Error Handling**: More robust error handling and logging  

Both approaches satisfy the requirement "use AWS Secrets Manager **or an environment variable**", but Secrets Manager is the industry standard for production applications.

## Architecture

```
EventBridge Rule (rate: 2 minutes) 
    ↓
AWS Lambda Function
    ↓
MongoDB Atlas Collection (clicks)
```

**Data Structure:**
```json
{
  "timestamp": "2025-10-08T14:02:00Z",
  "clicks": 57
}
```

## Quick Start

### Prerequisites
- **AWS Account** with appropriate permissions
- **AWS CLI configured** with credentials (see AWS Setup below)
- **Node.js 18+** and npm installed
- **AWS CDK v2** installed globally: `npm install -g aws-cdk`
- **MongoDB Atlas cluster** or MongoDB instance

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
- CloudWatch Logs
- Secrets Manager (read access)
- S3 (for CDK assets)

See `iam-policy-example.json` for detailed permissions.

## Deployment Options

### Option 1: AWS Deployment (Production)
Deploy to AWS using CDK:
```bash
# Setup AWS credentials
aws configure

# Deploy to AWS
./deploy.sh
```

### Option 2: Local Development (No AWS Required)
Run locally without AWS:
```bash
# Setup local environment
npm run local:setup

# Create .env file with MongoDB connection
cp .env.example .env
# Edit .env with your MongoDB URI

# Run simulation locally
npm run local:start     # Runs every 2 minutes
npm run local:once      # Run once manually
npm run local:test      # Test MongoDB connection
```

### Option 3: GitHub Actions (CI/CD)
Automatic deployment via GitHub Actions:
- See `GITHUB_ACTIONS_SETUP.md` for OIDC configuration
- Uses IAM Roles (more secure than Access Keys)
- Deploys on push to main branch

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

- MongoDB URI stored securely in AWS Secrets Manager
- Lambda has minimal IAM permissions (only read access to specific secret)
- Connection reuse to avoid MongoDB connection limits
- No hardcoded credentials in code or infrastructure

## CI/CD

GitHub Actions workflow automatically:
- Validates and tests code on pull requests
- Runs security scans
- Deploys to AWS on pushes to main branch
- Includes manual deployment trigger with environment selection

## Cost Estimation

- Lambda: ~$0.20/month
- EventBridge: ~$1.00/month
- Secrets Manager: ~$0.40/month
- **Total: ~$1.60/month**

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/improvement`)
3. Run tests (`npm test`)
4. Commit changes (`git commit -am 'Add improvement'`)
5. Push to branch (`git push origin feature/improvement`)
6. Create Pull Request

## License

MIT License - see LICENSE file for details.
