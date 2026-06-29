import type { CheckResult, ScanReport, SSECheckStart, SSECheckResult, SSEScanComplete } from '@/types/scan';
import { computeScore, computeFinancialRisk } from './score';

interface CheckModule {
  default: (url: string, signal?: AbortSignal) => Promise<CheckResult>;
}

const CHECK_ORDER = [
  'status', 'get-ip', 'dns', 'dns-server', 'dnssec', 'txt-records', 'whois',
  'ssl', 'tls-connection', 'tls-labs', 'hsts', 'http-security', 'headers', 'cookies',
  'firewall', 'block-lists', 'threats', 'shodan', 'subdomains',
  'features', 'archives', 'robots-txt', 'sitemap', 'security-txt', 'social-tags', 'linked-pages', 'redirects',
  'ports', 'trace-route', 'location', 'quality', 'carbon', 'rank',
  'mail-config', 'tech-stack', 'screenshot',
  'credentials', 'exposed-files', 'cors', 'endpoints', 'prompt-injection',
];

const CHECK_LABELS: Record<string, string> = {
  'status': 'Server Status',
  'get-ip': 'IP Info',
  'dns': 'DNS Records',
  'dns-server': 'DNS Servers',
  'dnssec': 'DNSSEC',
  'txt-records': 'TXT Records',
  'whois': 'Whois',
  'ssl': 'SSL Certificate',
  'tls-connection': 'TLS Connection',
  'tls-labs': 'SSL Labs',
  'hsts': 'HSTS',
  'http-security': 'HTTP Security',
  'headers': 'HTTP Headers',
  'cookies': 'Cookies',
  'firewall': 'Firewall / WAF',
  'block-lists': 'Block Lists',
  'threats': 'Threat Intel',
  'shodan': 'Shodan',
  'subdomains': 'Subdomains',
  'features': 'Site Features',
  'archives': 'Wayback Archive',
  'robots-txt': 'robots.txt',
  'sitemap': 'Sitemap',
  'security-txt': 'security.txt',
  'social-tags': 'Social Tags',
  'linked-pages': 'Linked Pages',
  'redirects': 'Redirect Chain',
  'ports': 'Port Scan',
  'trace-route': 'Traceroute',
  'location': 'Server Location',
  'quality': 'Quality',
  'carbon': 'Carbon Footprint',
  'rank': 'Site Rank',
  'mail-config': 'Mail Config',
  'tech-stack': 'Tech Stack',
  'screenshot': 'Screenshot',
  'credentials': 'Credential Leaks',
  'exposed-files': 'Exposed Files',
  'cors': 'CORS',
  'endpoints': 'API Endpoints',
  'prompt-injection': 'Prompt Injection',
};

type SSEEventCallback = (event: string, data: any) => void;

export async function runAllChecks(
  url: string,
  scanId: string,
  onEvent: SSEEventCallback,
  signal?: AbortSignal
): Promise<ScanReport> {
  const results: Record<string, CheckResult> = {};
  let completed = 0;
  const total = CHECK_ORDER.length;

  onEvent('scan-start', { scanId, url, totalChecks: total });

  for (const checkId of CHECK_ORDER) {
    if (signal?.aborted) break;

    onEvent('check-start', { checkId, label: CHECK_LABELS[checkId] } as SSECheckStart);

    try {
      const checkModule: CheckModule = await import(`./checks/${checkId}`);
      const result = await checkModule.default(url, signal);
      results[checkId] = result;

      onEvent('check-result', {
        checkId,
        status: result.status,
        label: result.label,
        summary: result.summary,
        details: result.details,
        error: result.error,
      } as SSECheckResult);
    } catch (err: any) {
      results[checkId] = {
        status: 'error',
        label: CHECK_LABELS[checkId],
        summary: 'Check crashed',
        error: err.message,
      };

      onEvent('check-result', {
        checkId,
        status: 'error',
        label: CHECK_LABELS[checkId],
        summary: 'Check crashed',
        error: err.message,
      } as SSECheckResult);
    }

    completed++;
    onEvent('scan-progress', { completed, total });
  }

  const { score, grade } = computeScore(results);
  const financialRiskUSDHour = computeFinancialRisk(results);

  const passed = Object.values(results).filter(r => r.status === 'pass').length;
  const warnings = Object.values(results).filter(r => r.status === 'warn').length;
  const failed = Object.values(results).filter(r => r.status === 'fail').length;
  const errors = Object.values(results).filter(r => r.status === 'error').length;
  const skipped = Object.values(results).filter(r => r.status === 'skipped').length;

  const report: ScanReport = {
    url,
    domain: new URL(url).hostname,
    scanTime: new Date().toISOString(),
    score,
    grade,
    financialRiskUSDHour,
    results,
    summary: { total, passed, warnings, failed, errors, skipped },
  };

  onEvent('scan-complete', {
    score,
    grade,
    financialRiskUSDHour,
    scanId,
    summary: { total, passed, warnings, failed, errors, skipped },
  } as SSEScanComplete);

  return report;
}
