import { connectDatabase } from '@safetrue/shared';
import { createCatalogApp, seedCatalogIfEmpty } from './app.js';

const { app, config, logger } = createCatalogApp();

async function start() {
  await connectDatabase(config.mongoUri, logger, 'safetrue_catalog');
  await seedCatalogIfEmpty(logger);
  app.listen(config.port, () => {
    logger.info('service_started', { port: config.port });
  });
}

start().catch((error) => {
  logger.error('service_startup_failed', { error: error.message });
  process.exit(1);
});
