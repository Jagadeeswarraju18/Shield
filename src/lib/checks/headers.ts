import { httpGet } from './_base';
import type { CheckResult, HeaderResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await httpGet(url, { signal });
    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => { headers[key] = value; });

    const result: HeaderResult = {
      headers,
      server: headers['server'] || undefined,
      poweredBy: headers['x-powered-by'] || undefined,
    };

    const count = Object.keys(headers).length;
    return { status: 'pass', label: 'HTTP Headers', summary: `${count} headers returned`, details: result };
  } catch (err: any) {
    return { status: 'error', label: 'HTTP Headers', summary: 'Fetch failed', error: err.message };
  }
}
