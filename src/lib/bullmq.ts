import { Job, Queue } from 'bullmq';
import { redisConnections, getRedisClient } from './redis';

export interface QueueInfo {
  serverId: string;
  serverName: string;
  queueName: string;
}

export interface JobFilters {
  serverId: string;
  queueName: string;
  statuses?: string[];
  startDate?: Date;
  endDate?: Date;
  minDurationMs?: number; // minimum execution duration in ms
  page?: number;
  limit?: number;
}

export async function getQueuesAcrossServers(): Promise<QueueInfo[]> {
  const allQueues: QueueInfo[] = [];

  for (const server of redisConnections) {
    try {
      const client = server.client;
      console.log(`[BullMQ Service] Checking Server ${server.name} (Status: ${client.status})`);
      
      // If it's ended or closed, try to reconnect
      if (client.status === 'end') {
         console.warn(`[BullMQ Service] Connection to ${server.name} was closed. Retrying...`);
         await client.connect().catch(e => console.error(`[BullMQ Service] Reconnect failed for ${server.name}:`, e.message));
      }

      // Wait for connection if it's in a connecting state
      if (client.status === 'connecting' || client.status === 'reconnecting') {
         await new Promise((resolve) => {
           const timeout = setTimeout(resolve, 5000); // Wait up to 5s for first connection
           client.once('ready', () => {
             clearTimeout(timeout);
             resolve(true);
           });
           client.once('error', (err) => {
             clearTimeout(timeout);
             console.error(`[BullMQ Service] Connection error for ${server.name}:`, err.message);
             resolve(false);
           });
         });
      }

      // Explicitly ping to check auth and connectivity
      try {
        await Promise.race([
          client.ping(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Ping timeout')), 3000))
        ]);
        console.log(`[BullMQ Service] Ping successful for ${server.name}`);
      } catch (pingErr: any) {
        throw new Error(`Connectivity check failed: ${pingErr.message}`);
      }

      // Broaden discovery: look for any bull key to identify queues
      const allKeys = await Promise.race([
        client.keys('bull:*'),
        new Promise<string[]>((_, reject) => 
          setTimeout(() => reject(new Error('Redis operation timeout (5s)')), 5000)
        )
      ]);
      
      const queueSet = new Set<string>();
      for (const key of allKeys) {
        const parts = key.split(':');
        if (parts.length >= 2) {
          queueSet.add(parts[1]);
        }
      }
      
      const queueNames = Array.from(queueSet);
      console.log(`[BullMQ Service] Found ${queueNames.length} unique queue names on ${server.name} from ${allKeys.length} total keys`);
      
      for (const queueName of queueNames) {
        allQueues.push({
          serverId: server.id,
          serverName: server.name,
          queueName,
        });
      }
    } catch (error: any) {
      console.error(`[BullMQ Service] Skipping ${server.name}: ${error.message}`);
      // Continue to next server
    }
  }

  return allQueues;
}

export async function getJobsForQueue(filters: JobFilters) {
  const {
    serverId,
    queueName,
    statuses = ['completed', 'failed', 'active', 'waiting', 'delayed'],
    startDate,
    endDate,
    minDurationMs,
    page = 1,
    limit = 200, // fetch more so date filter has enough to work with
  } = filters;
  
  const client = getRedisClient(serverId);
  const queue = new Queue(queueName, { connection: client as any });

  // Fetch a larger batch with timeout
  console.log(`[BullMQ] Fetching jobs for ${queueName} on ${serverId} with statuses: ${statuses.join(',')}`);
  
  let jobs: Job[] = [];
  try {
    jobs = await Promise.race([
      queue.getJobs(statuses as any, 0, 2000, false),
      new Promise<Job[]>((_, reject) => 
        setTimeout(() => reject(new Error('Job fetch timeout (10s)')), 10000)
      )
    ]);
  } catch (err: any) {
    console.warn(`[BullMQ] Multi-status fetch failed for ${queueName}, trying individual statuses...`);
    // Fallback: fetch status by status
    for (const status of statuses) {
      const statusJobs = await queue.getJobs([status] as any, 0, 500, false);
      jobs = [...jobs, ...statusJobs];
    }
  }

  console.log(`[BullMQ] Fetched ${jobs.length} raw jobs from ${queueName}`);

  // Debug: inspect the first job's timestamps
  if (jobs.length > 0) {
    const j = jobs[0];
    console.log(`[BullMQ] Sample job from ${serverId}/${queueName}:`, {
      id: j.id,
      ts: j.timestamp,
      proc: j.processedOn,
      fin: j.finishedOn,
      currentFilter: { start: startDate?.getTime(), end: endDate?.getTime() }
    });
  }

  let filteredJobs = jobs;

  // Date filter: use the most relevant timestamp
  if (startDate || endDate) {
    const startTs = startDate?.getTime();
    const endTs = endDate?.getTime();

    filteredJobs = filteredJobs.filter((job) => {
      // Normalize to MS if it looks like it's in seconds (e.g. < 20,000,000,000)
      let ts = job.finishedOn || job.processedOn || job.timestamp;
      if (ts && ts < 20000000000) ts *= 1000; 
      
      if (startTs && ts < startTs) return false;
      if (endTs && ts > endTs) return false;
      return true;
    });
    console.log(`[BullMQ] ${filteredJobs.length} jobs remaining after date filter`);
  }

  // Duration filter
  if (minDurationMs != null && minDurationMs > 0) {
    filteredJobs = filteredJobs.filter((job) => {
      if (!job.finishedOn || !job.processedOn) return false;
      const duration = job.finishedOn - job.processedOn;
      return duration >= minDurationMs;
    });
    console.log(`[BullMQ] ${filteredJobs.length} jobs remaining after duration filter`);
  }

  // Sort by execution time (or creation time) descending
  filteredJobs.sort((a, b) => {
    const tsA = a.finishedOn || a.processedOn || a.timestamp;
    const tsB = b.finishedOn || b.processedOn || b.timestamp;
    return tsB - tsA;
  });

  // Paginate
  const start = (page - 1) * limit;
  const paginated = filteredJobs.slice(start, start + limit);
  console.log(`[BullMQ] Returning ${paginated.length} jobs (total filtered: ${filteredJobs.length})`);

  const result = paginated.map((job) => ({
    id: job.id,
    name: job.name,
    queueName: queueName,
    status: (job as any).status || 'unknown',
    timestamp: job.timestamp,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
    duration: job.finishedOn && job.processedOn ? job.finishedOn - job.processedOn : null,
    data: job.data,
    returnValue: job.returnvalue,
    stacktrace: job.stacktrace,
  }));

  // Clean up queue instance
  await queue.close();

  return { jobs: result, total: filteredJobs.length };
}

export async function clearJobsByDate(
  serverId: string,
  queueName: string,
  startDate: Date,
  endDate: Date
) {
  const client = getRedisClient(serverId);
  const queue = new Queue(queueName, { connection: client as any });
  
  const statuses: any[] = ['completed', 'failed', 'active', 'waiting', 'delayed'];
  const startTs = startDate.getTime();
  const endTs = endDate.getTime();

  let removedCount = 0;
  console.log(`[BullMQ] Clearing jobs for ${queueName} on ${serverId} from ${startDate.toISOString()} to ${endDate.toISOString()}`);

  for (const status of statuses) {
    // Fetch a large batch to clear
    const jobs = await queue.getJobs([status], 0, 5000, false);
    for (const job of jobs) {
      const timestamp = Number(job.timestamp);
      // Normalize to MS
      const ts = timestamp < 20000000000 ? timestamp * 1000 : timestamp;
      
      if (ts >= startTs && ts <= endTs) {
        try {
          await job.remove();
          removedCount++;
        } catch (e: any) {
          console.error(`[BullMQ] Failed to remove job ${job.id}:`, e.message);
        }
      }
    }
  }

  await queue.close();
  console.log(`[BullMQ] Successfully removed ${removedCount} jobs`);
  return { count: removedCount };
}
