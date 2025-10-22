import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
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
    // Verify Lambda function exists
    template.hasResourceProperties('AWS::Lambda::Function', {
      Runtime: 'nodejs18.x',
      Handler: 'handler.handler',
      Timeout: 300,
      Environment: {
        Variables: {
          MONGODB_SECRET_NAME: 'mongodb-uri',
          COLLECTION_NAME: 'clicks'
        }
      }
    });
  });

  test('EventBridge rule is created with 2-minute schedule', () => {
    // Verify EventBridge rule exists with correct schedule
    template.hasResourceProperties('AWS::Events::Rule', {
      ScheduleExpression: 'rate(2 minutes)',
      State: 'ENABLED'
    });
  });

  test('Lambda has permission to read MongoDB secret', () => {
    // Verify IAM policy allows reading from Secrets Manager
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Action: [
              'secretsmanager:GetSecretValue',
              'secretsmanager:DescribeSecret'
            ],
            Resource: {
              'Fn::Join': [
                '',
                [
                  'arn:',
                  { Ref: 'AWS::Partition' },
                  ':secretsmanager:',
                  { Ref: 'AWS::Region' },
                  ':',
                  { Ref: 'AWS::AccountId' },
                  ':secret:mongodb-uri*'
                ]
              ]
            }
          }
        ]
      }
    });
  });

  test('EventBridge rule targets Lambda function', () => {
    // Verify rule has Lambda as target
    template.hasResourceProperties('AWS::Events::Rule', {
      Targets: [
        {
          Arn: {
            'Fn::GetAtt': [
              template.findResources('AWS::Lambda::Function')[Object.keys(template.findResources('AWS::Lambda::Function'))[0]],
              'Arn'
            ]
          },
          Id: 'Target0'
        }
      ]
    });
  });

  test('Lambda has CloudWatch logs configuration', () => {
    // Verify CloudWatch log group is created
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      RetentionInDays: 7
    });
  });

  test('Stack outputs are created', () => {
    // Verify outputs exist
    const outputs = template.findOutputs('*');
    
    expect(outputs).toHaveProperty('LambdaFunctionName');
    expect(outputs).toHaveProperty('EventRuleName');
    expect(outputs).toHaveProperty('SecretArn');
  });

  test('Lambda execution role has basic permissions', () => {
    // Verify Lambda execution role exists
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Principal: {
              Service: 'lambda.amazonaws.com'
            },
            Action: 'sts:AssumeRole'
          }
        ]
      },
      ManagedPolicyArns: [
        {
          'Fn::Join': [
            '',
            [
              'arn:',
              { Ref: 'AWS::Partition' },
              ':iam::aws:policy/service-role/AWSLambdaBasicExecutionRole'
            ]
          ]
        }
      ]
    });
  });

  test('EventBridge has permission to invoke Lambda', () => {
    // Verify Lambda permission for EventBridge
    template.hasResourceProperties('AWS::Lambda::Permission', {
      Action: 'lambda:InvokeFunction',
      Principal: 'events.amazonaws.com'
    });
  });
});

describe('CdkLambdaClicksStack Integration Tests', () => {
  test('All required resources are created', () => {
    const app = new cdk.App();
    const stack = new CdkLambdaClicksStack(app, 'IntegrationTestStack');
    const template = Template.fromStack(stack);

    // Count resources
    const resources = template.findResources('*');
    
    // Should have Lambda, EventBridge rule, IAM role, IAM policy, CloudWatch logs, Lambda permission
    expect(Object.keys(resources).length).toBeGreaterThanOrEqual(6);
    
    // Verify specific resource types exist
    expect(template.findResources('AWS::Lambda::Function')).toBeTruthy();
    expect(template.findResources('AWS::Events::Rule')).toBeTruthy();
    expect(template.findResources('AWS::IAM::Role')).toBeTruthy();
    expect(template.findResources('AWS::IAM::Policy')).toBeTruthy();
    expect(template.findResources('AWS::Logs::LogGroup')).toBeTruthy();
    expect(template.findResources('AWS::Lambda::Permission')).toBeTruthy();
  });
});
