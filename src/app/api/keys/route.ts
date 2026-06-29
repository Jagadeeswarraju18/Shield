import { NextResponse } from 'next/server';
import { readDb, addApiKey, deleteApiKey } from '@/lib/db';

export async function GET() {
  const db = readDb();
  return NextResponse.json({ apiKeys: db.apiKeys });
}

export async function POST(req: Request) {
  try {
    const { name, rateLimit, maxCredits } = await req.json();
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    const newKey = await addApiKey(name, Number(rateLimit) || 30, Number(maxCredits) || 50.0);
    return NextResponse.json({ key: newKey });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }
    const deleted = await deleteApiKey(id);
    return NextResponse.json({ success: deleted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
