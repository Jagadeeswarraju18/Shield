import { parseTarget, httpGet } from './_base';
import type { CheckResult, CrawlRuleResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname, href } = parseTarget(url);
    const robotsUrl = `${href.startsWith('https') ? 'https' : 'http'}://${hostname}/robots.txt`;
    const res = await httpGet(robotsUrl, { signal });

    if (res.status !== 200 || typeof res.data !== 'string' || res.data.startsWith('<!DOCTYPE') || res.data.startsWith('<html')) {
      return { status: 'warn', label: 'robots.txt', summary: 'Not found', details: { exists: false } };
    }

    const text = res.data as string;
    const disallowedPaths: string[] = [];
    const allowedPaths: string[] = [];
    const sitemaps: string[] = [];
    const userAgents: string[] = [];
    let crawlDelay: number | undefined;

    text.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed.startsWith('User-agent:')) userAgents.push(trimmed.split(':')[1]?.trim() || '');
      if (trimmed.startsWith('Disallow:')) disallowedPaths.push(trimmed.split(':').slice(1).join(':').trim());
      if (trimmed.startsWith('Allow:')) allowedPaths.push(trimmed.split(':').slice(1).join(':').trim());
      if (trimmed.startsWith('Sitemap:')) sitemaps.push(trimmed.split(':').slice(1).join(':').trim());
      if (trimmed.startsWith('Crawl-delay:')) crawlDelay = parseInt(trimmed.split(':')[1]?.trim() || '0', 10);
    });

    const result: CrawlRuleResult = { exists: true, disallowedPaths, allowedPaths, crawlDelay, sitemaps, userAgents };
    return {
      status: 'pass',
      label: 'robots.txt',
      summary: `${disallowedPaths.length} disallowed path(s), ${sitemaps.length} sitemap(s)`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'robots.txt', summary: 'Not found', error: err.message };
  }
}
