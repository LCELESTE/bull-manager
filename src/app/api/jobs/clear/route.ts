import { NextRequest, NextResponse } from 'next/server';
import { clearJobsByDate } from '@/lib/bullmq';

export async function POST(req: NextRequest) {
  try {
    const { serverId, queueName, startDate, endDate } = await req.json();

    if (!serverId || !queueName || !startDate || !endDate) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const { count } = await clearJobsByDate(
      serverId,
      queueName,
      new Date(startDate),
      new Date(endDate)
    );

    return NextResponse.json({ success: true, count });
  } catch (error: any) {
    console.error('[API] Failed to clear jobs:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
