import { Queue } from 'bullmq';
import Redis from 'ioredis';

const redis1 = new Redis('redis://localhost:6379', { maxRetriesPerRequest: null });
const redis2 = new Redis('redis://localhost:6380', { maxRetriesPerRequest: null });
const redis3 = new Redis('redis://localhost:6381', { maxRetriesPerRequest: null });

async function seed() {
  console.log('Seeding Redis 1...');
  const q1 = new Queue('emails', { connection: redis1 as any });
  await q1.add('send-welcome', { to: 'user@example.com', template: 'welcome' });
  await q1.add('send-newsletter', { to: 'all@example.com', subject: 'Weekly News' });
  await q1.close();

  console.log('Seeding Redis 2...');
  const q2 = new Queue('reports', { connection: redis2 as any });
  await q2.add('generate-monthly', { month: 'March', year: 2024 });
  await q2.add('export-csv', { type: 'users', format: 'csv' });
  await q2.close();

  console.log('Seeding Redis 3...');
  const q3 = new Queue('processing', { connection: redis3 as any });
  await q3.add('image-resize', { url: 'https://example.com/img.png', width: 800 });
  await q3.add('video-transcode', { id: 'vid123', format: 'mp4' });
  await q3.close();

  console.log('Done seeding!');
  process.exit(0);
}

seed().catch(console.error);
