import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export interface ClickDocument {
  timestamp: string;
  clicks: number;
}

class LocalClicksSimulator {
  private client: MongoClient | null = null;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(private mongoUri: string, private collectionName = 'clicks') {}

  async connect(): Promise<void> {
    try {
      console.log('🔌 Connecting to MongoDB...');
      this.client = new MongoClient(this.mongoUri);
      await this.client.connect();
      console.log('✅ Connected to MongoDB successfully');
    } catch (error) {
      console.error('❌ Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      console.log('🔌 Disconnected from MongoDB');
    }
  }

  async insertClickData(): Promise<ClickDocument> {
    if (!this.client) {
      throw new Error('Not connected to MongoDB');
    }

    const clickData: ClickDocument = {
      timestamp: new Date().toISOString(),
      clicks: Math.floor(Math.random() * 101) // Random number between 0 and 100
    };

    console.log('📊 Inserting click data:', JSON.stringify(clickData));

    const db = this.client.db();
    const collection = db.collection(this.collectionName);
    const result = await collection.insertOne(clickData);

    console.log(`✅ Document inserted with ID: ${result.insertedId}`);
    return clickData;
  }

  startSimulation(): void {
    console.log('🚀 Starting local simulation - inserting data every 2 minutes...');
    
    // Insert immediately
    this.insertClickData().catch(console.error);

    // Set interval for every 2 minutes (120000ms)
    this.intervalId = setInterval(() => {
      this.insertClickData().catch(console.error);
    }, 2 * 60 * 1000);

    console.log('⏰ Simulation started. Press Ctrl+C to stop.');
  }

  stopSimulation(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('⏹️ Simulation stopped');
    }
  }

  async testConnection(): Promise<void> {
    await this.connect();
    
    // Test database operations
    const db = this.client!.db();
    const collections = await db.listCollections().toArray();
    console.log('📋 Available collections:', collections.map(c => c.name));
    
    // Count existing documents
    const collection = db.collection(this.collectionName);
    const count = await collection.countDocuments();
    console.log(`📊 Existing documents in '${this.collectionName}': ${count}`);
    
    await this.disconnect();
  }
}

// Main execution
async function main() {
  const mongoUri = process.env.MONGODB_URI;
  
  if (!mongoUri) {
    console.error('❌ MONGODB_URI environment variable is required');
    console.log('💡 Create a .env file with: MONGODB_URI=your-connection-string');
    process.exit(1);
  }

  const simulator = new LocalClicksSimulator(mongoUri);
  const command = process.argv[2];

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n📋 Shutting down gracefully...');
    simulator.stopSimulation();
    await simulator.disconnect();
    process.exit(0);
  });

  try {
    switch (command) {
      case 'test':
        await simulator.testConnection();
        break;
      
      case 'once':
        await simulator.connect();
        await simulator.insertClickData();
        await simulator.disconnect();
        break;
      
      case 'start':
      default:
        await simulator.connect();
        simulator.startSimulation();
        break;
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}