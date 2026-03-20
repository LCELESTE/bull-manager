import { NextResponse } from 'next/server';
import { getQueuesAcrossServers } from '@/lib/bullmq';

export async function GET() {
  try {
    const queues = await getQueuesAcrossServers();
    return NextResponse.json(queues);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
