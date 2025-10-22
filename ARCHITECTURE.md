# Architecture Diagram - CDK Lambda Clicks Project

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                AWS CLOUD                                        │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌──────────────────┐     ┌─────────────────┐     ┌───────────────────────┐    │
│  │   EventBridge    │────▶│  Lambda Function │────▶│   Secrets Manager     │    │
│  │                  │     │                 │     │                       │    │
│  │ Rule: rate(2min) │     │  handler.ts     │     │ mongodb-uri secret    │    │
│  │                  │     │                 │     │                       │    │
│  └──────────────────┘     └─────────────────┘     └───────────────────────┘    │
│                                     │                                            │
│                                     ▼                                            │
│                           ┌─────────────────┐                                   │
│                           │  CloudWatch     │                                   │
│                           │  Logs           │                                   │
│                           │  /aws/lambda/   │                                   │
│                           └─────────────────┘                                   │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              MONGODB ATLAS                                     │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────────┐    │
│  │                        Database: analytics                              │    │
│  │                                                                         │    │
│  │  ┌─────────────────────────────────────────────────────────────────┐    │    │
│  │  │                     Collection: clicks                         │    │    │
│  │  │                                                                 │    │    │
│  │  │  Documents:                                                     │    │    │
│  │  │  {                                                              │    │    │
│  │  │    "timestamp": "2025-10-08T14:02:00Z",                        │    │    │
│  │  │    "clicks": 57                                                 │    │    │
│  │  │  }                                                              │    │    │
│  │  │                                                                 │    │    │
│  │  └─────────────────────────────────────────────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────┘    │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## Detailed Component Flow

### 1. Event Trigger
```
EventBridge Rule
├── Schedule: rate(2 minutes)
├── Target: Lambda Function
└── Status: ENABLED
```

### 2. Lambda Execution Flow
```
Lambda Function (Node.js 18.x)
├── Runtime Environment
│   ├── Environment Variables
│   │   ├── MONGODB_SECRET_NAME: "mongodb-uri"
│   │   └── COLLECTION_NAME: "clicks"
│   └── IAM Role Permissions
│       ├── secretsmanager:GetSecretValue
│       ├── secretsmanager:DescribeSecret
│       └── logs:CreateLogGroup/CreateLogStream/PutLogEvents
│
├── Execution Steps
│   ├── 1. Retrieve MongoDB URI from Secrets Manager
│   ├── 2. Establish/Reuse MongoDB connection
│   ├── 3. Generate random click data (0-100)
│   ├── 4. Insert document into "clicks" collection
│   └── 5. Log execution results
│
└── Connection Management
    ├── Connection Pooling: Reuse existing connections
    ├── Error Handling: Graceful failure with retry logic
    └── Graceful Shutdown: SIGTERM handler
```

### 3. Security Architecture
```
Security Layers
├── AWS Secrets Manager
│   ├── Encryption: At rest and in transit
│   ├── Access Control: IAM policies
│   ├── Audit: CloudTrail logging
│   └── Rotation: Supports automatic rotation
│
├── IAM Role (Lambda Execution Role)
│   ├── Principle: Least privilege
│   ├── Policies: Minimal required permissions
│   └── Trust Relationship: Lambda service
│
└── Network Security
    ├── Lambda: Runs in AWS managed VPC
    ├── MongoDB Atlas: IP whitelisting required
    └── HTTPS: All communications encrypted
```

## Data Flow Diagram

```
Timer (2 min) ──┐
                │
                ▼
         ┌─────────────────┐
         │  EventBridge    │
         │  Rule Trigger   │
         └─────────────────┘
                │
                ▼
         ┌─────────────────┐      ┌─────────────────┐
         │     Lambda      │─────▶│  Secrets Mgr    │
         │   Function      │◀─────│                 │
         └─────────────────┘      └─────────────────┘
                │                          │
                │                          ▼
                │                 ┌─────────────────┐
                │                 │   MongoDB URI   │
                │                 │   Credentials   │
                │                 └─────────────────┘
                ▼
         ┌─────────────────┐
         │   MongoDB       │
         │   Atlas         │
         │   Connection    │
         └─────────────────┘
                │
                ▼
         ┌─────────────────┐
         │   Document      │
         │   Insertion     │
         │   {             │
         │     timestamp,  │
         │     clicks      │
         │   }             │
         └─────────────────┘
                │
                ▼
         ┌─────────────────┐
         │  CloudWatch     │
         │  Logs           │
         │  (Success/Error)│
         └─────────────────┘
```

## Infrastructure as Code (CDK)

### CDK Stack Components
```
CdkLambdaClicksStack
├── AWS::Lambda::Function
│   ├── Runtime: nodejs18.x
│   ├── Handler: handler.handler
│   ├── Timeout: 5 minutes
│   ├── Environment Variables
│   └── IAM Execution Role
│
├── AWS::Events::Rule
│   ├── ScheduleExpression: rate(2 minutes)
│   ├── State: ENABLED
│   └── Target: Lambda Function
│
├── AWS::IAM::Role
│   ├── AssumeRolePolicyDocument: Lambda service
│   ├── ManagedPolicyArns: AWSLambdaBasicExecutionRole
│   └── Policies: Secrets Manager read access
│
├── AWS::IAM::Policy
│   └── Actions: secretsmanager:GetSecretValue
│
├── AWS::Lambda::Permission
│   └── Principal: events.amazonaws.com
│
└── AWS::Logs::LogGroup
    └── RetentionInDays: 7
```

## Deployment Architecture

### Local Development
```
Developer Machine
├── Node.js Environment
├── TypeScript Compilation
├── Local MongoDB Simulator
├── Environment Variables (.env)
└── Direct MongoDB Connection
```

### AWS Production
```
AWS CDK Deployment
├── CloudFormation Stack
├── Lambda Function Package
├── IAM Roles and Policies
├── EventBridge Rules
└── CloudWatch Log Groups
```

### CI/CD Pipeline
```
GitHub Actions
├── Code Validation
│   ├── TypeScript Compilation
│   ├── CDK Synthesis
│   ├── Unit Tests
│   └── Security Scanning
│
├── Deployment (main branch)
│   ├── AWS Credentials (OIDC)
│   ├── CDK Bootstrap
│   ├── CDK Deploy
│   └── Post-deployment Verification
│
└── Cleanup (PR closure)
    └── CDK Destroy
```

## Monitoring and Observability

```
Observability Stack
├── CloudWatch Logs
│   ├── Log Group: /aws/lambda/CdkLambdaClicksStack-*
│   ├── Retention: 7 days
│   └── Log Events: Function execution logs
│
├── CloudWatch Metrics (Automatic)
│   ├── Invocations
│   ├── Duration
│   ├── Errors
│   └── Throttles
│
└── AWS X-Ray (Optional)
    ├── Request Tracing
    ├── Service Map
    └── Performance Insights
```

## Error Handling Flow

```
Error Scenarios
├── MongoDB Connection Failure
│   ├── Retry Logic: Connection establishment
│   ├── Logging: Detailed error information
│   └── Response: HTTP 500 with error details
│
├── Secrets Manager Access Failure
│   ├── IAM Permission Check
│   ├── Secret Existence Validation
│   └── Fallback: Environment variable option
│
└── Document Insertion Failure
    ├── MongoDB Error Logging
    ├── Transaction Rollback
    └── Error Response with Context
```

## Cost Architecture

```
Cost Components (Monthly)
├── AWS Lambda
│   ├── Requests: ~21,600 (every 2 min)
│   ├── Duration: ~100ms average
│   └── Cost: ~$0.20
│
├── EventBridge
│   ├── Rules: 1 active rule
│   ├── Invocations: ~21,600
│   └── Cost: ~$1.00
│
├── Secrets Manager
│   ├── Secrets: 1 secret
│   ├── API Calls: ~21,600
│   └── Cost: ~$0.40
│
├── CloudWatch Logs
│   ├── Log Ingestion: ~1GB/month
│   ├── Storage: 7 days retention
│   └── Cost: ~$0.50
│
└── Total Estimated Cost: ~$2.10/month
```

This architecture provides a scalable, secure, and cost-effective solution for the click data collection requirement while following AWS best practices for serverless applications.