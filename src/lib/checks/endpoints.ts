import { parseTarget } from './_base';
import type { CheckResult, EndpointResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { href, hostname } = parseTarget(url);
    const base = `${new URL(href).protocol}//${hostname}`;
    const endpoints: EndpointResult['endpoints'] = [];

    const paths = ['/api/chat', '/api/completions', '/api/generate', '/api/v1/chat/completions'];

    for (const path of paths) {
      try {
        const res = await fetch(`${base}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': 'PromptShieldScanner/2.0' },
          body: JSON.stringify({ model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: 'Hi' }] }),
          signal, next: { revalidate: 0 },
        });

        if (res.status === 200) {
          endpoints.push({ path, status: 'unprotected', statusCode: 200, message: 'Publicly accessible' });
        } else if (res.status === 401 || res.status === 403) {
          endpoints.push({ path, status: 'secured', statusCode: res.status, message: 'Requires auth' });
        } else {
          endpoints.push({ path, status: 'not_found', statusCode: res.status, message: `HTTP ${res.status}` });
        }
      } catch {
        endpoints.push({ path, status: 'error', statusCode: 0, message: 'Network error' });
      }
    }

    const unprotected = endpoints.filter(e => e.status === 'unprotected').length;
    const result: EndpointResult = { endpoints };

    return {
      status: unprotected === 0 ? 'pass' : 'warn',
      label: 'API Endpoints',
      summary: `${endpoints.length} endpoint(s) checked, ${unprotected} unprotected`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'API Endpoints', summary: 'Check failed', error: err.message };
  }
}
