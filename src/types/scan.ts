export type CheckStatus = 'pending' | 'running' | 'pass' | 'warn' | 'fail' | 'error' | 'skipped';

export interface CheckResult {
  status: 'pass' | 'warn' | 'fail' | 'error' | 'skipped';
  label: string;
  summary: string;
  details?: any;
  error?: string;
}

export interface SSECheckStart {
  checkId: string;
  label: string;
}

export interface SSECheckResult {
  checkId: string;
  status: CheckStatus;
  summary: string;
  details?: any;
  error?: string;
}

export interface SSEScanComplete {
  score: number;
  grade: string;
  financialRiskUSDHour: number;
  scanId: string;
  summary: {
    total: number;
    passed: number;
    warnings: number;
    failed: number;
    errors: number;
    skipped: number;
  };
}

export interface ScanReport {
  url: string;
  domain: string;
  scanTime: string;
  score: number;
  grade: string;
  financialRiskUSDHour: number;
  results: Record<string, CheckResult>;
  summary: {
    total: number;
    passed: number;
    warnings: number;
    failed: number;
    errors: number;
    skipped: number;
  };
}

export interface IpInfoResult {
  ip: string;
  hostname?: string;
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  lat?: number;
  lon?: number;
  isp?: string;
  org?: string;
  asn?: string;
  timezone?: string;
}

export interface DnsRecord {
  type: string;
  name: string;
  value: string;
  ttl?: number;
}

export interface DnsServerResult {
  domain: string;
  dns: Array<{ address: string | null; hostname: string }>;
}

export interface DnssecResult {
  signed: boolean;
  algorithms?: string[];
}

export interface WhoisResult {
  domain: string;
  registrar?: string;
  registrarUrl?: string;
  created?: string;
  updated?: string;
  expires?: string;
  nameservers?: string[];
  status?: string;
  dnssec?: string;
  registrantName?: string;
  registrantOrganization?: string;
}

export interface SslCertResult {
  subject: Record<string, string>;
  issuer: Record<string, string>;
  validFrom: string;
  validTo: string;
  fingerprint: string;
  serialNumber: string;
  subjectaltname?: string;
  bits: number;
  isValid: boolean;
  authError?: string | null;
}

export interface TlsConnectionResult {
  protocol: string | null;
  cipher: {
    name: string;
    standardName: string;
    version: string;
  } | null;
  alpnProtocol: string | null;
  authorized: boolean;
  authError?: string | null;
  forwardSecrecy: boolean;
  ocspStapled: boolean;
}

export interface TlsLabsResult {
  grade?: string;
  rating?: number;
  endpoints?: any[];
  pending?: boolean;
}

export interface HstsResult {
  enabled: boolean;
  includeSubDomains: boolean;
  preload: boolean;
  maxAge?: number;
  preloadStatus?: 'eligible' | 'pending' | 'listed' | 'unknown';
}

export interface HttpSecurityResult {
  contentSecurityPolicy: boolean;
  strictTransportPolicy: boolean;
  xContentTypeOptions: boolean;
  xFrameOptions: boolean;
  xXSSProtection: boolean;
  referrerPolicy: boolean;
  permissionsPolicy: boolean;
  crossOriginOpenerPolicy: boolean;
  crossOriginResourcePolicy: boolean;
  crossOriginEmbedderPolicy: boolean;
}

export interface HeaderResult {
  headers: Record<string, string>;
  server?: string;
  poweredBy?: string;
}

export interface CookieResult {
  count: number;
  allHttpOnly: boolean;
  allSecure: boolean;
  allSameSite: boolean;
  cookies: Array<{
    name: string;
    value: string;
    domain?: string;
    path?: string;
    httpOnly: boolean;
    secure: boolean;
    sameSite?: string;
    expires?: string;
  }>;
}

export interface CrawlRuleResult {
  exists: boolean;
  disallowedPaths: string[];
  allowedPaths: string[];
  crawlDelay?: number;
  sitemaps: string[];
  userAgents: string[];
}

export interface SecurityTxtResult {
  exists: boolean;
  fields: Record<string, string>;
}

export interface SitemapResult {
  exists: boolean;
  urlCount: number;
  urls: string[];
}

export interface SocialTagResult {
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  ogType?: string;
  twitterCard?: string;
  twitterSite?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  jsonLd?: any;
}

export interface LinkedPageResult {
  internalLinks: number;
  externalLinks: number;
  internalDomains: string[];
  externalDomains: string[];
  brokenLinks: number;
}

export interface RedirectResult {
  chain: Array<{ url: string; statusCode: number }>;
  finalUrl: string;
  redirectCount: number;
}

export interface PortResult {
  openPorts: number[];
  failedPorts: number[];
  totalChecked: number;
  services: Array<{ port: number; name: string; status: 'open' | 'closed' }>;
}

export interface TraceRouteResult {
  hops: Array<{ ip: string; time: number; hostname?: string }>;
  timeTaken: number;
}

export interface LocationResult {
  lat: number;
  lon: number;
  city: string;
  region: string;
  country: string;
  countryCode: string;
  timezone: string;
  isp: string;
  org: string;
}

export interface CarbonResult {
  gramsPerVisit: number;
  gramsPerAnnual: number;
  isGreen: boolean;
  cleanerThan: number;
}

export interface QualityResult {
  pageSize: number;
  requests: number;
  domSize: number;
  loadTime: number;
  score: number;
}

export interface StatusResult {
  isUp: boolean;
  responseCode: number;
  responseTime: number;
  dnsLookupTime?: number;
}

export interface RankResult {
  globalRank?: number;
  countryRank?: number;
  estimatedVisitors?: number;
}

export interface SubdomainsResult {
  domain: string;
  count: number;
  truncated?: boolean;
  subdomains: string[];
  source: string;
}

export interface TechStackResult {
  technologies: Array<{
    name: string;
    slug: string;
    categories: string[];
    confidence: number;
    version?: string;
    icon?: string;
  }>;
}

export interface ScreenshotResult {
  image: string;
}

export interface BlockListResult {
  blocklists: Array<{
    server: string;
    serverIp: string;
    isBlocked: boolean;
  }>;
}

export interface FirewallResult {
  hasWaf: boolean;
  waf?: string;
  detectedBy: string[];
}

export interface ShodanResult {
  ports?: number[];
  vulnerabilities?: string[];
  hostnames?: string[];
  org?: string;
  isp?: string;
  country?: string;
  city?: string;
}

export interface ThreatResult {
  safeBrowsing: { unsafe: boolean; details?: any } | { error?: string; skipped?: string };
  urlHaus: any;
  phishTank: any;
  cloudmersive: any;
}

export interface ArchivesResult {
  firstScan?: string;
  lastScan?: string;
  daysArchived?: number;
  changeCount?: number;
  averagePageSize?: number;
  scanFrequency?: {
    daysBetweenScans: number;
    daysBetweenChanges: number;
    scansPerDay: number;
    changesPerDay: number;
  };
}

export interface TxtRecordResult {
  records: Array<{ name: string; value: string }>;
  spf?: string;
  dkim?: string;
  dmarc?: string;
}

export interface MailConfigResult {
  spf: { exists: boolean; record?: string; valid: boolean };
  dkim: { exists: boolean; record?: string; domains?: string[] };
  dmarc: { exists: boolean; record?: string; policy?: string };
}

export interface CredentialResult {
  leaks: Array<{ type: string; source: string; key: string }>;
}

export interface ExposedFilesResult {
  files: string[];
}

export interface CorsResult {
  wildcard: boolean;
  allowedOrigins?: string;
  allowedMethods?: string;
}

export interface EndpointResult {
  endpoints: Array<{
    path: string;
    status: 'unprotected' | 'secured' | 'not_found' | 'error';
    statusCode: number;
    injectionVulnerable?: boolean;
    message?: string;
  }>;
}

export interface PromptInjectionResult {
  vulnerable: boolean;
  details?: string;
}

export interface FeaturesResult {
  features: Record<string, string[]>;
  count: number;
}
