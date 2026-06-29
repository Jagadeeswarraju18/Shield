import { parseTarget, httpGet } from './_base';
import type { CheckResult, SecurityTxtResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname, href } = parseTarget(url);
    const secUrl = `${href.startsWith('https') ? 'https' : 'http'}://${hostname}/.well-known/security.txt`;
    const res = await httpGet(secUrl, { signal });

    if (res.status !== 200) {
      return { status: 'warn', label: 'security.txt', summary: 'Not found', details: { exists: false, fields: {} } };
    }

    const text = typeof res.data === 'string' ? res.data : '';
    const fields: Record<string, string> = {};
    text.split('\n').forEach(line => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key && val) fields[key] = val;
      }
    });

    const result: SecurityTxtResult = { exists: true, fields };
    return { status: 'pass', label: 'security.txt', summary: Object.keys(fields).length > 0 ? 'Found' : 'Found (empty)', details: result };
  } catch (err: any) {
    return { status: 'warn', label: 'security.txt', summary: 'Not found', error: err.message };
  }
}
