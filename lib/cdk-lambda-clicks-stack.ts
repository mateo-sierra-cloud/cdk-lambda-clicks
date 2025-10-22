import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import * as path from 'path';

export class CdkLambdaClicksStack extends cdk.Stack {
  public readonly lambdaFunction: lambda.Function;
  public readonly eventRule: events.Rule;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Import existing secret or create reference
    const mongoSecret = secretsmanager.Secret.fromSecretNameV2(
      this,
      'MongoSecret',
      'mongodb-uri'
    );

    // Create Lambda function
    this.lambdaFunction = new lambda.Function(this, 'ClicksFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'handler.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      timeout: cdk.Duration.minutes(5),
      environment: {
        MONGODB_SECRET_NAME: mongoSecret.secretName,
        COLLECTION_NAME: 'clicks',
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
      description: 'Function that inserts random click metrics into MongoDB every 2 minutes',
    });

    // Grant Lambda permission to read the MongoDB secret
    mongoSecret.grantRead(this.lambdaFunction);

    // Create EventBridge rule to trigger Lambda every 2 minutes
    this.eventRule = new events.Rule(this, 'ClicksScheduleRule', {
      schedule: events.Schedule.rate(cdk.Duration.minutes(2)),
      description: 'Trigger Lambda function every 2 minutes to insert click metrics',
    });

    // Add Lambda as target for the EventBridge rule
    this.eventRule.addTarget(new targets.LambdaFunction(this.lambdaFunction));

    // Outputs for reference
    new cdk.CfnOutput(this, 'LambdaFunctionName', {
      value: this.lambdaFunction.functionName,
      description: 'Name of the Lambda function',
    });

    new cdk.CfnOutput(this, 'EventRuleName', {
      value: this.eventRule.ruleName,
      description: 'Name of the EventBridge rule',
    });

    new cdk.CfnOutput(this, 'SecretArn', {
      value: mongoSecret.secretArn,
      description: 'ARN of the MongoDB secret',
    });
  }
}
