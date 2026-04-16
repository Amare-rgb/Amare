import { NextRequest, NextResponse } from 'next/server';
import { getVoiceCommands, saveVoiceCommand } from '@/app/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { command, action_executed, status = 'success' } = await request.json();

    if (!command || !action_executed) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const logEntry = await saveVoiceCommand(command, action_executed);
    return NextResponse.json({ success: true, data: logEntry });
  } catch (error) {
    console.error('[API] Error:', error);
    return NextResponse.json({ error: 'Failed to log command' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const logs = await getVoiceCommands(50);
    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    console.error('[API] Error:', error);
    return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
  }
}