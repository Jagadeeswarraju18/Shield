import { NextRequest } from 'next/server';
import { handleProxyRequest } from '@/lib/proxyHandler';

// Handle incoming POST requests targeting /api/v1/chat/completions or other endpoints
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ route: string[] }> }
) {
  const params = await context.params;
  return handleProxyRequest(req, params);
}

// CORS Preflight handler
export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-promptshield-cache, x-promptshield-latency',
    },
  });
}
