import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";
import { MongoClient } from "mongodb";

// Global client for connection reuse
let cachedClient: MongoClient | null = null;
let secretsManagerClient: SecretsManagerClient | null = null;

export interface ClickDocument {
  timestamp: string;
  clicks: number;
}

export const handler = async (event: any): Promise<any> => {
  console.log("Lambda function started", JSON.stringify(event));

  try {
    // Initialize Secrets Manager client
    if (!secretsManagerClient) {
      secretsManagerClient = new SecretsManagerClient({
        region: process.env.AWS_REGION || "us-east-1",
      });
    }

    // Get MongoDB URI from Secrets Manager
    const secretName = process.env.MONGODB_SECRET_NAME || "mongodb-uri";
    const collectionName = process.env.COLLECTION_NAME || "clicks";

    console.log(`Retrieving secret: ${secretName}`);

    const command = new GetSecretValueCommand({
      SecretId: secretName,
    });

    const secretResponse = await secretsManagerClient.send(command);

    if (!secretResponse.SecretString) {
      throw new Error("Secret value is empty");
    }

    const secretData = JSON.parse(secretResponse.SecretString);
    const mongoUri = secretData.uri;

    if (!mongoUri) {
      throw new Error("MongoDB URI not found in secret");
    }

    // Reuse existing connection or create new one
    if (!cachedClient) {
      console.log("Creating new MongoDB connection");
      cachedClient = new MongoClient(mongoUri);
      await cachedClient.connect();
    }

    // Generate random click data
    const clickData: ClickDocument = {
      timestamp: new Date().toISOString(),
      clicks: Math.floor(Math.random() * 101), // Random number between 0 and 100
    };

    console.log("Inserting click data:", JSON.stringify(clickData));

    // Insert data into MongoDB
    const db = cachedClient.db();
    const collection = db.collection(collectionName);
    const result = await collection.insertOne(clickData);

    console.log(`Document inserted with ID: ${result.insertedId}`);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Click data inserted successfully",
        insertedId: result.insertedId,
        document: clickData,
      }),
    };
  } catch (error) {
    console.error("Error in Lambda function:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Error inserting click data",
        error: error instanceof Error ? error.message : "Unknown error",
      }),
    };
  }
};

// Graceful shutdown handler
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, closing MongoDB connection");
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
  }
});
