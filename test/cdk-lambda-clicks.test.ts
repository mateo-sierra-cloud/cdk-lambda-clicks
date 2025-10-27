/// <reference types="jest" />
import * as cdk from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { CdkLambdaClicksStack } from '../lib/cdk-lambda-clicks-stack';

describe('CdkLambdaClicksStack', () => {
  let app: cdk.App;
  let stack: CdkLambdaClicksStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();
    stack = new CdkLambdaClicksStack(app, 'TestStack');
    template = Template.fromStack(stack);
  });

  test('Lambda function is created with correct configuration', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Runtime: 'nodejs18.x',
      Handler: 'index.handler',
      Timeout: 30,
      MemorySize: 128,
      Environment: {
        Variables: {
          DYNAMODB_TABLE_NAME: Match.anyValue(),
        },
      },
    });
  });

  test('EventBridge rule is created with 2-minute schedule', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      ScheduleExpression: 'rate(2 minutes)',
      State: 'ENABLED',
    });
  });

  test('Lambda has permission to write to DynamoDB', () => {
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Allow',
            Action: Match.arrayWith([
              'dynamodb:BatchWriteItem',
              'dynamodb:PutItem',
            ]),
          }),
        ]),
      },
    });
  });

  test('EventBridge rule targets Lambda function', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Targets: Match.arrayWith([
        Match.objectLike({ Id: 'Target0' }),
      ]),
    });
  });

  test('Stack outputs are created', () => {
    template.hasOutput('DynamoDBTableName', {});
    template.hasOutput('LambdaFunctionName', {});
    template.hasOutput('EventBridgeRuleName', {});
    template.hasOutput('DynamoDBTableArn', {});
  });
});

describe('CdkLambdaClicksStack Integration', () => {
  test('Required resources exist', () => {
    const app = new cdk.App();
    const stack = new CdkLambdaClicksStack(app, 'IntegrationTestStack');
    const template = Template.fromStack(stack);

    expect(Object.keys(template.findResources('AWS::Lambda::Function')).length).toBe(1);
    expect(Object.keys(template.findResources('AWS::DynamoDB::Table')).length).toBe(1);
    expect(Object.keys(template.findResources('AWS::Events::Rule')).length).toBe(1);
  });
});
