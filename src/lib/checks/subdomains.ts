import psl from 'psl';
import { parseTarget, httpGet, withTimeout, getBaseDomain, isIP } from './_base';
import type { CheckResult, SubdomainsResult } from '@/types/scan';

const MAX_SUBDOMAINS = 500;
const SOURCE_TIMEOUT = 6000;
const HOSTNAME_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    if (isIP(hostname)) {
      return { status: 'skipped', label: 'Subdomains', summary: 'Only applies to domain names' };
    }

    const domain = getBaseDomain(hostname);
    if (!domain || !domain.includes('.')) {
      return { status: 'skipped', label: 'Subdomains', summary: 'Could not resolve registrable domain' };
    }

    const suffix = `.${domain}`;
    const sieve = (names: string[]) => [...new Set(
      names.filter(n => typeof n === 'string')
        .map(n => n.trim().toLowerCase().replace(/^\*\./, ''))
        .filter(n => n && n !== domain && n.endsWith(suffix) && HOSTNAME_RE.test(n))
    )].sort();

    let subdomains: string[] = [];

    try {
      const crtRes = await withTimeout(
        httpGet(`https://crt.sh/?q=%.${domain}&output=json`, { signal }),
        SOURCE_TIMEOUT
      );
      if (Array.isArray(crtRes.data)) {
        const names = crtRes.data.flatMap((row: any) => String(row?.name_value ?? '').split('\n'));
        subdomains = sieve(names);
      }
    } catch {}

    if (subdomains.length === 0) {
      try {
        const htRes = await withTimeout(
          httpGet(`https://api.hackertarget.com/hostsearch/?q=${domain}`, { signal }),
          SOURCE_TIMEOUT
        );
        if (typeof htRes.data === 'string' && !/error|api count/i.test(htRes.data)) {
          const names = htRes.data.split('\n').map(line => line.split(',')[0]);
          subdomains = sieve(names);
        }
      } catch {}
    }

    if (subdomains.length === 0) {
      return { status: 'warn', label: 'Subdomains', summary: 'No subdomains found', details: { domain, count: 0, subdomains: [], source: '' } };
    }

    const result: SubdomainsResult = {
      domain,
      count: subdomains.length,
      truncated: subdomains.length > MAX_SUBDOMAINS,
      subdomains: subdomains.slice(0, MAX_SUBDOMAINS),
      source: 'crt.sh / hackertarget',
    };

    return { status: 'pass', label: 'Subdomains', summary: `${subdomains.length} subdomain(s) found`, details: result };
  } catch (err: any) {
    return { status: 'warn', label: 'Subdomains', summary: 'Lookup failed', error: err.message };
  }
}
