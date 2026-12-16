import { connectDatabase } from '@safetrue/shared';
import { createNotificationApp } from './app.js';

const { httpServer, config, logger } = createNotificationApp();

async function start() {
  await connectDatabase(config.mongoUri, logger, 'safetrue_notifications');
  httpServer.listen(config.port, () => {
    logger.info('service_started', { port: config.port });
  });
}

start().catch((error) => {
  logger.error('service_startup_failed', { error: error.message });
  process.exit(1);
});
