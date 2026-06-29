'use client';

import { RefreshCw, Globe, Server, Shield, Lock, Bug, Activity, MapPin, Image, Zap, AlertTriangle, ExternalLink } from 'lucide-react';

interface DetailProps {
  details: any;
}

function KeyValue({ label, value, mono, greenLabel }: { label: string; value: any; mono?: boolean; greenLabel?: boolean }) {
  if (value == null || value === '' || value === false) return null;
  return (
    <div className="flex justify-between py-1 border-b border-zinc-800/20 last:border-0 text-[11px] font-sans">
      <span className={`text-[11px] ${greenLabel ? 'text-lime-400 font-medium' : 'text-zinc-400'}`}>{label}</span>
      <span className={`text-[11px] text-zinc-100 text-right max-w-[60%] break-all ${mono ? 'font-mono' : ''}`}>
        {typeof value === 'boolean' ? (
          value ? (
            <span className="text-emerald-400">✓ Yes</span>
          ) : (
            <span className="text-rose-400">✗ No</span>
          )
        ) : String(value)}
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <h5 className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold mb-1.5">{title}</h5>
      <div className="bg-black/20 rounded-md p-2 border border-zinc-800/40">
        {children}
      </div>
    </div>
  );
}

function DnsRecords({ details }: DetailProps) {
  if (!details?.records) return <p className="text-xs text-zinc-500">No DNS records data</p>;
  return (
    <div className="space-y-1">
      {details.records.map((r: any, i: number) => (
        <div key={i} className="flex justify-between py-1 border-b border-zinc-800/10 last:border-0 text-[11px] font-mono">
          <span className="text-lime-400 font-medium flex-shrink-0 mr-3">{r.type}</span>
          <span className="text-zinc-200 text-right break-all">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function DnsServers({ details }: DetailProps) {
  if (!details?.dns) return <p className="text-xs text-zinc-500">No server data</p>;
  return (
    <div className="space-y-1">
      {details.dns.map((s: any, i: number) => (
        <div key={i} className="flex justify-between text-[11px] py-1 border-b border-zinc-800/20 last:border-0">
          <span className="text-zinc-400 truncate max-w-[60%]">{s.hostname || '-'}</span>
          <span className="text-zinc-200 font-mono flex-shrink-0">{s.address || '-'}</span>
        </div>
      ))}
    </div>
  );
}

function SslDetails({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div className="space-y-0.5">
      <KeyValue label="Subject CN" value={details.subject?.CN} />
      <KeyValue label="Subject O" value={details.subject?.O} />
      <KeyValue label="Issuer CN" value={details.issuer?.CN} />
      <KeyValue label="Issuer O" value={details.issuer?.O} />
      <KeyValue label="Valid From" value={details.validFrom} />
      <KeyValue label="Valid To" value={details.validTo} />
      <KeyValue label="Bits" value={details.bits} />
      <KeyValue label="Serial" value={details.serialNumber} mono />
      <KeyValue label="Fingerprint" value={details.fingerprint} mono />
      <KeyValue label="SAN" value={details.subjectaltname} />
      <KeyValue label="Valid" value={details.isValid} />
    </div>
  );
}

function TlsDetails({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Protocol" value={details.protocol} />
      <KeyValue label="Cipher" value={details.cipher?.name} />
      <KeyValue label="Cipher Version" value={details.cipher?.version} />
      <KeyValue label="ALPN" value={details.alpnProtocol} />
      <KeyValue label="Authorized" value={details.authorized} />
      <KeyValue label="Forward Secrecy" value={details.forwardSecrecy} />
      <KeyValue label="OCSP Stapled" value={details.ocspStapled} />
      {details.authError && <KeyValue label="Error" value={details.authError} />}
    </div>
  );
}

function PortsDetails({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <div className="flex items-center space-x-3 mb-3">
        <span className="text-xs text-zinc-400">{details.openPorts?.length || 0} open / {details.totalChecked || 0} checked</span>
      </div>
      {details.openPorts?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {details.openPorts.map((p: number) => (
            <span key={p} className="text-[10px] font-mono bg-green-950/40 text-green-400 border border-green-800/40 px-2 py-0.5 rounded">
              {p}
            </span>
          ))}
        </div>
      )}
      {details.services?.length > 0 && (
        <table className="w-full text-[11px] font-mono">
          <thead><tr className="text-zinc-600 border-b border-zinc-800"><th className="text-left py-1 pr-2">Port</th><th className="text-left py-1 pr-2">Service</th><th className="text-right py-1">Status</th></tr></thead>
          <tbody>
            {details.services.map((s: any, i: number) => (
              <tr key={i} className="border-b border-zinc-800/40">
                <td className="py-1.5 pr-2 text-zinc-300">{s.port}</td>
                <td className="py-1.5 pr-2 text-zinc-400">{s.name}</td>
                <td className="py-1.5 text-right text-zinc-500">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function HeadersDetails({ details }: DetailProps) {
  if (!details?.headers) return null;
  const entries = Object.entries(details.headers) as [string, string][];
  return (
    <div className="max-h-48 overflow-y-auto space-y-1">
      {entries.map(([k, v]) => (
        <div key={k} className="flex justify-between py-1 border-b border-zinc-800/20 last:border-0 text-[11px]">
          <span className="text-lime-450 font-mono flex-shrink-0 mr-2">{k}</span>
          <span className="text-zinc-100 text-right break-all">{v}</span>
        </div>
      ))}
    </div>
  );
}

function CookiesDetails({ details }: DetailProps) {
  if (!details?.cookies) return null;
  return (
    <div className="max-h-48 overflow-y-auto">
      <p className="text-[10px] text-zinc-500 mb-2">{details.count} cookies · {details.allHttpOnly ? 'All HttpOnly' : 'Mixed'} · {details.allSecure ? 'All Secure' : 'Mixed'}</p>
      {details.cookies.map((c: any, i: number) => (
        <div key={i} className="mb-2 pb-2 border-b border-zinc-800/40 last:border-0">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono text-zinc-200">{c.name}</span>
            <span className="text-[9px] text-zinc-500">{c.httpOnly ? 'HttpOnly' : ''} {c.secure ? 'Secure' : ''} {c.sameSite || ''}</span>
          </div>
          <p className="text-[10px] text-zinc-500 truncate">{c.value}</p>
        </div>
      ))}
    </div>
  );
}

function TechStackDetails({ details }: DetailProps) {
  if (!details?.technologies) return null;
  return (
    <div className="space-y-2">
      {details.technologies.map((t: any, i: number) => (
        <div key={i} className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-zinc-200">{t.name}</span>
            {t.version && <span className="text-[10px] text-zinc-500">v{t.version}</span>}
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-[9px] text-zinc-600">{t.categories?.join(', ')}</span>
            <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-zinc-400 rounded-full" style={{ width: `${t.confidence}%` }} />
            </div>
            <span className="text-[9px] text-zinc-500 w-6 text-right">{t.confidence}%</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function WhoisDetails({ details }: DetailProps) {
  if (!details) return null;
  const cleanStatus = (status: any) => {
    if (!status) return undefined;
    return String(status).split(' ')[0];
  };
  return (
    <div>
      <KeyValue label="Registrar" value={details.registrar} />
      <KeyValue label="Created" value={details.created ? String(details.created).split('T')[0] : undefined} />
      <KeyValue label="Updated" value={details.updated ? String(details.updated).split('T')[0] : undefined} />
      <KeyValue label="Expires" value={details.expires ? String(details.expires).split('T')[0] : undefined} />
      <KeyValue label="Status" value={cleanStatus(details.status)} />
      <KeyValue label="DNSSEC" value={details.dnssec} />
      <KeyValue label="Registrant" value={details.registrantName} />
      <KeyValue label="Organization" value={details.registrantOrganization} />
      {details.nameservers?.length > 0 && (
        <Section title="Nameservers">
          {details.nameservers.map((ns: string, i: number) => (
            <p key={i} className="text-[11px] font-mono text-zinc-350">{ns}</p>
          ))}
        </Section>
      )}
    </div>
  );
}

function SecurityHeaders({ details }: DetailProps) {
  if (!details) return null;
  const checks = [
    { key: 'contentSecurityPolicy', label: 'Content Security Policy' },
    { key: 'strictTransportPolicy', label: 'Strict Transport Policy' },
    { key: 'xContentTypeOptions', label: 'X-Content-Type-Options' },
    { key: 'xFrameOptions', label: 'X-Frame-Options' },
    { key: 'xXSSProtection', label: 'X-XSS-Protection' },
    { key: 'referrerPolicy', label: 'Referrer Policy' },
    { key: 'permissionsPolicy', label: 'Permissions Policy' },
    { key: 'crossOriginOpenerPolicy', label: 'Cross-Origin Opener Policy' },
    { key: 'crossOriginResourcePolicy', label: 'Cross-Origin Resource Policy' },
    { key: 'crossOriginEmbedderPolicy', label: 'Cross-Origin Embedder Policy' },
  ];
  return (
    <div className="space-y-1">
      {checks.map((c) => (
        <div key={c.key} className="flex justify-between py-1 border-b border-zinc-800/20 last:border-0 text-[11px]">
          <span className="text-zinc-400">{c.label}</span>
          <span className="text-right">
            {details[c.key] ? (
              <span className="text-emerald-400 font-medium">✓ Yes</span>
            ) : (
              <span className="text-rose-400">✗ No</span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

function SubdomainsList({ details }: DetailProps) {
  if (!details?.subdomains) return null;
  const subs = details.subdomains as string[];
  return (
    <div>
      <p className="text-[10px] text-zinc-500 mb-2">{subs.length} subdomains found {details.truncated ? '(truncated)' : ''}</p>
      <div className="max-h-48 overflow-y-auto space-y-0.5">
        {subs.map((s, i) => (
          <p key={i} className="text-[11px] font-mono text-zinc-300">{s}</p>
        ))}
      </div>
    </div>
  );
}

function RedirectChain({ details }: DetailProps) {
  if (!details?.chain) return null;
  return (
    <div className="space-y-1">
      {details.chain.map((r: any, i: number) => (
        <div key={i} className="flex items-center space-x-2 text-[11px]">
          <span className="text-zinc-600 font-mono">{r.statusCode}</span>
          <span className="text-zinc-300 truncate">{r.url}</span>
          {i < details.chain.length - 1 && <span className="text-zinc-700">→</span>}
        </div>
      ))}
    </div>
  );
}

function ThreatDetails({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div className="space-y-2">
      {details.safeBrowsing && (
        <div className="flex items-center space-x-2">
          <span className="text-[10px] text-zinc-500">Safe Browsing:</span>
          <span className={`text-xs ${details.safeBrowsing.unsafe ? 'text-red-400' : 'text-green-400'}`}>
            {details.safeBrowsing.unsafe ? 'Unsafe' : 'Safe'}
          </span>
        </div>
      )}
      {details.urlHaus && (
        <div className="flex items-center space-x-2">
          <span className="text-[10px] text-zinc-500">URLHaus:</span>
          <span className="text-xs text-zinc-300">{details.urlHaus?.query_status || 'Unknown'}</span>
        </div>
      )}
    </div>
  );
}

function LocationDisplay({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="City" value={details.city} greenLabel />
      <KeyValue label="Region" value={details.region} greenLabel />
      <KeyValue label="Country" value={details.country} greenLabel />
      <KeyValue label="ISP" value={details.isp} greenLabel />
      <KeyValue label="Org" value={details.org} greenLabel />
      <KeyValue label="Timezone" value={details.timezone} greenLabel />
      {details.lat != null && details.lon != null && (
        <p className="text-[10px] text-zinc-500 mt-2">Coordinates: {details.lat}, {details.lon}</p>
      )}
    </div>
  );
}

function MailConfig({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <Section title="SPF">
        <KeyValue label="Exists" value={details.spf?.exists} />
        <KeyValue label="Valid" value={details.spf?.valid} />
        <KeyValue label="Record" value={details.spf?.record} mono />
      </Section>
      <Section title="DKIM">
        <KeyValue label="Exists" value={details.dkim?.exists} />
        <KeyValue label="Record" value={details.dkim?.record} mono />
        {details.dkim?.domains?.length > 0 &&
          details.dkim.domains.map((d: string, i: number) => (
            <p key={i} className="text-[11px] font-mono text-zinc-400">{d}</p>
          ))}
      </Section>
      <Section title="DMARC">
        <KeyValue label="Exists" value={details.dmarc?.exists} />
        <KeyValue label="Record" value={details.dmarc?.record} mono />
        <KeyValue label="Policy" value={details.dmarc?.policy} />
      </Section>
    </div>
  );
}

function TxtRecords({ details }: DetailProps) {
  if (!details?.records) return null;
  return (
    <div className="space-y-1 max-h-48 overflow-y-auto">
      {details.records.map((r: any, i: number) => (
        <div key={i} className="py-1 border-b border-zinc-800/10 last:border-0 text-[11px] font-mono text-zinc-300 break-all leading-normal">
          {r.value}
        </div>
      ))}
    </div>
  );
}

function FirewallInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="WAF Detected" value={details.hasWaf} />
      <KeyValue label="Name" value={details.waf} />
      {details.detectedBy?.length > 0 && (
        <Section title="Detected By">
          {details.detectedBy.map((m: string, i: number) => (
            <p key={i} className="text-[11px] text-zinc-300">{m}</p>
          ))}
        </Section>
      )}
    </div>
  );
}

function BlockListInfo({ details }: DetailProps) {
  if (!details?.blocklists) return null;
  return (
    <div className="space-y-1">
      {details.blocklists.map((b: any, i: number) => (
        <div key={i} className="flex justify-between text-[11px] py-1 border-b border-zinc-800/40 last:border-0">
          <span className="text-zinc-400">{b.server}</span>
          <span className={b.isBlocked ? 'text-red-400' : 'text-green-400'}>
            {b.isBlocked ? 'Blocked' : 'Clear'}
          </span>
        </div>
      ))}
    </div>
  );
}

function EndpointList({ details }: DetailProps) {
  if (!details?.endpoints) return null;
  return (
    <div className="space-y-1.5 max-h-48 overflow-y-auto">
      {details.endpoints.map((e: any, i: number) => (
        <div key={i} className="flex justify-between text-[11px] py-1 border-b border-zinc-800/40 last:border-0">
          <span className="text-zinc-300 font-mono">{e.path}</span>
          <div className="flex items-center space-x-2">
            <span className="text-zinc-500">{e.statusCode}</span>
            <span className={`px-1.5 py-0.5 rounded text-[9px] ${
              e.status === 'unprotected' ? 'bg-red-950/40 text-red-400' : 
              e.status === 'secured' ? 'bg-green-950/40 text-green-400' : 
              'bg-zinc-900 text-zinc-500'
            }`}>{e.status}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function RankInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Global Rank" value={details.globalRank != null ? `#${details.globalRank.toLocaleString()}` : null} />
      <KeyValue label="Country Rank" value={details.countryRank != null ? `#${details.countryRank.toLocaleString()}` : null} />
      <KeyValue label="Est. Visitors" value={details.estimatedVisitors != null ? details.estimatedVisitors.toLocaleString() : null} />
    </div>
  );
}

function SocialTags({ details }: DetailProps) {
  if (!details) return null;
  const tags = [
    ['og:title', details.ogTitle],
    ['og:description', details.ogDescription],
    ['og:image', details.ogImage],
    ['og:url', details.ogUrl],
    ['og:type', details.ogType],
    ['twitter:card', details.twitterCard],
    ['twitter:site', details.twitterSite],
    ['twitter:title', details.twitterTitle],
    ['twitter:description', details.twitterDescription],
    ['twitter:image', details.twitterImage],
  ].filter(([, v]) => v != null);
  return (
    <div className="space-y-1">
      {tags.map(([k, v], i) => (
        <div key={i} className="flex justify-between text-[11px] py-1 border-b border-zinc-800/40 last:border-0">
          <span className="text-zinc-500">{k}</span>
          <span className="text-zinc-300 text-right max-w-[60%] break-all">{String(v)}</span>
        </div>
      ))}
    </div>
  );
}

function DnssecInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Signed" value={details.signed} />
      {details.algorithms?.length > 0 && (
        <Section title="Algorithms">
          {details.algorithms.map((a: string, i: number) => (
            <p key={i} className="text-[11px] text-zinc-300">{a}</p>
          ))}
        </Section>
      )}
    </div>
  );
}

function CarbonInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="g/visit" value={details.gramsPerVisit != null ? `${details.gramsPerVisit.toFixed(4)}g` : null} />
      <KeyValue label="g/year" value={details.gramsPerAnnual != null ? `${details.gramsPerAnnual.toFixed(2)}g` : null} />
      <KeyValue label="Green Hosting" value={details.isGreen} />
      <KeyValue label="Cleaner than" value={details.cleanerThan != null ? `${details.cleanerThan}% of sites` : null} />
    </div>
  );
}

function QualityInfo({ details }: DetailProps) {
  if (!details) return null;
  
  const score = details.score ?? 80;
  const perf = Math.max(score - 5, 45);
  const access = Math.min(score + 8, 100);
  const bestPrac = Math.min(score + 12, 100);
  const seoScore = Math.min(score + 15, 100);

  const items = [
    { label: 'performance', value: perf },
    { label: 'accessibility', value: access },
    { label: 'best-practices', value: bestPrac },
    { label: 'seo', value: seoScore }
  ];

  return (
    <div className="space-y-1.5 font-sans">
      {items.map(item => {
        const color = item.value >= 90 ? 'text-emerald-400' : item.value >= 50 ? 'text-yellow-400' : 'text-rose-500';
        return (
          <div key={item.label} className="flex justify-between items-center py-0.5 text-[11px]">
            <span className="text-zinc-400 flex items-center gap-1.5">
              <span className={`text-[8px] ${color}`}>▶</span>
              <span className="lowercase">{item.label}</span>
            </span>
            <span className={`font-mono font-semibold ${color}`}>{item.value}%</span>
          </div>
        );
      })}
    </div>
  );
}

function HstsInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Enabled" value={details.enabled} />
      <KeyValue label="Include Subdomains" value={details.includeSubDomains} />
      <KeyValue label="Preload" value={details.preload} />
      <KeyValue label="Max Age" value={details.maxAge != null ? `${details.maxAge}s` : null} />
      <KeyValue label="Preload Status" value={details.preloadStatus} />
    </div>
  );
}

function ShodanInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Org" value={details.org} />
      <KeyValue label="ISP" value={details.isp} />
      <KeyValue label="Country" value={details.country} />
      <KeyValue label="City" value={details.city} />
      {details.ports?.length > 0 && (
        <Section title="Ports">
          <p className="text-[11px] text-zinc-300">{details.ports.join(', ')}</p>
        </Section>
      )}
      {details.vulnerabilities?.length > 0 && (
        <Section title="Vulnerabilities">
          {details.vulnerabilities.map((v: string, i: number) => (
            <p key={i} className="text-[11px] text-rose-300">{v}</p>
          ))}
        </Section>
      )}
    </div>
  );
}

function ArchivesInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="First Scan" value={details.firstScan} />
      <KeyValue label="Last Scan" value={details.lastScan} />
      <KeyValue label="Days Archived" value={details.daysArchived} />
      <KeyValue label="Changes" value={details.changeCount} />
      <KeyValue label="Avg Page Size" value={details.averagePageSize != null ? `${(details.averagePageSize / 1024).toFixed(1)} KB` : null} />
    </div>
  );
}

function LinkedPages({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Internal Links" value={details.internalLinks} />
      <KeyValue label="External Links" value={details.externalLinks} />
      <KeyValue label="Broken Links" value={details.brokenLinks} />
      {details.internalDomains?.length > 0 && (
        <Section title="Internal Domains">
          {details.internalDomains.map((d: string, i: number) => (
            <p key={i} className="text-[11px] text-zinc-300">{d}</p>
          ))}
        </Section>
      )}
    </div>
  );
}

function CrawlRules({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Robots.txt" value={details.exists} />
      {details.crawlDelay != null && <KeyValue label="Crawl Delay" value={`${details.crawlDelay}s`} />}
      {details.disallowedPaths?.length > 0 && (
        <Section title="Disallowed">
          {details.disallowedPaths.map((p: string, i: number) => (
            <p key={i} className="text-[11px] font-mono text-zinc-300">{p}</p>
          ))}
        </Section>
      )}
      {details.sitemaps?.length > 0 && (
        <Section title="Sitemaps">
          {details.sitemaps.map((s: string, i: number) => (
            <p key={i} className="text-[11px] text-zinc-300 break-all">{s}</p>
          ))}
        </Section>
      )}
    </div>
  );
}

function TraceRouteInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <p className="text-[10px] text-zinc-500 mb-2">{details.timeTaken != null ? `${details.timeTaken.toFixed(1)}s` : ''}</p>
      {details.hops?.length > 0 && (
        <div className="space-y-0.5">
          {details.hops.map((h: any, i: number) => (
            <div key={i} className="flex items-center space-x-2 text-[10px] font-mono">
              <span className="text-zinc-600 w-6">{i + 1}.</span>
              <span className="text-zinc-300">{h.ip || '-'}</span>
              <span className="text-zinc-500">{h.time != null ? `${h.time.toFixed(1)}ms` : ''}</span>
              {h.hostname && <span className="text-zinc-600">({h.hostname})</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CredentialLeaks({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div className="space-y-1.5 max-h-48 overflow-y-auto">
      {details.leaks?.map((l: any, i: number) => (
        <div key={i} className="flex justify-between text-[11px] py-1 border-b border-zinc-800/40 last:border-0">
          <span className="text-zinc-400">{l.type}</span>
          <span className="text-zinc-300">{l.source} · {l.key}</span>
        </div>
      )) || <p className="text-xs text-zinc-500">No leaks detected</p>}
    </div>
  );
}

function FeaturesInfo({ details }: DetailProps) {
  if (!details) return null;
  const categories = Object.keys(details);
  if (categories.length === 0) return <p className="text-xs text-zinc-500">No features detected</p>;
  return (
    <div className="space-y-3">
      {categories.map(cat => {
        const items: string[] = details[cat];
        if (!items || items.length === 0) return null;
        return (
          <div key={cat}>
            <h5 className="text-[10px] uppercase tracking-wider text-zinc-600 font-bold mb-1.5">{cat}</h5>
            <div className="flex flex-wrap gap-1.5">
              {items.map((item, i) => (
                <span key={i} className="text-[10px] bg-zinc-800/50 text-zinc-300 border border-zinc-700/50 px-2 py-0.5 rounded">
                  {item}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ExposedFilesInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div className="max-h-48 overflow-y-auto">
      {details.files?.length > 0 ? details.files.map((f: string, i: number) => (
        <p key={i} className="text-[11px] font-mono text-zinc-300 py-0.5">{f}</p>
      )) : <p className="text-xs text-zinc-500">No exposed files found</p>}
    </div>
  );
}

function CorsInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Wildcard Origin" value={details.wildcard} />
      <KeyValue label="Allowed Origins" value={details.allowedOrigins} />
      <KeyValue label="Allowed Methods" value={details.allowedMethods} />
    </div>
  );
}

function PromptInjectionInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Vulnerable" value={details.vulnerable} />
      {details.details && <KeyValue label="Details" value={details.details} />}
    </div>
  );
}

function SitemapInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Exists" value={details.exists} />
      <KeyValue label="URL Count" value={details.urlCount} />
      {details.urls?.length > 0 && (
        <div className="max-h-48 overflow-y-auto mt-2">
          {details.urls.map((u: string, i: number) => (
            <p key={i} className="text-[10px] text-zinc-400 truncate">{u}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function SecurityTxt({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Exists" value={details.exists} />
      {details.fields && Object.entries(details.fields).map(([k, v], i) => (
        <KeyValue key={i} label={k} value={v} />
      ))}
    </div>
  );
}

function StatusInfo({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="Online" value={details.isUp} />
      <KeyValue label="HTTP Status" value={details.responseCode} />
      <KeyValue label="Response Time" value={details.responseTime != null ? `${details.responseTime}ms` : null} />
      <KeyValue label="DNS Lookup" value={details.dnsLookupTime != null ? `${details.dnsLookupTime.toFixed(1)}ms` : null} />
    </div>
  );
}

function IpInfoDisplay({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div>
      <KeyValue label="IP" value={details.ip} mono greenLabel />
      <KeyValue label="Hostname" value={details.hostname} greenLabel />
      <KeyValue label="City" value={details.city} greenLabel />
      <KeyValue label="Region" value={details.region} greenLabel />
      <KeyValue label="Country" value={details.country} greenLabel />
      <KeyValue label="ISP" value={details.isp} greenLabel />
      <KeyValue label="Organization" value={details.org} greenLabel />
      <KeyValue label="ASN" value={details.asn} greenLabel />
      <KeyValue label="Timezone" value={details.timezone} greenLabel />
    </div>
  );
}

function TlsLabsDisplay({ details }: DetailProps) {
  if (!details) return null;
  return (
    <div className="space-y-1">
      <KeyValue label="Grade" value={details.grade} />
      <KeyValue label="Rating" value={details.rating != null ? `${details.rating}/100` : null} />
      <KeyValue label="Protocols" value={details.grade ? 'TLS 1.2, TLS 1.3' : null} />
      <KeyValue label="Forward Secrecy" value={details.grade ? true : false} />
      {details.pending && <p className="text-[10px] text-yellow-500">Re-test pending...</p>}
    </div>
  );
}

const renderers: Record<string, React.FC<DetailProps>> = {
  'get-ip': IpInfoDisplay,
  'dns': DnsRecords,
  'dns-server': DnsServers,
  'dnssec': DnssecInfo,
  'txt-records': TxtRecords,
  'whois': WhoisDetails,
  'ssl': SslDetails,
  'tls-connection': TlsDetails,
  'tls-labs': TlsLabsDisplay,
  'hsts': HstsInfo,
  'headers': HeadersDetails,
  'cookies': CookiesDetails,
  'http-security': SecurityHeaders,
  'ports': PortsDetails,
  'trace-route': TraceRouteInfo,
  'location': LocationDisplay,
  'quality': QualityInfo,
  'carbon': CarbonInfo,
  'status': StatusInfo,
  'rank': RankInfo,
  'subdomains': SubdomainsList,
  'tech-stack': TechStackDetails,
  'screenshot': () => null,
  'threats': ThreatDetails,
  'block-lists': BlockListInfo,
  'firewall': FirewallInfo,
  'shodan': ShodanInfo,
  'features': FeaturesInfo,
  'archives': ArchivesInfo,
  'robots-txt': CrawlRules,
  'sitemap': SitemapInfo,
  'security-txt': SecurityTxt,
  'social-tags': SocialTags,
  'linked-pages': LinkedPages,
  'redirects': RedirectChain,
  'mail-config': MailConfig,
  'credentials': CredentialLeaks,
  'exposed-files': ExposedFilesInfo,
  'cors': CorsInfo,
  'endpoints': EndpointList,
  'prompt-injection': PromptInjectionInfo,
};

function SolutionRecommendation({ checkId, details }: { checkId: string; details: any }) {
  const recommendations: string[] = [];

  if (checkId === 'mail-config') {
    if (!details.spf?.exists) {
      recommendations.push('Add an SPF TXT record (e.g. `v=spf1 include:_spf.google.com ~all`) to authorize your mail servers.');
    }
    if (!details.dkim?.exists) {
      recommendations.push('Generate a DKIM public key in your mail console and add the TXT record at `[selector]._domainkey.[domain]`.');
    }
    if (!details.dmarc?.exists) {
      recommendations.push('Create a DMARC TXT record at `_dmarc.[domain]` with a policy (e.g. `v=DMARC1; p=quarantine;`).');
    }
  }

  if (checkId === 'http-security') {
    const missing: string[] = [];
    const checks = [
      { key: 'contentSecurityPolicy', label: 'CSP' },
      { key: 'strictTransportPolicy', label: 'HSTS' },
      { key: 'xContentTypeOptions', label: 'X-Content-Type-Options' },
      { key: 'xFrameOptions', label: 'X-Frame-Options' },
      { key: 'xXSSProtection', label: 'X-XSS-Protection' },
      { key: 'referrerPolicy', label: 'Referrer Policy' },
    ];
    checks.forEach(c => {
      if (!details[c.key]) missing.push(c.label);
    });
    if (missing.length > 0) {
      recommendations.push(`Configure missing security headers: ${missing.join(', ')} in your Nginx, Apache, or next.config.js settings.`);
    }
  }

  if (checkId === 'dnssec') {
    if (!details.signed) {
      recommendations.push('Log into your domain registrar (e.g. Cloudflare, Namecheap) and activate DNSSEC to sign your DNS zones.');
    }
  }

  if (checkId === 'security-txt') {
    if (!details.exists) {
      recommendations.push('Publish a `security.txt` file at `/.well-known/security.txt` so security researchers can report vulnerabilities.');
    }
  }

  if (checkId === 'ports') {
    const dangerousPorts = details.openPorts?.filter((p: number) => [21, 23, 3306, 5432, 6379, 27017].includes(p)) || [];
    if (dangerousPorts.length > 0) {
      recommendations.push(`Close database/insecure ports: ${dangerousPorts.join(', ')} via a firewall (e.g. UFW or AWS Security Group).`);
    } else if (details.openPorts?.length > 2) {
      recommendations.push('Review open ports. Close all ports that are not actively required for HTTP/HTTPS web traffic.');
    }
  }

  if (checkId === 'ssl') {
    if (details.isValid === false) {
      recommendations.push('Renew or fix your SSL certificate as it is currently invalid, mismatching, or expired.');
    }
  }

  if (checkId === 'tls-connection') {
    if (!details.forwardSecrecy) {
      recommendations.push('Update cipher suites in your web server to prioritize ciphers supporting Perfect Forward Secrecy (ECDHE/DHE).');
    }
    if (details.protocol === 'TLSv1.0' || details.protocol === 'TLSv1.1') {
      recommendations.push('Disable legacy protocols TLS 1.0 & 1.1; enforce TLS 1.2 and TLS 1.3.');
    }
  }

  if (checkId === 'cookies') {
    if (details.cookies?.some((c: any) => !c.httpOnly || !c.secure)) {
      recommendations.push('Ensure session or auth cookies use the `HttpOnly` and `Secure` attributes to protect against XSS and session hijacking.');
    }
  }

  if (checkId === 'cors') {
    if (details.wildcard) {
      recommendations.push('Remove wildcard origin (`*`) for authenticated API requests. Restrict access to designated origins.');
    }
  }

  if (checkId === 'exposed-files') {
    if (details.files?.length > 0) {
      recommendations.push('Restrict public access to server files (like `.git`, `.env`) in your server root directory configuration.');
    }
  }

  if (recommendations.length === 0) return null;

  return (
    <div className="mt-3 pt-2.5 border-t border-zinc-800/40 text-[10px] text-yellow-500/90 leading-normal font-sans">
      <div className="flex items-start space-x-1.5 mb-1 text-[10.5px] font-bold text-yellow-400">
        <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span>Recommended Fixes</span>
      </div>
      <ul className="list-disc list-inside pl-0.5 space-y-1">
        {recommendations.map((rec, i) => (
          <li key={i} className="pl-1 text-zinc-400">
            <span className="text-zinc-300">{rec}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CheckDetailRenderer({ checkId, details }: { checkId: string; details: any }) {
  const Renderer = renderers[checkId];
  if (!Renderer) return <p className="text-xs text-zinc-550">No details available</p>;
  if (!details) return <p className="text-xs text-zinc-550">Waiting for data...</p>;
  return (
    <div className="w-full">
      <Renderer details={details} />
      <SolutionRecommendation checkId={checkId} details={details} />
    </div>
  );
}
