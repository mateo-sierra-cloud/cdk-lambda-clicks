# cdk-lambda-clicks

AWS CDK project that deploys a Lambda function to insert random click metrics into DynamoDB every 2 minutes.

## 📋 Prerequisites

1. **GitHub OIDC Configuration**
   - Configure OIDC provider in AWS IAM
   - Create IAM role with trust relationship for GitHub Actions

2. **AWS IAM Role Setup**
   ```bash
   # Create OIDC provider
   aws iam create-open-id-connect-provider \
     --url https://token.actions.githubusercontent.com \
     --client-id-list sts.amazonaws.com

   # Create role with trust policy for your repository
   # Role name: github-actions-cdk-role
   ```

3. **GitHub Secrets**
   - `AWS_ROLE_ARN`: ARN of the IAM role created

## 🚀 Running the Workflow

The pipeline runs on:
- Manual trigger via GitHub Actions UI

### Manual Execution
1. Go to **Actions** tab in GitHub
2. Select **"Deploy CDK Lambda Clicks"** workflow
3. Click **Run workflow**
4. Choose action: `deploy`, `destroy`, or `synth`

## 📁 Project Structure

```
.
├── .github/
│   └── workflows/       # GitHub Actions workflows
├── bin/                 # CDK App entry point
├── lib/                 # Stack definitions
├── lambda/              # Lambda function code
└── test/               # Tests
```

## � IAM Role Permissions Required

- CloudFormation (full access)
- Lambda (full access)
- DynamoDB (full access)
- EventBridge (full access)
- IAM (create roles)
- S3 (CDK assets)
- CloudWatch Logs

## 🏗️ Architecture

```
EventBridge (2 min) → Lambda → DynamoDB
```

---
**Note**: Review costs before deploying to production (~$1.45/month).
