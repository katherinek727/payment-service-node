import { databaseManager } from '../database';
import { config } from '../config';
import { log } from '../utils/logger';

/**
 * Health check result interface
 */
interface HealthCheckResult {
  service: string;
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  details?: Record<string, any>;
  error?: string;
}

/**
 * Health service for monitoring system health
 */
export class HealthService {
  /**
   * Perform comprehensive health check
   */
  static async checkHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    timestamp: string;
    checks: HealthCheckResult[];
    uptime: number;
    version: string;
  }> {
    const startTime = Date.now();
    const checks: HealthCheckResult[] = [];

    try {
      // Check MongoDB
      const mongoCheck = await this.checkMongoDB();
      checks.push(mongoCheck);

      // Check Redis
      const redisCheck = await this.checkRedis();
      checks.push(redisCheck);

      // Check external dependencies (if any)
      const dependencyCheck = await this.checkDependencies();
      checks.push(dependencyCheck);

      // Check system resources
      const systemCheck = await this.checkSystemResources();
      checks.push(systemCheck);

    } catch (error) {
      log.error('Error performing health check', error as Error);
    }

    // Determine overall status
    const failedChecks = checks.filter((check) => check.status === 'unhealthy');
    const degradedChecks = checks.filter((check) => check.status === 'unhealthy' || check.details?.warning);

    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    
    if (failedChecks.length > 0) {
      overallStatus = 'unhealthy';
    } else if (degradedChecks.length > 0) {
      overallStatus = 'degraded';
    }

    const responseTime = Date.now() - startTime;

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      checks,
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    };
  }

  /**
   * Check MongoDB health
   */
  private static async checkMongoDB(): Promise<HealthCheckResult> {
    const startTime = Date.now();

    try {
      const healthStatus = databaseManager.getHealthStatus();
      const responseTime = Date.now() - startTime;

      return {
        service: 'mongodb',
        status: healthStatus.mongodb.healthy ? 'healthy' : 'unhealthy',
        responseTime,
        details: {
          state: healthStatus.mongodb.status,
          connection: healthStatus.mongodb.healthy ? 'connected' : 'disconnected',
        },
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;

      return {
        service: 'mongodb',
        status: 'unhealthy',
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: {
          state: 'error',
          error: error instanceof Error ? error.stack : String(error),
        },
      };
    }
  }

  /**
   * Check Redis health
   */
  private static async checkRedis(): Promise<HealthCheckResult> {
    const startTime = Date.now();

    try {
      const healthStatus = databaseManager.getHealthStatus();
      const responseTime = Date.now() - startTime;

      return {
        service: 'redis',
        status: healthStatus.redis.healthy ? 'healthy' : 'unhealthy',
        responseTime,
        details: {
          state: healthStatus.redis.status,
          connection: healthStatus.redis.healthy ? 'connected' : 'disconnected',
          host: config.redis.host,
          port: config.redis.port,
        },
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;

      return {
        service: 'redis',
        status: 'unhealthy',
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: {
          state: 'error',
          error: error instanceof Error ? error.stack : String(error),
        },
      };
    }
  }

  /**
   * Check external dependencies
   */
  private static async checkDependencies(): Promise<HealthCheckResult> {
    const startTime = Date.now();

    try {
      // In a real implementation, check external services
      // For now, just return success
      const responseTime = Date.now() - startTime;

      return {
        service: 'dependencies',
        status: 'healthy',
        responseTime,
        details: {
          checked: 0,
          total: 0,
        },
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;

      return {
        service: 'dependencies',
        status: 'unhealthy',
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: {
          checked: 0,
          total: 0,
          error: error instanceof Error ? error.stack : String(error),
        },
      };
    }
  }

  /**
   * Check system resources
   */
  private static async checkSystemResources(): Promise<HealthCheckResult> {
    const startTime = Date.now();

    try {
      const memoryUsage = process.memoryUsage();
      const cpuUsage = process.cpuUsage();

      const responseTime = Date.now() - startTime;

      // Check for potential issues
      const warnings: string[] = [];
      const memoryThreshold = 0.8; // 80%
      const memoryUsageRatio = memoryUsage.heapUsed / memoryUsage.heapTotal;

      if (memoryUsageRatio > memoryThreshold) {
        warnings.push(`High memory usage: ${(memoryUsageRatio * 100).toFixed(1)}%`);
      }

      return {
        service: 'system',
        status: warnings.length > 0 ? 'unhealthy' : 'healthy',
        responseTime,
        details: {
          nodeVersion: process.version,
          platform: process.platform,
          memory: {
            heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
            heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
            rss: Math.round(memoryUsage.rss / 1024 / 1024),
            usagePercent: Math.round(memoryUsageRatio * 100),
          },
          cpu: {
            user: cpuUsage.user,
            system: cpuUsage.system,
          },
          uptime: process.uptime(),
          warnings: warnings.length > 0 ? warnings : undefined,
        },
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;

      return {
        service: 'system',
        status: 'unhealthy',
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: {
          error: error instanceof Error ? error.stack : String(error),
        },
      };
    }
  }

  /**
   * Quick health check for load balancers
   */
  static async quickHealthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    timestamp: string;
  }> {
    try {
      const healthStatus = databaseManager.getHealthStatus();
      const isHealthy = healthStatus.overall;

      return {
        status: isHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Check readiness (can accept traffic)
   */
  static async checkReadiness(): Promise<boolean> {
    try {
      const healthStatus = databaseManager.getHealthStatus();
      return healthStatus.overall;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check liveness (is running)
   */
  static async checkLiveness(): Promise<boolean> {
    try {
      // Simple check if process is alive
      return process.uptime() > 0;
    } catch (error) {
      return false;
    }
  }
}