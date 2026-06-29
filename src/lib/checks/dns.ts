import dns from 'dns';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, DnsRecord } from '@/types/scan';

const dnsPromises = dns.promises;

const RECORD_TYPES = ['A', 'AAAA', 'MX', 'NS', 'CNAME', 'TXT'] as const;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const allRecords: DnsRecord[] = [];

    for (const type of RECORD_TYPES) {
      try {
        const records = await withTimeout(
          dnsPromises.resolve(hostname, type) as Promise<any>,
          4000
        );
        if (type === 'MX') {
          (records as dns.MxRecord[]).forEach(r => allRecords.push({ type, name: hostname, value: `${r.exchange} (priority ${r.priority})` }));
        } else if (type === 'TXT') {
          (records as string[][]).forEach(r => allRecords.push({ type, name: hostname, value: r.join(' ') }));
        } else if (type === 'NS') {
          (records as string[]).forEach(r => allRecords.push({ type, name: hostname, value: r }));
        } else {
          (records as string[]).forEach(r => allRecords.push({ type, name: hostname, value: r }));
        }
      } catch {}
    }

    if (allRecords.length === 0) {
      return { status: 'warn', label: 'DNS Records', summary: 'No DNS records found', details: { records: [] } };
    }

    return { status: 'pass', label: 'DNS Records', summary: `${allRecords.length} records (${allRecords.filter(r => r.type === 'A').length} A, ${allRecords.filter(r => r.type === 'AAAA').length} AAAA, ${allRecords.filter(r => r.type === 'MX').length} MX)`, details: { records: allRecords } };
  } catch (err: any) {
    return { status: 'error', label: 'DNS Records', summary: 'Lookup failed', error: err.message };
  }
}
