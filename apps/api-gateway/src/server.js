import { createGatewayApp } from './app.js';

const { app, config, logger } = createGatewayApp();

app.listen(config.port, () => {
  logger.info('api_gateway_started', {
    port: config.port,
    services: config.services,
  });
});
