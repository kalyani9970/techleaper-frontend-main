/**
 * Enterprise Tiered Logging Service
 * Handles unified console output styling and remote telemetry logging in production environments.
 */

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

class LoggingService {
  constructor() {
    // Read configured log level from Vite env variables
    const configLevel = import.meta.env.VITE_LOG_LEVEL || 'INFO';
    this.currentLevel =
      LOG_LEVELS[configLevel] !== undefined ? LOG_LEVELS[configLevel] : LOG_LEVELS.INFO;
    this.isProd = import.meta.env.PROD;
  }

  /**
   * Log formatted debug diagnostics
   */
  debug(context, message, ...args) {
    if (this.currentLevel <= LOG_LEVELS.DEBUG) {
      console.info(
        `%c[DEBUG] [${context}] %c${message}`,
        'color: #06b6d4; font-weight: bold;',
        'color: #94a3b8;',
        ...args
      );
    }
  }

  /**
   * Log standard info milestones
   */
  info(context, message, ...args) {
    if (this.currentLevel <= LOG_LEVELS.INFO) {
      console.info(
        `%c[INFO] [${context}] %c${message}`,
        'color: #6366f1; font-weight: bold;',
        'color: #f8fafc;',
        ...args
      );
    }
  }

  /**
   * Log system warnings
   */
  warn(context, message, ...args) {
    if (this.currentLevel <= LOG_LEVELS.WARN) {
      console.warn(
        `%c[WARN] [${context}] %c${message}`,
        'color: #f59e0b; font-weight: bold;',
        'color: #e2e8f0;',
        ...args
      );
    }
  }

  /**
   * Log high severity system faults and trigger analytics dispatch in production
   */
  error(context, message, error = null, ...args) {
    if (this.currentLevel <= LOG_LEVELS.ERROR) {
      console.error(
        `%c[ERROR] [${context}] %c${message}`,
        'color: #ef4444; font-weight: bold;',
        'color: #f8fafc;',
        error ? `\nStack trace:\n${error.stack || error}` : '',
        ...args
      );

      // In production, offload diagnostics to remote analytics endpoints (e.g. Sentry/Datadog)
      if (this.isProd) {
        this.dispatchRemoteTelemetry(context, message, error);
      }
    }
  }

  /**
   * Mock offload telemetry function for remote trace collection
   */
  dispatchRemoteTelemetry(context, message, error) {
    // In a real system, send this through a non-blocking background fetch call
    const payload = {
      context,
      message,
      stack: error ? error.stack : 'N/A',
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
    };

    // Attempt non-blocking beacon send (standard standard Web API for analytics)
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      //navigator.sendBeacon('/api/telemetry/logs', blob);
    }
  }
}

export const logger = new LoggingService();
export default logger;
