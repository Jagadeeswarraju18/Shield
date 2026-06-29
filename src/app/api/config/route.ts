import { NextResponse } from 'next/server';
import { getConfig, updateConfig } from '@/lib/db';

export async function GET() {
  const config = getConfig();
  return NextResponse.json({ config });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const config = await updateConfig(body);
    return NextResponse.json({ config });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
