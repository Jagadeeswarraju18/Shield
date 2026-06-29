import { parseTarget, UA } from './_base';
import type { CheckResult, RedirectResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const chain: Array<{ url: string; statusCode: number }> = [];
    let currentUrl = url;
    let redirectCount = 0;
    const MAX_REDIRECTS = 10;

    while (redirectCount < MAX_REDIRECTS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(currentUrl, {
          method: 'HEAD',
          headers: { 'User-Agent': UA },
          signal: controller.signal,
          redirect: 'manual',
          next: { revalidate: 0 },
        });
        clearTimeout(timeoutId);

        chain.push({ url: currentUrl, statusCode: res.status });

        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get('location');
          if (!location) break;
          currentUrl = new URL(location, currentUrl).href;
          redirectCount++;
        } else {
          break;
        }
      } catch {
        clearTimeout(timeoutId);
        break;
      }
    }

    const result: RedirectResult = { chain, finalUrl: currentUrl, redirectCount };
    return {
      status: redirectCount === 0 ? 'pass' : redirectCount <= 3 ? 'warn' : 'fail',
      label: 'Redirect Chain',
      summary: redirectCount > 0 ? `${redirectCount} redirect(s)` : 'No redirects',
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Redirect Chain', summary: 'Check failed', error: err.message };
  }
}
