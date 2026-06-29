import { parseTarget, httpGet } from './_base';
import type { CheckResult, FirewallResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { href } = parseTarget(url);
    const res = await httpGet(href, { signal });
    const headers = res.headers;

    const checks: Array<{ name: string; detect: () => boolean }> = [
      { name: 'Cloudflare', detect: () => headers.get('server')?.includes('cloudflare') || false },
      { name: 'AWS WAF', detect: () => headers.get('x-powered-by')?.includes('AWS Lambda') || false },
      { name: 'Akamai', detect: () => headers.get('server')?.includes('Akamai') || false },
      { name: 'Sucuri', detect: () => headers.get('server')?.includes('Sucuri') || headers.has('x-sucuri-id') || false },
      { name: 'F5 BIG-IP', detect: () => headers.get('server')?.includes('BIG-IP') || false },
      { name: 'Fortinet FortiWeb', detect: () => headers.get('server')?.includes('FortiWeb') || false },
      { name: 'Imperva', detect: () => headers.get('server')?.includes('Imperva') || false },
      { name: 'Barracuda', detect: () => headers.get('server')?.includes('Barracuda') || false },
      { name: 'DDoS-Guard', detect: () => headers.get('server')?.includes('ddos-guard') || false },
      { name: 'NAXSI', detect: () => headers.get('server')?.includes('NAXSI') || false },
      { name: 'Safe3WAF', detect: () => headers.get('server')?.includes('Safe3') || false },
    ];

    const detected: string[] = [];
    let wafName: string | undefined;

    for (const check of checks) {
      if (check.detect()) {
        detected.push(check.name);
        if (!wafName) wafName = check.name;
      }
    }

    const result: FirewallResult = {
      hasWaf: detected.length > 0,
      waf: wafName,
      detectedBy: detected,
    };

    return {
      status: detected.length > 0 ? 'pass' : 'warn',
      label: 'Firewall / WAF',
      summary: detected.length > 0 ? `${wafName} detected` : 'No WAF detected',
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'Firewall / WAF', summary: 'Check failed', error: err.message };
  }
}
