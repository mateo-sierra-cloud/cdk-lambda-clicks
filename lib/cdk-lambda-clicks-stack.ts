import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class CdkLambdaClicksStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB Table
    const clicksTable = new dynamodb.Table(this, 'ClicksTable', {
      tableName: 'ClicksTable',
      partitionKey: {
        name: 'id',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change to RETAIN for production
    });

    // Add tags using CDK Tags
    cdk.Tags.of(clicksTable).add('Environment', 'Production');
    cdk.Tags.of(clicksTable).add('Project', 'cdk-lambda-clicks');

    // Lambda Function (bundled from TypeScript)
    const clicksFunction = new nodejs.NodejsFunction(this, 'ClicksFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      entry: 'lambda/handler.ts',
      handler: 'handler',
      environment: {
        DYNAMODB_TABLE_NAME: clicksTable.tableName,
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 128,
      description: 'Function that inserts random click metrics into DynamoDB',
    });

    // Grant Lambda permission to write to DynamoDB
    clicksTable.grantWriteData(clicksFunction);

    // EventBridge Rule to trigger Lambda every 2 minutes
    const scheduleRule = new events.Rule(this, 'ClicksScheduleRule', {
      ruleName: 'ClicksSchedule',
      description: 'Trigger clicks Lambda function every 2 minutes',
      schedule: events.Schedule.rate(cdk.Duration.minutes(2)),
    });

    // Add Lambda as target for the EventBridge rule
    scheduleRule.addTarget(new targets.LambdaFunction(clicksFunction));

    // Outputs
    new cdk.CfnOutput(this, 'DynamoDBTableName', {
      value: clicksTable.tableName,
      description: 'Name of the DynamoDB table storing click metrics',
    });

    new cdk.CfnOutput(this, 'LambdaFunctionName', {
      value: clicksFunction.functionName,
      description: 'Name of the Lambda function',
    });

    new cdk.CfnOutput(this, 'EventBridgeRuleName', {
      value: scheduleRule.ruleName || 'ClicksSchedule',
      description: 'Name of the EventBridge rule',
    });

    new cdk.CfnOutput(this, 'DynamoDBTableArn', {
      value: clicksTable.tableArn,
      description: 'ARN of the DynamoDB table',
    });
  }
}
