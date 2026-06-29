import { parseTarget, httpGet } from './_base';
import type { CheckResult, HstsResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await httpGet(url, { signal });
    const hstsHeader = res.headers.get('strict-transport-security');
    if (!hstsHeader) {
      return { status: 'warn', label: 'HSTS', summary: 'Not enabled', details: { enabled: false } };
    }

    const maxAge = parseInt(hstsHeader.match(/max-age=(\d+)/)?.[1] || '0', 10);
    const includeSubDomains = hstsHeader.includes('includeSubDomains');
    const preload = hstsHeader.includes('preload');

    let preloadStatus: 'eligible' | 'pending' | 'listed' | 'unknown' = 'unknown';
    try {
      const preloadRes = await fetch(`https://hstspreload.org/api/v2/status?domain=${encodeURIComponent(parseTarget(url).hostname)}`, { signal, next: { revalidate: 0 } });
      const preloadData = await preloadRes.json();
      if (preloadData.status === 'preloaded') preloadStatus = 'listed';
      else if (preloadData.status === 'pending') preloadStatus = 'pending';
      else if (preloadData.status === 'eligible') preloadStatus = 'eligible';
    } catch {}

    const result: HstsResult = { enabled: true, includeSubDomains, preload, maxAge, preloadStatus };
    return {
      status: maxAge >= 31536000 && includeSubDomains ? 'pass' : 'warn',
      label: 'HSTS',
      summary: `Enabled${preloadStatus === 'listed' ? ' (preloaded)' : ''}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'HSTS', summary: 'Check failed', error: err.message };
  }
}
