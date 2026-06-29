import { parseTarget, httpGet } from './_base';
import type { CheckResult, CorsResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { href } = parseTarget(url);
    const res = await httpGet(href, { signal });

    const allowOrigin = res.headers.get('access-control-allow-origin');
    const allowMethods = res.headers.get('access-control-allow-methods');
    const wildcard = allowOrigin === '*';

    const result: CorsResult = {
      wildcard,
      allowedOrigins: allowOrigin || undefined,
      allowedMethods: allowMethods || undefined,
    };

    return {
      status: wildcard ? 'warn' : 'pass',
      label: 'CORS',
      summary: wildcard ? 'Wildcard origin (*) set' : (allowOrigin ? `Origin: ${allowOrigin}` : 'No CORS headers'),
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'CORS', summary: 'Check failed', error: err.message };
  }
}
