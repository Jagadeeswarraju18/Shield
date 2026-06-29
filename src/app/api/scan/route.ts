import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { runAllChecks } from '@/lib/orchestrator';
import { setScan } from '@/lib/scan-cache';
import { saveScanToHistory } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_SCAN_SECONDS = 120;

process.on('unhandledRejection', (reason) => {
  console.error('[scan-route] Unhandled rejection:', reason);
});

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const url = searchParams.get('url');

  if (!url) {
    return Response.json({ error: 'URL query parameter is required' }, { status: 400 });
  }

  let targetUrl = url.trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = `https://${targetUrl}`;
  }

  try {
    const parsed = new URL(targetUrl);
    if (!parsed.hostname || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '0.0.0.0') {
      return Response.json({ error: 'Invalid hostname' }, { status: 400 });
    }
  } catch {
    return Response.json({ error: 'Invalid URL format' }, { status: 400 });
  }

  const scanId = crypto.createHash('sha256').update(targetUrl + Date.now()).digest('hex').slice(0, 12);
  const abortController = new AbortController();

  req.signal.addEventListener('abort', () => abortController.abort());
  const timeout = setTimeout(() => abortController.abort(new Error('Scan timed out')), MAX_SCAN_SECONDS * 1000);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: any) => {
        try {
          if (!abortController.signal.aborted) {
            const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
            controller.enqueue(encoder.encode(msg));
          }
        } catch {}
      };

      try {
        const report = await runAllChecks(targetUrl, scanId, sendEvent, abortController.signal).catch((e) => {
          sendEvent('scan-error', { error: e?.message || 'Scan failed' });
          return null;
        });
        if (report && !abortController.signal.aborted) {
          setScan(scanId, report);
          const failedCount = report.summary.failed + report.summary.errors;
          saveScanToHistory({
            id: scanId,
            url: targetUrl,
            score: report.score,
            grade: report.grade,
            timestamp: new Date().toISOString(),
            vulnerabilitiesCount: failedCount
          }).catch(err => console.error('Failed to save scan to history:', err));
        }
      } catch (err: any) {
        if (abortController.signal.aborted) {
          sendEvent('scan-complete', {
            scanId,
            timedOut: true,
            summary: { total: 0, passed: 0, warnings: 0, failed: 0, errors: 0, skipped: 0 },
            score: 0,
            grade: 'F',
            financialRiskUSDHour: 0,
          });
        } else {
          sendEvent('scan-error', { error: err?.message || 'Unknown error' });
        }
      } finally {
        clearTimeout(timeout);
        try { controller.close(); } catch {}
      }
    },
    cancel() {
      abortController.abort();
      clearTimeout(timeout);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
