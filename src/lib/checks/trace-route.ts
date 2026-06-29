import { parseTarget } from './_base';
import type { CheckResult, TraceRouteResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);

    let hops: Array<{ ip: string; time: number }> = [];
    let timeTaken = 0;

    try {
      const { execFile } = await import('child_process');
      const start = Date.now();

      const stdout = await new Promise<string>((resolve, reject) => {
        execFile('tracert', ['-h', '15', '-w', '1000', hostname], { timeout: 15000 }, (err, stdout) => {
          if (err && !stdout) { reject(err); return; }
          resolve(stdout || '');
        });
      });

      timeTaken = Date.now() - start;

      const lines = stdout.split('\n');
      for (const line of lines) {
        const m = line.match(/^\s*(\d+)\s+<?\s*(\d+)\s*ms\s+(\d+)\s*ms\s+(\d+)\s*ms\s+([\d.]+)/);
        if (m) {
          hops.push({ ip: m[5], time: parseInt(m[2], 10) });
        }
      }
    } catch {
      try {
        const { execFile } = await import('child_process');

        const start = Date.now();
        const stdout = await new Promise<string>((resolve, reject) => {
          execFile('traceroute', ['-q', '1', '-n', '-w', '2', hostname], { timeout: 15000 }, (err, stdout) => {
            if (err && !stdout) { reject(err); return; }
            resolve(stdout || '');
          });
        });
        timeTaken = Date.now() - start;

        stdout.split('\n').forEach(line => {
          const m = line.match(/^\s*\d+\s+([\d.]+|\S*::\S*)\s+([\d.]+)\s*ms/);
          if (m) hops.push({ ip: m[1], time: Number(m[2]) });
        });
      } catch {
        return { status: 'skipped', label: 'Traceroute', summary: 'Traceroute binary not available in this environment' };
      }
    }

    if (hops.length === 0) {
      return { status: 'skipped', label: 'Traceroute', summary: 'No hops returned' };
    }

    const result: TraceRouteResult = { hops, timeTaken };
    return { status: 'pass', label: 'Traceroute', summary: `${hops.length} hops in ${timeTaken}ms`, details: result };
  } catch (err: any) {
    return { status: 'skipped', label: 'Traceroute', summary: 'Unavailable', error: err.message };
  }
}
