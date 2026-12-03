import pino from 'pino';
import { join } from 'path';

const LOG_LEVELS = {
  ERROR: 'error',
  WARNING: 'warn',
  INFO: 'info',
  LOG: 'info',
} as const;

type LogLevel = keyof typeof LOG_LEVELS;

const LOG_DIR = join(process.cwd(), 'logs');

const transport = pino.transport({
  target: 'pino-roll',
  options: {
    file: join(LOG_DIR, 'app.log'),
    frequency: 'daily',
    dateFormat: 'yyyy-MM-dd',
    mkdir: true,
    limit: {
      count: 30,
    },
  },
});

const logger = pino(
  {
    level: process.env.LOG_LEVEL || 'info',
    formatters: {
      level: (label) => {
        return { level: label };
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  transport
);

export const logError = (message: string, error?: Error | unknown): void => {
  const errorData = error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : { message: JSON.stringify(error) };
  console.log(errorData)
  logger.error(errorData, message);
};

export const logWarning = (message: string, data?: Record<string, unknown>): void => {
  logger.warn(data || {}, message);
};

export const logInfo = (message: string, data?: Record<string, unknown>): void => {
  logger.info(data || {}, message);
};

export const log = (message: string, data?: Record<string, unknown>): void => {
  logger.info(data || {}, message);
};

export default logger;
