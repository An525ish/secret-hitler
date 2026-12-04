import { loadEnv } from './config/env.ts';
import { createServer } from './server.ts';
import { logger } from './utils/logger.ts';

const env = loadEnv();
const server = createServer(env);
const port = await server.listen();
logger.info('server listening', { port, origins: env.WEB_ORIGIN.join(',') });

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('shutting down', { signal });
  await server.close();
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => logger.error('unhandled rejection', reason));
process.on('uncaughtException', (error) => {
  logger.error('uncaught exception', error);
  process.exit(1);
});
