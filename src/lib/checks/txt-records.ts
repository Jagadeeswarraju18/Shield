import dns from 'dns';
import { parseTarget, withTimeout, getBaseDomain, isIP } from './_base';
import type { CheckResult, TxtRecordResult } from '@/types/scan';

const dnsPromises = dns.promises;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const records: Array<{ name: string; value: string }> = [];

    try {
      const txtRecords = await withTimeout(dnsPromises.resolveTxt(hostname), 5000);
      txtRecords.forEach(txt => {
        const value = txt.join(' ');
        records.push({ name: hostname, value });
      });
    } catch {}

    let spf: string | undefined;
    let dkim: string | undefined;
    let dmarc: string | undefined;

    for (const r of records) {
      if (r.value.startsWith('v=spf1')) spf = r.value;
      if (r.value.startsWith('v=DKIM1')) dkim = r.value;
    }

    try {
      const dmarcRecords = await withTimeout(dnsPromises.resolveTxt(`_dmarc.${hostname}`), 5000);
      dmarcRecords.forEach(txt => {
        const value = txt.join(' ');
        records.push({ name: `_dmarc.${hostname}`, value });
        if (value.startsWith('v=DMARC1')) dmarc = value;
      });
    } catch {}

    const result: TxtRecordResult = { records, spf, dkim, dmarc };
    return {
      status: records.length > 0 ? 'pass' : 'warn',
      label: 'TXT Records',
      summary: `${records.length} record(s)${spf ? ', SPF found' : ''}${dmarc ? ', DMARC found' : ''}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'TXT Records', summary: 'Lookup failed', error: err.message };
  }
}
