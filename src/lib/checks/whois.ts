import net from 'net';
import psl from 'psl';
import { whoisDomain } from 'whoiser';
import { parseTarget, withTimeout, getBaseDomain, isIP } from './_base';
import type { CheckResult, WhoisResult } from '@/types/scan';

const TIMEOUT = 10000;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    if (isIP(hostname)) {
      return { status: 'skipped', label: 'Whois', summary: 'WHOIS applies to domains, not IP addresses' };
    }

    const domain = getBaseDomain(hostname);
    let results: any = {};

    try {
      results = await withTimeout(whoisDomain(domain, { follow: 2, timeout: 8000 }), TIMEOUT);
    } catch {}

    const pick = (obj: any, ...keys: string[]) => {
      for (const src of Object.values(obj)) {
        for (const key of keys) {
          const v = (src as any)?.[key];
          if (v === undefined || v === null) continue;
          if (typeof v === 'string' && !v.trim()) continue;
          if (Array.isArray(v) && !v.length) continue;
          return v;
        }
      }
      return undefined;
    };

    const cleanNs = (ns: any) => {
      if (!Array.isArray(ns)) return undefined;
      const out = [...new Set(ns.map((n: any) => String(n).trim().toLowerCase()).filter(Boolean))];
      return out.length ? out : undefined;
    };

    const domainName = pick(results, 'Domain Name') || domain;
    const registrar = pick(results, 'Registrar');
    const registrarUrl = pick(results, 'Registrar URL');
    const created = pick(results, 'Created Date', 'Creation Date');
    const updated = pick(results, 'Updated Date');
    const expires = pick(results, 'Expiry Date', 'Registry Expiry Date', 'Expiration Date');
    const nameservers = cleanNs(pick(results, 'Name Server'));
    const status_field = pick(results, 'Domain Status');
    const dnssec_field = pick(results, 'DNSSEC');

    if (!created && !registrar && !nameservers) {
      return { status: 'skipped', label: 'Whois', summary: 'No WHOIS data available for this domain' };
    }

    const result: WhoisResult = {
      domain: domainName,
      registrar: registrar ? String(registrar) : undefined,
      registrarUrl: registrarUrl ? String(registrarUrl) : undefined,
      created: created ? String(created) : undefined,
      updated: updated ? String(updated) : undefined,
      expires: expires ? String(expires) : undefined,
      nameservers: nameservers as string[] | undefined,
      status: status_field ? String(status_field) : undefined,
      dnssec: dnssec_field ? String(dnssec_field) : undefined,
    };

    return { status: 'pass', label: 'Whois', summary: `${registrar || 'Unknown registrar'}`, details: result };
  } catch (err: any) {
    return { status: 'error', label: 'Whois', summary: 'Lookup failed', error: err.message };
  }
}
