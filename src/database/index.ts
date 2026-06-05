/**
 * Database manager for coordinating MongoDB and Redis connections
 */

import { mongoDBConnection, ConnectionState } from './mongodb';
import { redisConnection } from './redis';

/**
 * Database manager
 */
export class DatabaseManager {
  private static instance: DatabaseManager;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  /**
   * Connect to all databases
   */
  async connectAll(): Promise<void> {
    console.log('🚀 Connecting to databases...');

    try {
      await Promise.all([
        mongoDBConnection.connect(),
        redisConnection.connect(),
      ]);

      console.log('✅ All databases connected successfully');
    } catch (error) {
      console.error('❌ Failed to connect databases:', error);
      throw error;
    }
  }

  /**
   * Disconnect from all databases
   */
  async disconnectAll(): Promise<void> {
    console.log('🛑 Disconnecting from databases...');

    try {
      await Promise.all([
        mongoDBConnection.disconnect(),
        redisConnection.disconnect(),
      ]);

      console.log('✅ All databases disconnected successfully');
    } catch (error) {
      console.error('❌ Error disconnecting databases:', error);
    }
  }

  /**
   * Get database health status
   */
  getHealthStatus(): {
    mongodb: { status: ConnectionState; healthy: boolean };
    redis: { status: string; healthy: boolean };
    overall: boolean;
  } {
    const mongodbStatus = mongoDBConnection.getState();
    const redisStatus = redisConnection.isConnected() ? 'connected' : 'disconnected';

    const mongodbHealthy = mongodbStatus === ConnectionState.CONNECTED;
    const redisHealthy = redisConnection.isConnected();

    return {
      mongodb: {
        status: mongodbStatus,
        healthy: mongodbHealthy,
      },
      redis: {
        status: redisStatus,
        healthy: redisHealthy,
      },
      overall: mongodbHealthy && redisHealthy,
    };
  }

  /**
   * Check if all databases are connected
   */
  isAllConnected(): boolean {
    const health = this.getHealthStatus();
    return health.overall;
  }

  /**
   * Wait for databases to be ready
   */
  async waitForReady(timeoutMs: number = 10000): Promise<boolean> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      if (this.isAllConnected()) {
        return true;
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    return false;
  }
}

/**
 * Singleton database manager instance
 */
export const databaseManager = DatabaseManager.getInstance();

/**
 * Graceful shutdown handler
 */
export function setupGracefulShutdown(): void {
  const shutdown = async (signal: string) => {
    console.log(`\n⚠️  Received ${signal}. Starting graceful shutdown...`);
    
    try {
      await databaseManager.disconnectAll();
      console.log('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      console.error('❌ Error during graceful shutdown:', error);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}