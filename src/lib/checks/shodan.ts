import { parseTarget, httpGet } from './_base';
import type { CheckResult, ShodanResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  const SHODAN_API_KEY = process.env.SHODAN_API_KEY;
  if (!SHODAN_API_KEY) {
    return { status: 'skipped', label: 'Shodan', summary: 'Requires SHODAN_API_KEY env variable' };
  }

  try {
    const { hostname } = parseTarget(url);
    const res = await httpGet(`https://api.shodan.io/shodan/host/${hostname}?key=${SHODAN_API_KEY}`, { signal });

    const data = res.data;
    if (!data || data.error) {
      return { status: 'skipped', label: 'Shodan', summary: data?.error || 'No data' };
    }

    const result: ShodanResult = {
      ports: data.ports,
      hostnames: data.hostnames,
      org: data.org,
      isp: data.isp,
      country: data.country_name,
      city: data.city,
      vulnerabilities: data.vulns,
    };

    return {
      status: 'pass',
      label: 'Shodan',
      summary: `${result.ports?.length || 0} open port(s)${result.vulnerabilities ? `, ${result.vulnerabilities.length} vuln(s)` : ''}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'skipped', label: 'Shodan', summary: 'API error', error: err.message };
  }
}
