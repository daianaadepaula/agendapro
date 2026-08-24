import { Queue, Worker } from 'bullmq';
import { redis } from '@/lib/redis';
import type { PrismaClient } from '@prisma/client';

// =================
// Queue definition
// =================

export const NOTIFICATION_QUEUE_NAME = 'notifications';

export interface NotificationJobData {
  type: 'appointment_created' | 'appointment_confirmed' | 'appointment_cancelled' | 'appointment_completed';
  appointmentId: string;
  clientName: string;
  clientEmail: string;
  providerName: string;
  serviceName: string;
  date: string;
  startTime: string;
  endTime: string;
}

export const notificationQueue = new Queue<NotificationJobData>(NOTIFICATION_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: 100,
    removeOnFail: 200,
  },
});

// =================
// Worker — simulates sending email/webhook without blocking HTTP
// =================

export function startNotificationWorker() {
  const worker = new Worker<NotificationJobData>(
    NOTIFICATION_QUEUE_NAME,
    async (job) => {
      const { type, appointmentId, clientName, clientEmail, serviceName, date, startTime } = job.data;

      // Simulate async email/webhook dispatch
      console.log(
        `[NotificationWorker] type=${type} appointmentId=${appointmentId} → ${clientEmail}\n` +
        `  ${clientName} — ${serviceName} on ${date} at ${startTime}\n` +
        `  (Simulated email/webhook sent successfully)`
      );

      // In production, integrate with an email provider:
      // await emailProvider.send({ to: clientEmail, template: type, ...job.data });
      // or dispatch a webhook:
      // await fetch(WEBHOOK_URL, { method: 'POST', body: JSON.stringify(job.data) });
    },
    { connection: redis, concurrency: 5 }
  );

  worker.on('completed', (job) => {
    console.log(`[NotificationWorker] Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    if (job) {
      console.error(`[NotificationWorker] Job ${job.id} failed: ${err.message}`);
    }
  });

  return worker;
}

export async function enqueueNotification(data: NotificationJobData) {
  await notificationQueue.add(data.type, data);
}

export async function closeNotificationQueue() {
  await notificationQueue.close();
}
