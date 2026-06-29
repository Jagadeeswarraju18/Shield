import dns from 'dns';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, DnsServerResult } from '@/types/scan';

const dnsPromises = dns.promises;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const nameservers = await withTimeout(dnsPromises.resolveNs(hostname), 5000);
    const results = await Promise.all(
      nameservers.map(async (ns) => {
        try {
          const ips = await dnsPromises.resolve4(ns);
          return { address: ips[0], hostname: ns };
        } catch {
          return { address: null, hostname: ns };
        }
      })
    );

    const result: DnsServerResult = { domain: hostname, dns: results };
    return { status: 'pass', label: 'DNS Servers', summary: `${results.length} nameserver(s)`, details: result };
  } catch (err: any) {
    return { status: 'warn', label: 'DNS Servers', summary: 'No nameservers found', error: err.message };
  }
}
