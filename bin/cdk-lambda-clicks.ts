#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { CdkLambdaClicksStack } from '../lib/cdk-lambda-clicks-stack';

const app = new cdk.App();

new CdkLambdaClicksStack(app, 'CdkLambdaClicksStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'Lambda function that inserts click metrics into DynamoDB every 2 minutes',
});

app.synth();
