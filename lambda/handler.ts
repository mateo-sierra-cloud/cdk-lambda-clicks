import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

export const handler = async (event: any) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const tableName = process.env.DYNAMODB_TABLE_NAME;
  if (!tableName) {
    throw new Error('DYNAMODB_TABLE_NAME environment variable is not set');
  }

  // Generate random click count between 0 and 100
  const clicks = Math.floor(Math.random() * 101);
  
  // Generate current timestamp in ISO format
  const timestamp = new Date().toISOString();
  
  // Create unique ID for the record
  const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const clickData = {
    id,
    timestamp,
    clicks,
  };

  try {
    const command = new PutCommand({
      TableName: tableName,
      Item: clickData,
    });

    await docClient.send(command);

    console.log('Successfully inserted click data:', clickData);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Click data inserted successfully',
        data: clickData,
      }),
    };
  } catch (error) {
    console.error('Error inserting click data:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error inserting click data',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};
