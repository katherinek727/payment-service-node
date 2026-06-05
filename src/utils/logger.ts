import { config } from '../config';

/**
 * Log levels
 */
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

/**
 * Log entry interface
 */
interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  error?: Error;
}

/**
 * Logger configuration
 */
interface LoggerConfig {
  level: LogLevel;
  enableColors: boolean;
  enableTimestamp: boolean;
}

/**
 * Logger class
 */
export class Logger {
  private static instance: Logger;
  private config: LoggerConfig;

  private constructor() {
    this.config = {
      level: this.getLogLevelFromEnv(),
      enableColors: config.isDevelopment,
      enableTimestamp: true,
    };
  }

  /**
   * Get singleton instance
   */
  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Parse log level from environment
   */
  private getLogLevelFromEnv(): LogLevel {
    const level = config.server.logLevel.toLowerCase();
    
    switch (level) {
      case 'error':
        return LogLevel.ERROR;
      case 'warn':
        return LogLevel.WARN;
      case 'info':
        return LogLevel.INFO;
      case 'debug':
        return LogLevel.DEBUG;
      default:
        return LogLevel.INFO;
    }
  }

  /**
   * Check if level should be logged
   */
  private shouldLog(level: LogLevel): boolean {
    const levelPriority = {
      [LogLevel.ERROR]: 4,
      [LogLevel.WARN]: 3,
      [LogLevel.INFO]: 2,
      [LogLevel.DEBUG]: 1,
    };

    const currentPriority = levelPriority[this.config.level] || 2;
    const messagePriority = levelPriority[level] || 2;

    return messagePriority >= currentPriority;
  }

  /**
   * Format log entry
   */
  private formatLogEntry(entry: LogEntry): string {
    const parts: string[] = [];

    if (this.config.enableTimestamp) {
      parts.push(`[${entry.timestamp}]`);
    }

    const levelLabel = entry.level.toUpperCase().padEnd(5);
    
    if (this.config.enableColors) {
      const colors = {
        [LogLevel.ERROR]: '\x1b[31m', // Red
        [LogLevel.WARN]: '\x1b[33m',  // Yellow
        [LogLevel.INFO]: '\x1b[32m',  // Green
        [LogLevel.DEBUG]: '\x1b[36m', // Cyan
      };
      
      parts.push(`${colors[entry.level]}${levelLabel}\x1b[0m`);
    } else {
      parts.push(levelLabel);
    }

    parts.push(entry.message);

    if (entry.context && Object.keys(entry.context).length > 0) {
      parts.push(JSON.stringify(entry.context, null, 2));
    }

    if (entry.error) {
      parts.push(`\nError: ${entry.error.message}`);
      if (entry.error.stack) {
        parts.push(`Stack: ${entry.error.stack}`);
      }
    }

    return parts.join(' ');
  }

  /**
   * Log method
   */
  private log(level: LogLevel, message: string, context?: Record<string, any>, error?: Error): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      error,
    };

    const formatted = this.formatLogEntry(entry);
    console.log(formatted);
  }

  /**
   * Log error
   */
  error(message: string, error?: Error, context?: Record<string, any>): void {
    this.log(LogLevel.ERROR, message, context, error);
  }

  /**
   * Log warning
   */
  warn(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, context);
  }

  /**
   * Log info
   */
  info(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, context);
  }

  /**
   * Log debug
   */
  debug(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  /**
   * Set log level
   */
  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  /**
   * Enable/disable colors
   */
  setEnableColors(enable: boolean): void {
    this.config.enableColors = enable;
  }

  /**
   * Enable/disable timestamp
   */
  setEnableTimestamp(enable: boolean): void {
    this.config.enableTimestamp = enable;
  }
}

/**
 * Singleton logger instance
 */
export const logger = Logger.getInstance();

/**
 * Convenience functions
 */
export const log = {
  error: (message: string, error?: Error, context?: Record<string, any>) => 
    logger.error(message, error, context),
  warn: (message: string, context?: Record<string, any>) => 
    logger.warn(message, context),
  info: (message: string, context?: Record<string, any>) => 
    logger.info(message, context),
  debug: (message: string, context?: Record<string, any>) => 
    logger.debug(message, context),
};