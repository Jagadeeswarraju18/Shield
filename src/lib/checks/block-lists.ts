import dns from 'dns';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, BlockListResult } from '@/types/scan';

const DNS_SERVERS = [
  { name: 'AdGuard', ip: '176.103.130.130' },
  { name: 'AdGuard Family', ip: '176.103.130.132' },
  { name: 'CleanBrowsing Adult', ip: '185.228.168.10' },
  { name: 'CleanBrowsing Family', ip: '185.228.168.168' },
  { name: 'CleanBrowsing Security', ip: '185.228.168.9' },
  { name: 'Cloudflare', ip: '1.1.1.1' },
  { name: 'Cloudflare Family', ip: '1.1.1.3' },
  { name: 'Comodo Secure', ip: '8.26.56.26' },
  { name: 'Google DNS', ip: '8.8.8.8' },
  { name: 'OpenDNS', ip: '208.67.222.222' },
  { name: 'OpenDNS Family', ip: '208.67.222.123' },
  { name: 'Quad9', ip: '9.9.9.9' },
];

const SINK_IPS = new Set(['0.0.0.0', '127.0.0.1', '::1', '::']);

function queryServer(domain: string, serverIp: string): Promise<{ err?: string; addrs?: string[] }> {
  return new Promise((resolve) => {
    const resolver = new dns.Resolver({ timeout: 3000, tries: 1 });
    resolver.setServers([serverIp]);
    resolver.resolve4(domain, (err, addrs) => {
      if (err) return resolve({ err: err.code });
      resolve({ addrs });
    });
  });
}

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const ref = await queryServer(hostname, '8.8.8.8');
    const refResolved = !!ref.addrs?.length;

    const results = await Promise.all(
      DNS_SERVERS.map(async ({ name, ip }) => {
        const result = await queryServer(hostname, ip);
        const isBlocked: boolean = refResolved
          ? (result.err === 'NXDOMAIN' || result.err === 'SERVFAIL' ||
             (!!result.addrs && result.addrs.every(a => SINK_IPS.has(a))))
          : false;
        return { server: name, serverIp: ip, isBlocked };
      })
    );

    const blockedCount = results.filter(r => r.isBlocked).length;
    const result: BlockListResult = { blocklists: results };

    return {
      status: blockedCount === 0 ? 'pass' : 'warn',
      label: 'Block Lists',
      summary: blockedCount > 0 ? `Blocked on ${blockedCount} DNS server(s)` : 'Not blocked on any DNS servers',
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Block Lists', summary: 'Check failed', error: err.message };
  }
}
