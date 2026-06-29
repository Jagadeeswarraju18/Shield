import dns from 'dns';
import { parseTarget, withTimeout, getBaseDomain, isIP } from './_base';
import type { CheckResult, MailConfigResult } from '@/types/scan';

const dnsPromises = dns.promises;

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const domain = getBaseDomain(hostname);

    let spfRecord: string | undefined;
    let dkimRecord: string | undefined;
    let dkimDomains: string[] = [];
    let dmarcRecord: string | undefined;
    let dmarcPolicy: string | undefined;

    try {
      const txtRecords = await withTimeout(dnsPromises.resolveTxt(domain), 5000);
      for (const txt of txtRecords) {
        const value = txt.join(' ');
        if (value.startsWith('v=spf1')) spfRecord = value;
      }
    } catch {}

    try {
      const dkimRecords = await withTimeout(dnsPromises.resolveTxt(`google._domainkey.${domain}`), 5000);
      dkimRecord = dkimRecords.map(t => t.join(' ')).join('\n');
      dkimDomains.push('google');
    } catch {}

    try {
      const dmarcRecords = await withTimeout(dnsPromises.resolveTxt(`_dmarc.${domain}`), 5000);
      for (const txt of dmarcRecords) {
        const value = txt.join(' ');
        if (value.startsWith('v=DMARC1')) {
          dmarcRecord = value;
          const policyMatch = value.match(/p=(\w+)/);
          if (policyMatch) dmarcPolicy = policyMatch[1];
        }
      }
    } catch {}

    const result: MailConfigResult = {
      spf: { exists: !!spfRecord, record: spfRecord, valid: !!spfRecord },
      dkim: { exists: !!dkimRecord, record: dkimRecord, domains: dkimDomains.length > 0 ? dkimDomains : undefined },
      dmarc: { exists: !!dmarcRecord, record: dmarcRecord, policy: dmarcPolicy },
    };

    const checks = [result.spf.exists, result.dkim.exists, result.dmarc.exists];
    const present = checks.filter(Boolean).length;

    return {
      status: present === 3 ? 'pass' : present === 0 ? 'warn' : 'warn',
      label: 'Mail Config',
      summary: `${present}/3 configured (SPF${result.spf.exists ? '✓' : '✗'} DKIM${result.dkim.exists ? '✓' : '✗'} DMARC${result.dmarc.exists ? '✓' : '✗'})`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'Mail Config', summary: 'Lookup failed', error: err.message };
  }
}
