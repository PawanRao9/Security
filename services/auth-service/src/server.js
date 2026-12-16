import { connectDatabase } from '@safetrue/shared';
import { bootstrapAdminUser, createAuthApp } from './app.js';

const { app, config, logger } = createAuthApp();

async function start() {
  await connectDatabase(config.mongoUri, logger, 'safetrue_auth');
  await bootstrapAdminUser(logger);

  app.listen(config.port, () => {
    logger.info('service_started', { port: config.port });
  });
}

start().catch((error) => {
  logger.error('service_startup_failed', { error: error.message });
  process.exit(1);
});
