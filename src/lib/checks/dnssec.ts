import dns from 'dns';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, DnssecResult } from '@/types/scan';

const dnsPromises = dns.promises;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    let signed = false;
    const algorithms: string[] = [];

    try {
      const dsRecords = await withTimeout(dnsPromises.resolve(hostname, 'DS'), 5000);
      if (Array.isArray(dsRecords) && dsRecords.length > 0) {
        signed = true;
        (dsRecords as any[]).forEach((r: any) => {
          if (r.algorithm) algorithms.push(String(r.algorithm));
        });
      }
    } catch {}

    try {
      const dnskeyRecords = await withTimeout(dnsPromises.resolve(hostname, 'DNSKEY'), 5000);
      if (Array.isArray(dnskeyRecords) && dnskeyRecords.length > 0) {
        signed = true;
      }
    } catch {}

    const result: DnssecResult = { signed, algorithms: algorithms.length > 0 ? algorithms : undefined };
    return {
      status: signed ? 'pass' : 'warn',
      label: 'DNSSEC',
      summary: signed ? 'Signed' : 'Not signed',
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'DNSSEC', summary: 'Unable to determine', error: err.message };
  }
}
