import mongoose from 'mongoose';
import { config } from '../config';

/**
 * MongoDB connection state
 */
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTED = 'connected',
  CONNECTING = 'connecting',
  DISCONNECTING = 'disconnecting',
}

/**
 * MongoDB connection manager
 */
export class MongoDBConnection {
  private static instance: MongoDBConnection;
  private connection: mongoose.Connection | null = null;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): MongoDBConnection {
    if (!MongoDBConnection.instance) {
      MongoDBConnection.instance = new MongoDBConnection();
    }
    return MongoDBConnection.instance;
  }

  /**
   * Connect to MongoDB
   */
  async connect(): Promise<void> {
    if (this.connection?.readyState === 1) {
      console.log('✅ MongoDB already connected');
      return;
    }

    try {
      console.log(`🔗 Connecting to MongoDB at ${config.database.uri}...`);

      const options: mongoose.ConnectOptions = {
        maxPoolSize: config.database.poolSize,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4,
      };

      await mongoose.connect(config.database.uri, options);

      this.connection = mongoose.connection;

      // Connection event handlers
      this.connection.on('connected', () => {
        console.log('✅ MongoDB connected successfully');
      });

      this.connection.on('error', (error) => {
        console.error('❌ MongoDB connection error:', error);
      });

      this.connection.on('disconnected', () => {
        console.log('⚠️ MongoDB disconnected');
      });

      process.on('SIGINT', this.disconnect.bind(this));
      process.on('SIGTERM', this.disconnect.bind(this));

    } catch (error) {
      console.error('❌ Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect(): Promise<void> {
    if (!this.connection) {
      return;
    }

    try {
      await mongoose.disconnect();
      console.log('✅ MongoDB disconnected successfully');
    } catch (error) {
      console.error('❌ Error disconnecting from MongoDB:', error);
    } finally {
      this.connection = null;
    }
  }

  /**
   * Get connection state
   */
  getState(): ConnectionState {
    if (!this.connection) {
      return ConnectionState.DISCONNECTED;
    }

    switch (this.connection.readyState) {
      case 0:
        return ConnectionState.DISCONNECTED;
      case 1:
        return ConnectionState.CONNECTED;
      case 2:
        return ConnectionState.CONNECTING;
      case 3:
        return ConnectionState.DISCONNECTING;
      default:
        return ConnectionState.DISCONNECTED;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.getState() === ConnectionState.CONNECTED;
  }

  /**
   * Get raw mongoose connection
   */
  getConnection(): mongoose.Connection | null {
    return this.connection;
  }
}

/**
 * Singleton MongoDB connection instance
 */
export const mongoDBConnection = MongoDBConnection.getInstance();