import { Request, Response } from 'express';
import { HealthService } from '../services/HealthService';
import { asyncHandler } from '../middleware/errorHandler';
import { log } from '../utils/logger';

/**
 * Health controller
 */
export class HealthController {
  /**
   * Comprehensive health check
   */
  static healthCheck = asyncHandler(async (req: Request, res: Response) => {
    log.debug('Health check requested');

    const health = await HealthService.checkHealth();

    // Set appropriate status code
    const statusCode = health.status === 'unhealthy' ? 503 : 200;

    res.status(statusCode).json({
      success: health.status !== 'unhealthy',
      status: health.status,
      timestamp: health.timestamp,
      uptime: health.uptime,
      version: health.version,
      checks: health.checks,
    });
  });

  /**
   * Quick health check for load balancers
   */
  static liveness = asyncHandler(async (req: Request, res: Response) => {
    const isAlive = await HealthService.checkLiveness();

    res.status(isAlive ? 200 : 503).json({
      success: isAlive,
      status: isAlive ? 'alive' : 'dead',
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Readiness check (can accept traffic)
   */
  static readiness = asyncHandler(async (req: Request, res: Response) => {
    const isReady = await HealthService.checkReadiness();

    res.status(isReady ? 200 : 503).json({
      success: isReady,
      status: isReady ? 'ready' : 'not_ready',
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * System information
   */
  static systemInfo = asyncHandler(async (req: Request, res: Response) => {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    const info = {
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch,
        pid: process.pid,
      },
      memory: {
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        rss: Math.round(memoryUsage.rss / 1024 / 1024),
        external: Math.round(memoryUsage.external / 1024 / 1024),
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system,
      },
      process: {
        uptime: process.uptime(),
        argv: process.argv,
        execPath: process.execPath,
        cwd: process.cwd(),
      },
      environment: {
        NODE_ENV: process.env.NODE_ENV,
      },
    };

    res.status(200).json({
      success: true,
      data: info,
    });
  });

  /**
   * Ping endpoint
   */
  static ping = asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'pong',
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Metrics endpoint
   */
  static metrics = asyncHandler(async (req: Request, res: Response) => {
    // In a real implementation, this would return Prometheus metrics
    const memoryUsage = process.memoryUsage();

    const metrics = {
      process: {
        uptime: process.uptime(),
        memory_usage_bytes: memoryUsage.heapUsed,
        memory_total_bytes: memoryUsage.heapTotal,
        memory_rss_bytes: memoryUsage.rss,
      },
      requests: {
        total: 0, // Would come from request counter
        errors: 0, // Would come from error counter
      },
    };

    res.status(200).json({
      success: true,
      data: metrics,
    });
  });
}