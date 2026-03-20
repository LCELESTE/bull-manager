import { NextResponse } from 'next/server';
import { getJobsForQueue } from '@/lib/bullmq';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const serverId = searchParams.get('serverId');
  const queueName = searchParams.get('queueName');
  const statuses = searchParams.get('statuses')?.split(',');
  const startDateStr = searchParams.get('startDate');
  const endDateStr = searchParams.get('endDate');
  const minDurationMs = searchParams.get('minDurationMs') ? parseInt(searchParams.get('minDurationMs')!) : undefined;
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '100');

  if (!serverId || !queueName) {
    return NextResponse.json({ error: 'serverId and queueName are required' }, { status: 400 });
  }

  try {
    const startDate = startDateStr ? new Date(startDateStr) : undefined;
    const endDate = endDateStr ? new Date(endDateStr) : undefined;

    const result = await getJobsForQueue({
      serverId,
      queueName,
      statuses,
      startDate,
      endDate,
      minDurationMs,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
