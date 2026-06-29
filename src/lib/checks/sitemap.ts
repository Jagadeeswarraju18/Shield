import { parseTarget, httpGet } from './_base';
import type { CheckResult, SitemapResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname, href } = parseTarget(url);
    const sitemapUrl = `${href.startsWith('https') ? 'https' : 'http'}://${hostname}/sitemap.xml`;
    const res = await httpGet(sitemapUrl, { signal });

    if (res.status !== 200) {
      return { status: 'warn', label: 'Sitemap', summary: 'Not found', details: { exists: false, urlCount: 0, urls: [] } };
    }

    const text = typeof res.data === 'string' ? res.data : '';
    const urls: string[] = [];
    const locRegex = /<loc>([^<]+)<\/loc>/gi;
    let match;
    while ((match = locRegex.exec(text)) !== null) {
      urls.push(match[1]);
    }

    const result: SitemapResult = { exists: true, urlCount: urls.length, urls: urls.slice(0, 100) };
    return {
      status: 'pass',
      label: 'Sitemap',
      summary: `${urls.length} URL(s) listed`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'Sitemap', summary: 'Not found', error: err.message };
  }
}
