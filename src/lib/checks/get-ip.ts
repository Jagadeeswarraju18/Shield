import dns from 'dns';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, IpInfoResult } from '@/types/scan';

const dnsPromises = dns.promises;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const ips = await withTimeout(dnsPromises.resolve4(hostname), 5000);
    const ip = ips[0];

    const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=query,country,countryCode,region,city,lat,lon,isp,org,as,timezone`, {
      signal, next: { revalidate: 0 }
    });
    const geo = await geoRes.json();

    let hostnamePtr = '';
    try {
      const ptrs = await withTimeout(dnsPromises.reverse(ip), 3000);
      hostnamePtr = ptrs[0] || '';
    } catch {}

    const result: IpInfoResult = {
      ip: geo.query || ip,
      hostname: hostnamePtr || undefined,
      city: geo.city || undefined,
      region: geo.region || undefined,
      country: geo.country || undefined,
      countryCode: geo.countryCode || undefined,
      lat: geo.lat || undefined,
      lon: geo.lon || undefined,
      isp: geo.isp || undefined,
      org: geo.org || undefined,
      asn: geo.as || undefined,
      timezone: geo.timezone || undefined,
    };

    return { status: 'pass', label: 'IP Info', summary: `${result.ip} (${result.city || result.country || 'Unknown'})`, details: result };
  } catch (err: any) {
    if (err?.code === 'ENOTFOUND') return { status: 'error', label: 'IP Info', summary: 'Domain not found', error: err.message };
    return { status: 'error', label: 'IP Info', summary: 'Lookup failed', error: err.message };
  }
}
