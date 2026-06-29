import { parseTarget, httpGet } from './_base';
import type { CheckResult, LocationResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);

    const ips = await fetch(`https://dns.google/resolve?name=${hostname}&type=A`, { signal, next: { revalidate: 0 } });
    const ipData = await ips.json();
    const ip = ipData?.Answer?.[0]?.data;

    if (!ip) return { status: 'error', label: 'Server Location', summary: 'Could not resolve IP', error: 'No IP found' };

    const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=lat,lon,city,region,country,countryCode,timezone,isp,org`, { signal, next: { revalidate: 0 } });
    const geo = await geoRes.json();

    if (geo?.lat === undefined) {
      return { status: 'warn', label: 'Server Location', summary: 'Location data unavailable', error: 'Geo lookup failed' };
    }

    const result: LocationResult = {
      lat: geo.lat, lon: geo.lon, city: geo.city, region: geo.region, country: geo.country,
      countryCode: geo.countryCode, timezone: geo.timezone, isp: geo.isp, org: geo.org,
    };

    return { status: 'pass', label: 'Server Location', summary: `${geo.city}, ${geo.country}`, details: result };
  } catch (err: any) {
    return { status: 'error', label: 'Server Location', summary: 'Lookup failed', error: err.message };
  }
}
