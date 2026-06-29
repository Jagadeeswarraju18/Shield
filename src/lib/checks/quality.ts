import { parseTarget, httpGet } from './_base';
import type { CheckResult, QualityResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const startTime = Date.now();
    const res = await httpGet(url, { signal });
    const loadTime = Date.now() - startTime;
    const html = typeof res.data === 'string' ? res.data : '';
    const pageSize = new TextEncoder().encode(html).length;

    const scriptCount = (html.match(/<script[\s>]/gi) || []).length;
    const cssCount = (html.match(/<link[^>]*rel=["']stylesheet["']/gi) || []).length;
    const imgCount = (html.match(/<img[\s>]/gi) || []).length;
    const requests = scriptCount + cssCount + imgCount + 1;

    const domSize = (html.match(/<[^>]+>/g) || []).length;

    let score = 100;
    if (pageSize > 500000) score -= 10;
    else if (pageSize > 100000) score -= 5;
    if (requests > 50) score -= 10;
    else if (requests > 20) score -= 5;
    if (loadTime > 3000) score -= 10;
    else if (loadTime > 1000) score -= 5;
    if (domSize > 2000) score -= 10;
    score = Math.max(score, 10);

    const result: QualityResult = {
      pageSize, requests, domSize, loadTime, score,
    };

    return {
      status: score >= 80 ? 'pass' : score >= 50 ? 'warn' : 'fail',
      label: 'Quality',
      summary: `Score ${score}/100 (${(pageSize / 1024).toFixed(1)}KB, ${requests} requests, ${loadTime}ms)`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Quality', summary: 'Check failed', error: err.message };
  }
}
