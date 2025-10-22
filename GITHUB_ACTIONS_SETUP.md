# GitHub Actions OIDC Setup Guide

This guide explains how to set up IAM Roles for GitHub Actions instead of using Access Keys (more secure).

## Benefits of OIDC vs Access Keys

✅ **OIDC (Recommended)**
- No long-lived credentials
- Automatic token rotation
- Scoped to specific repositories
- Auditable in CloudTrail

❌ **Access Keys**
- Long-lived credentials
- Risk if exposed in logs
- Manual rotation required

## Setup Instructions

### 1. Create OIDC Identity Provider in AWS

```bash
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com \
  --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1
```

### 2. Create IAM Role for GitHub Actions

Create file `github-actions-trust-policy.json`:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::YOUR-ACCOUNT-ID:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": "repo:YOUR-USERNAME/cdk-lambda-clicks:*"
        }
      }
    }
  ]
}
```

Create the role:
```bash
aws iam create-role \
  --role-name GitHubActions-CDK-Deploy \
  --assume-role-policy-document file://github-actions-trust-policy.json
```

### 3. Attach Permissions Policy

```bash
aws iam attach-role-policy \
  --role-name GitHubActions-CDK-Deploy \
  --policy-arn arn:aws:iam::aws:policy/PowerUserAccess
```

Or create a custom policy with minimal permissions (see `iam-policy-example.json`).

### 4. Configure GitHub Repository Secrets

In your GitHub repository settings > Secrets and variables > Actions:

- `AWS_ROLE_ARN`: `arn:aws:iam::YOUR-ACCOUNT-ID:role/GitHubActions-CDK-Deploy`
- `AWS_ACCOUNT_ID`: Your AWS account ID (12 digits)

### 5. Update Workflow (Already done)

The workflow now uses:
```yaml
permissions:
  id-token: write
  contents: read

- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: ${{ secrets.AWS_ROLE_ARN }}
    role-session-name: GitHubActions-CDK-Deploy
    aws-region: us-east-1
```

## Alternative: Using Access Keys

If you prefer to use Access Keys (less secure):

1. Create IAM User with programmatic access
2. Attach required policies
3. Generate Access Keys
4. Add to GitHub Secrets:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`

Update workflow to use access keys:
```yaml
- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v4
  with:
    aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
    aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
    aws-region: us-east-1
```

## Testing the Setup

1. Push to main branch or trigger workflow manually
2. Check Actions tab for deployment status
3. Verify resources in AWS console

## Troubleshooting

**Error: "Not authorized to perform sts:AssumeRoleWithWebIdentity"**
- Check trust policy repository name
- Verify OIDC provider exists
- Ensure role ARN is correct in secrets

**Error: "Access denied to CloudFormation"**
- Check attached policies on the role
- Verify role has sufficient permissions