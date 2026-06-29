import { parseTarget, httpGet } from './_base';
import type { CheckResult, LinkedPageResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { href } = parseTarget(url);
    const res = await httpGet(href, { signal });
    const html = typeof res.data === 'string' ? res.data : '';
    const { hostname } = parseTarget(url);

    const internalDomains = new Set<string>();
    const externalDomains = new Set<string>();
    let internalCount = 0;
    let externalCount = 0;
    let brokenCount = 0;

    const linkRegex = /<a[^>]*href=["']([^"']+)["']/gi;
    let match;
    while ((match = linkRegex.exec(html)) !== null) {
      let link = match[1];
      if (link.startsWith('#') || link.startsWith('javascript:') || link.startsWith('mailto:')) continue;
      try {
        const linkUrl = new URL(link, href);
        if (linkUrl.hostname === hostname) {
          internalCount++;
          internalDomains.add(linkUrl.pathname);
        } else {
          externalCount++;
          externalDomains.add(linkUrl.hostname);
        }
      } catch {}
    }

    const result: LinkedPageResult = {
      internalLinks: internalCount,
      externalLinks: externalCount,
      internalDomains: Array.from(internalDomains).slice(0, 20),
      externalDomains: Array.from(externalDomains).slice(0, 20),
      brokenLinks: brokenCount,
    };

    return { status: 'pass', label: 'Linked Pages', summary: `${internalCount} internal, ${externalCount} external links`, details: result };
  } catch (err: any) {
    return { status: 'error', label: 'Linked Pages', summary: 'Parse failed', error: err.message };
  }
}
