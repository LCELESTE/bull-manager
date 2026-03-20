import Redis from 'ioredis';

const redis1Url = process.env.REDIS_1_URL || 'redis://localhost:6379';
const redis1Password = process.env.REDIS_1_PASSWORD;
const redis1Name = process.env.REDIS_1_NAME || 'Redis Server 1';

const redis2Url = process.env.REDIS_2_URL || 'redis://localhost:6380';
const redis2Password = process.env.REDIS_2_PASSWORD;
const redis2Name = process.env.REDIS_2_NAME || 'Redis Server 2';

const redis3Url = process.env.REDIS_3_URL || 'redis://localhost:6381';
const redis3Password = process.env.REDIS_3_PASSWORD;
const redis3Name = process.env.REDIS_3_NAME || 'Redis Server 3';

const createClient = (url: string, password: string | undefined, name: string) => {
  const options: any = { 
    maxRetriesPerRequest: null,
    lazyConnect: true,
    // Keep retrying but don't flood (max 5s between retries)
    retryStrategy: (times: number) => {
      const delay = Math.min(times * 1000, 5000);
      return delay;
    },
    // Increase command timeout for slow remote connections
    commandTimeout: 10000,
  };

  if (password) {
    options.password = password;
  }

  const client = new Redis(url, options);

  client.on('error', (err) => {
    // Only log once to avoid terminal flood, but we keep retrying
    if (client.status === 'reconnecting') {
       // Silently retry
    } else {
       console.warn(`[ioredis] Error on ${name}:`, err.message);
    }
  });

  client.on('connect', () => console.log(`[ioredis] ${name} connected`));
  client.on('ready', () => console.log(`[ioredis] ${name} is ready`));

  return client;
};

export const redisConnections = [
  { id: 'server-1', name: redis1Name, url: redis1Url, client: createClient(redis1Url, redis1Password, redis1Name) },
  { id: 'server-2', name: redis2Name, url: redis2Url, client: createClient(redis2Url, redis2Password, redis2Name) },
  { id: 'server-3', name: redis3Name, url: redis3Url, client: createClient(redis3Url, redis3Password, redis3Name) },
];

export function getRedisClient(serverId: string) {
  const connection = redisConnections.find((c) => c.id === serverId);
  if (!connection) {
    throw new Error(`Redis connection not found for server: ${serverId}`);
  }
  return connection.client;
}
