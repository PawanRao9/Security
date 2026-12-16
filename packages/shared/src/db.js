import mongoose from 'mongoose';

/**
 * Connects Mongoose with clean error logging and graceful shutdown handling.
 */
export async function connectDatabase(mongoUri, logger, dbName) {
  mongoose.set('strictQuery', true);
  try {
    const options = dbName ? { dbName } : {};
    await mongoose.connect(mongoUri, options);
    logger?.info('mongodb_connected', { dbName: mongoose.connection.name });
    return mongoose.connection;
  } catch (error) {
    logger?.error('mongodb_connection_failed', { error: error.message });
    throw error;
  }
}

export function getDatabaseHealth() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    status: readyState === 1 ? 'up' : 'down',
    state: states[readyState] || 'unknown',
  };
}
