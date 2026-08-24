import 'dotenv/config';
import { buildServer } from '@/config/server';
import { env } from '@/lib/env';
import { startNotificationWorker } from '@/queues/notification.queue';

// =================
// Server entry point
// Starts the Fastify HTTP server and the BullMQ notification worker
// =================

async function bootstrap() {
  const fastify = await buildServer();

  try {
    // Start the background notification worker (BullMQ)
    startNotificationWorker();

    await fastify.listen({ port: parseInt(env.PORT), host: '0.0.0.0' });
    console.log(`\n[Server] AgendaPro API running on http://localhost:${env.PORT}`);
    console.log(`[Server] API docs available at http://localhost:${env.PORT}/docs\n`);
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

bootstrap();
