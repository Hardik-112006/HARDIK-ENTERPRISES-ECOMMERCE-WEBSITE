import { createApp } from './app.js';
import { env } from './config/env.js';
import { closePool, verifyDatabaseConnection } from './config/db.js';

async function startServer() {
  try {
    const dbInfo = await verifyDatabaseConnection();
    console.log(`PostgreSQL connected: ${dbInfo.database_name} (${dbInfo.server_time})`);

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`Hardik Enterprises API listening on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log('Shutting down server...');
      server.close(async () => {
        await closePool();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to connect to PostgreSQL before starting server:', err.message);
    process.exit(1);
  }
}

startServer();
