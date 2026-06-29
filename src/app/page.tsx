'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  Key, 
  Settings, 
  Database, 
  Activity, 
  TrendingUp, 
  Copy, 
  Trash2, 
  Plus, 
  RefreshCw, 
  Check, 
  AlertTriangle,
  Server,
  Zap,
  DollarSign,
  Clock,
  Unlock,
  Layers,
  Image,
  ChevronDown,
  ChevronRight,
  Globe,
  Globe2,
  Fingerprint,
  FileText,
  BookOpen,
  Link,
  Lock,
  Wifi,
  ShieldCheck,
  ShieldAlert,
  Cookie,
  Bug,
  Flame,
  Skull,
  Search,
  Archive,
  FileSearch,
  Map,
  MapPin,
  BarChart3,
  Gauge,
  Leaf,
  Trophy,
  Monitor,
  Camera,
  Siren,
  Eye,
  Network,
  Radio,
  Mail,
  UserCheck,
  FolderOpen,
  Webhook,
  Terminal,
  Braces,
  Radar,
  Orbit,
  HardDrive,
  Navigation,
} from 'lucide-react';
import { CheckDetailRenderer } from '@/components/CheckDetails';

interface Stats {
  totalRequests: number;
  cacheHits: number;
  cacheMisses: number;
  cacheHitRate: number;
  totalSpent: number;
  estimatedSavings: number;
  avgLatencyMs: number;
  modelBreakdown: Record<string, number>;
  topUsers?: Array<{ userId: string; cost: number; requests: number }>;
  envBreakdown?: Record<string, number>;
}

interface Log {
  id: string;
  timestamp: string;
  apiKeyName: string;
  model: string;
  tokens: number;
  cost: number;
  latencyMs: number;
  wasCached: boolean;
  userId?: string;
  environment?: string;
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  rateLimit: number;
  maxCredits: number;
  usedCredits: number;
  createdAt: string;
}

interface AppConfig {
  cachingEnabled: boolean;
  cacheTtlSeconds: number;
  rateLimitRequestsPerMinute: number;
  failoverEnabled: boolean;
  primaryApiKey: string;
  failoverApiKey: string;
}

const CHECK_ICONS: Record<string, React.ComponentType<any>> = {
  'get-ip': Globe,
  'dns': Globe2,
  'dns-server': Server,
  'dnssec': Fingerprint,
  'txt-records': FileText,
  'whois': BookOpen,
  'ssl': Lock,
  'tls-connection': Wifi,
  'tls-labs': ShieldCheck,
  'hsts': Shield,
  'http-security': ShieldAlert,
  'headers': FileText,
  'cookies': Cookie,
  'status': Activity,
  'ports': Radio,
  'trace-route': Navigation,
  'location': MapPin,
  'quality': Gauge,
  'carbon': Leaf,
  'rank': Trophy,
  'subdomains': Orbit,
  'firewall': Flame,
  'block-lists': Siren,
  'threats': Skull,
  'shodan': Radar,
  'tech-stack': Monitor,
  'screenshot': Camera,
  'features': Layers,
  'archives': Archive,
  'robots-txt': FileSearch,
  'sitemap': Map,
  'security-txt': Shield,
  'social-tags': Eye,
  'linked-pages': Link,
  'redirects': Navigation,
  'mail-config': Mail,
  'credentials': UserCheck,
  'exposed-files': FolderOpen,
  'cors': Webhook,
  'endpoints': Terminal,
  'prompt-injection': Braces,
};

const CHECK_CATEGORIES: Record<string, { label: string; icon: React.ComponentType<any> }> = {
  'status': { label: 'Status', icon: Activity },
  'get-ip': { label: 'DNS', icon: Globe },
  'dns': { label: 'DNS', icon: Globe2 },
  'dns-server': { label: 'DNS', icon: Server },
  'dnssec': { label: 'DNS', icon: Fingerprint },
  'txt-records': { label: 'Mail', icon: FileText },
  'whois': { label: 'DNS', icon: BookOpen },
  'ssl': { label: 'Security', icon: Lock },
  'tls-connection': { label: 'Security', icon: Wifi },
  'tls-labs': { label: 'Security', icon: ShieldCheck },
  'hsts': { label: 'Security', icon: Shield },
  'http-security': { label: 'Security', icon: ShieldAlert },
  'headers': { label: 'Security', icon: FileText },
  'cookies': { label: 'Security', icon: Cookie },
  'ports': { label: 'Infrastructure', icon: Radio },
  'trace-route': { label: 'Infrastructure', icon: Navigation },
  'location': { label: 'Infrastructure', icon: MapPin },
  'quality': { label: 'Performance', icon: Gauge },
  'carbon': { label: 'Performance', icon: Leaf },
  'rank': { label: 'Performance', icon: Trophy },
  'subdomains': { label: 'Discovery', icon: Orbit },
  'firewall': { label: 'Threat', icon: Flame },
  'block-lists': { label: 'Threat', icon: Siren },
  'threats': { label: 'Threat', icon: Skull },
  'shodan': { label: 'Threat', icon: Radar },
  'tech-stack': { label: 'Discovery', icon: Monitor },
  'screenshot': { label: 'Discovery', icon: Camera },
  'features': { label: 'Discovery', icon: Layers },
  'archives': { label: 'Discovery', icon: Archive },
  'robots-txt': { label: 'Discovery', icon: FileSearch },
  'sitemap': { label: 'Discovery', icon: Map },
  'security-txt': { label: 'Security', icon: Shield },
  'social-tags': { label: 'Discovery', icon: Eye },
  'linked-pages': { label: 'Discovery', icon: Link },
  'redirects': { label: 'Discovery', icon: Navigation },
  'mail-config': { label: 'Mail', icon: Mail },
  'credentials': { label: 'Leaks', icon: UserCheck },
  'exposed-files': { label: 'Leaks', icon: FolderOpen },
  'cors': { label: 'Security', icon: Webhook },
  'endpoints': { label: 'Security', icon: Terminal },
  'prompt-injection': { label: 'Security', icon: Braces },
};

const CATEGORY_ORDER = ['Status', 'DNS', 'Mail', 'Security', 'Infrastructure', 'Performance', 'Discovery', 'Threat', 'Leaks'];
const CATEGORY_COLORS: Record<string, string> = {
  'Status': '#6366f1',
  'DNS': '#22c55e',
  'Mail': '#a855f7',
  'Security': '#ef4444',
  'Infrastructure': '#f59e0b',
  'Performance': '#06b6d4',
  'Discovery': '#3b82f6',
  'Threat': '#dc2626',
  'Leaks': '#f97316',
};

const CHECK_ORDER = [
  'status', 'get-ip', 'dns', 'dns-server', 'dnssec', 'txt-records', 'whois',
  'ssl', 'tls-connection', 'tls-labs', 'hsts', 'http-security', 'headers', 'cookies',
  'firewall', 'block-lists', 'threats', 'shodan', 'subdomains',
  'features', 'archives', 'robots-txt', 'sitemap', 'security-txt', 'social-tags', 'linked-pages', 'redirects',
  'ports', 'trace-route', 'location', 'quality', 'carbon', 'rank',
  'mail-config', 'tech-stack', 'screenshot',
  'credentials', 'exposed-files', 'cors', 'endpoints', 'prompt-injection',
];

const THREAT_CHECK_IDS = [
  'firewall', 'block-lists', 'threats', 'shodan', 'ports', 'trace-route', 'credentials', 'exposed-files', 'cors', 'endpoints', 'prompt-injection'
];

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  'Status': Activity,
  'DNS': Globe,
  'Mail': Mail,
  'Security': Shield,
  'Infrastructure': Server,
  'Performance': BarChart3,
  'Discovery': Search,
  'Threat': Siren,
  'Leaks': UserCheck,
};


interface AdvisoryItem {
  title: string;
  description: string;
}

function AdvisoryPanel({ checkResults }: { checkResults: Record<string, any> }) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    issues: false,
    warnings: false,
    informational: false,
    passes: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const issues: AdvisoryItem[] = [];
  const warnings: AdvisoryItem[] = [];
  const informational: AdvisoryItem[] = [];
  const passes: AdvisoryItem[] = [];

  // 1. http-security
  const httpSec = checkResults['http-security']?.details;
  if (httpSec) {
    if (!httpSec.contentSecurityPolicy) {
      issues.push({
        title: 'Missing Content-Security-Policy',
        description: 'Set the Content-Security-Policy response header to prevent XSS attacks.'
      });
    } else {
      passes.push({ title: 'Content-Security-Policy header present', description: 'Protects against cross-site scripting.' });
    }
    if (!httpSec.xContentTypeOptions) {
      issues.push({
        title: 'Missing X-Content-Type-Options',
        description: 'Set the X-Content-Type-Options response header.'
      });
    } else {
      passes.push({ title: 'X-Content-Type-Options header present', description: 'Prevents browser MIME-type sniffing.' });
    }
    if (!httpSec.xFrameOptions) {
      issues.push({
        title: 'Missing X-Frame-Options',
        description: 'Set the X-Frame-Options response header.'
      });
    } else {
      passes.push({ title: 'X-Frame-Options header present', description: 'Prevents site embedding in iframes.' });
    }
    if (!httpSec.referrerPolicy) {
      warnings.push({
        title: 'Missing Referrer Policy',
        description: 'Consider adding the Referrer-Policy response header.'
      });
    } else {
      passes.push({ title: 'Referrer-Policy header present', description: 'Restricts referrer information.' });
    }
    if (!httpSec.permissionsPolicy) {
      warnings.push({
        title: 'Missing Permissions-Policy',
        description: 'Consider adding the Permissions-Policy response header.'
      });
    } else {
      passes.push({ title: 'Permissions-Policy header present', description: 'Restricts browser APIs access.' });
    }
    if (!httpSec.crossOriginOpenerPolicy) {
      warnings.push({
        title: 'Missing Cross-Origin-Opener-Policy',
        description: 'Consider adding the Cross-Origin-Opener-Policy response header.'
      });
    }
    if (!httpSec.crossOriginResourcePolicy) {
      warnings.push({
        title: 'Missing Cross-Origin-Resource-Policy',
        description: 'Consider adding the Cross-Origin-Resource-Policy response header.'
      });
    }
    if (!httpSec.crossOriginEmbedderPolicy) {
      warnings.push({
        title: 'Missing Cross-Origin-Embedder-Policy',
        description: 'Consider adding the Cross-Origin-Embedder-Policy response header.'
      });
    }
  }

  // 2. security-txt
  const secTxt = checkResults['security-txt']?.details;
  if (secTxt) {
    if (!secTxt.exists) {
      warnings.push({
        title: 'No security.txt published',
        description: 'Add /.well-known/security.txt with disclosure contact info.'
      });
    } else {
      passes.push({ title: 'security.txt published', description: 'Provides security vulnerability reporting process.' });
    }
  }

  // 3. firewall
  const firewall = checkResults['firewall']?.details;
  if (firewall) {
    if (!firewall.hasWaf) {
      warnings.push({
        title: 'No web application firewall detected',
        description: 'Consider Cloudflare, AWS WAF or similar to filter malicious traffic.'
      });
    } else {
      passes.push({ title: 'Web Application Firewall detected', description: `Protected by ${firewall.waf || 'WAF'}.` });
    }
  }

  // 4. dnssec
  const dnssec = checkResults['dnssec']?.details;
  if (dnssec) {
    if (!dnssec.signed) {
      warnings.push({
        title: 'DNSSEC not enabled',
        description: 'Sign DNS records to prevent spoofing and cache poisoning.'
      });
    } else {
      passes.push({ title: 'DNSSEC enabled', description: 'DNS zone is cryptographically signed.' });
    }
  }

  // 5. hsts
  const hsts = checkResults['hsts']?.details;
  if (hsts) {
    if (hsts.enabled && !hsts.includeSubDomains) {
      warnings.push({
        title: 'HSTS missing includeSubDomains',
        description: 'Add includeSubDomains to protect every subdomain.'
      });
    }
  }

  // 6. mail-config
  const mail = checkResults['mail-config']?.details;
  if (mail) {
    if (mail.dmarc?.exists && mail.dmarc?.policy === 'none') {
      warnings.push({
        title: 'DMARC policy is monitor-only',
        description: 'Move from p=none to p=quarantine or p=reject when ready.'
      });
    }
    if (!mail.dkim?.exists) {
      warnings.push({
        title: 'No DKIM record discovered',
        description: 'Publish a DKIM key so receivers can verify message signatures.'
      });
    }
  }

  // 7. ports
  const ports = checkResults['ports']?.details;
  if (ports) {
    const dangerousPorts = ports.openPorts?.filter((p: number) => [21, 23, 3306, 5432, 6379, 27017].includes(p)) || [];
    if (dangerousPorts.length > 0) {
      issues.push({
        title: `Insecure ports open: ${dangerousPorts.join(', ')}`,
        description: 'Close database/insecure ports immediately using firewalls.'
      });
    }
  }

  // 8. exposed files
  const exposed = checkResults['exposed-files']?.details;
  if (exposed && exposed.files?.length > 0) {
    issues.push({
      title: 'Exposed sensitive server files',
      description: `Detected public access to: ${exposed.files.join(', ')}.`
    });
  }

  // Fill in informational/passes from other modules
  Object.keys(checkResults).forEach(checkId => {
    const r = checkResults[checkId];
    if (r.status === 'skipped') {
      informational.push({
        title: `${r.label} skipped`,
        description: r.summary || 'Module check was skipped.'
      });
    } else if (r.status === 'pass' && !passes.some(p => p.title.startsWith(r.label))) {
      passes.push({
        title: `${r.label} passed`,
        description: r.summary || 'Security check passed successfully.'
      });
    }
  });

  return (
    <div className="bg-[#131316] border border-zinc-800/80 rounded-xl overflow-hidden shadow-2xl p-5 mt-6 font-sans">
      <h3 className="text-sm font-bold text-lime-450 tracking-wide mb-4">Advisory</h3>
      <div className="space-y-4">
        {/* Issues Section */}
        <div>
          <button
            onClick={() => toggleSection('issues')}
            className="w-full flex items-center space-x-2 text-xs font-bold text-amber-500/90 text-left hover:opacity-80 transition-opacity"
          >
            <span>{openSections.issues ? '▼' : '▶'}</span>
            <span>Issues ({issues.length})</span>
          </button>
          {openSections.issues && issues.length > 0 && (
            <div className="mt-3 pl-4 space-y-3 border-l border-zinc-800/40 ml-1">
              {issues.map((item, i) => (
                <div key={i} className="flex items-start space-x-3 text-[11px]">
                  <span className="text-rose-500 font-bold mt-0.5 font-mono">!</span>
                  <div>
                    <p className="text-zinc-200 font-semibold">{item.title}</p>
                    <p className="text-zinc-550 text-[10px] mt-0.5">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Warnings Section */}
        <div>
          <button
            onClick={() => toggleSection('warnings')}
            className="w-full flex items-center space-x-2 text-xs font-bold text-yellow-500/90 text-left hover:opacity-80 transition-opacity"
          >
            <span>{openSections.warnings ? '▼' : '▶'}</span>
            <span>Warnings ({warnings.length})</span>
          </button>
          {openSections.warnings && warnings.length > 0 && (
            <div className="mt-3 pl-4 space-y-3 border-l border-zinc-800/40 ml-1">
              {warnings.map((item, i) => (
                <div key={i} className="flex items-start space-x-3 text-[11px]">
                  <span className="text-yellow-500 text-[9px] mt-0.5">▲</span>
                  <div>
                    <p className="text-zinc-200 font-semibold">{item.title}</p>
                    <p className="text-zinc-550 text-[10px] mt-0.5">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Informational Section */}
        <div>
          <button
            onClick={() => toggleSection('informational')}
            className="w-full flex items-center space-x-2 text-xs font-bold text-cyan-400/90 text-left hover:opacity-80 transition-opacity"
          >
            <span>{openSections.informational ? '▼' : '▶'}</span>
            <span>Informational ({informational.length})</span>
          </button>
          {openSections.informational && informational.length > 0 && (
            <div className="mt-3 pl-4 space-y-3 border-l border-zinc-800/40 ml-1">
              {informational.map((item, i) => (
                <div key={i} className="flex items-start space-x-3 text-[11px]">
                  <span className="text-cyan-400 text-[10px] mt-0.5">ℹ</span>
                  <div>
                    <p className="text-zinc-200 font-semibold">{item.title}</p>
                    <p className="text-zinc-555 text-[10px] mt-0.5">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Passes Section */}
        <div>
          <button
            onClick={() => toggleSection('passes')}
            className="w-full flex items-center space-x-2 text-xs font-bold text-emerald-400/90 text-left hover:opacity-80 transition-opacity"
          >
            <span>{openSections.passes ? '▼' : '▶'}</span>
            <span>Passes ({passes.length})</span>
          </button>
          {openSections.passes && passes.length > 0 && (
            <div className="mt-3 pl-4 space-y-3 border-l border-zinc-800/40 ml-1">
              {passes.map((item, i) => (
                <div key={i} className="flex items-start space-x-3 text-[11px]">
                  <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                  <div>
                    <p className="text-zinc-200 font-semibold">{item.title}</p>
                    <p className="text-zinc-555 text-[10px] mt-0.5">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'scanner' | 'threats' | 'analytics' | 'keys' | 'settings'>('scanner');
  const [stats, setStats] = useState<Stats>({
    totalRequests: 0,
    cacheHits: 0,
    cacheMisses: 0,
    cacheHitRate: 0,
    totalSpent: 0,
    estimatedSavings: 0,
    avgLatencyMs: 0,
    modelBreakdown: {},
    topUsers: [],
    envBreakdown: {}
  });
  const [logs, setLogs] = useState<Log[]>([]);
  const [scans, setScans] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [config, setConfig] = useState<AppConfig>({
    cachingEnabled: true,
    cacheTtlSeconds: 3600,
    rateLimitRequestsPerMinute: 30,
    failoverEnabled: false,
    primaryApiKey: '',
    failoverApiKey: ''
  });

  // Scanner States (SSE-based)
  const [scanUrl, setScanUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [checkResults, setCheckResults] = useState<Record<string, any>>({});
  const [expandedCheck, setExpandedCheck] = useState<string | null>(null);
  const [celebration, setCelebration] = useState(false);
  const scanRef = useRef<EventSource | null>(null);
  const [scanSummary, setScanSummary] = useState<any>(null);
  const [scanScore, setScanScore] = useState<{ score: number; grade: string; risk: number } | null>(null);
  const [scanProgress, setScanProgress] = useState<{ completed: number; total: number }>({ completed: 0, total: 41 });
  const [scanId, setScanId] = useState<string | null>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanUrl.trim()) return;

    let testUrl = scanUrl.trim();
    if (!/^https?:\/\//i.test(testUrl)) testUrl = `https://${testUrl}`;
    try {
      const parsed = new URL(testUrl);
      if (!parsed.hostname) throw new Error();
    } catch {
      setScanError('Invalid URL. Enter a valid domain or URL.');
      return;
    }

    setScanning(true);
    setScanError(null);
    setCheckResults({});
    setScanSummary(null);
    setScanScore(null);
    setScanProgress({ completed: 0, total: 41 });
    setScanId(null);
    setExpandedCheck(null);

    scanRef.current?.close();
    const eventSource = new EventSource(`/api/scan?url=${encodeURIComponent(scanUrl)}`);
    scanRef.current = eventSource;

    eventSource.addEventListener('check-start', (event) => {
      const data = JSON.parse(event.data);
      setCheckResults(prev => ({
        ...prev,
        [data.checkId]: { ...prev[data.checkId], status: 'running', label: data.label, summary: 'Scanning...' }
      }));
    });

    eventSource.addEventListener('check-result', (event) => {
      const data = JSON.parse(event.data);
      setCheckResults(prev => ({
        ...prev,
        [data.checkId]: { status: data.status, label: data.label, summary: data.summary, details: data.details, error: data.error }
      }));
    });

    eventSource.addEventListener('scan-progress', (event) => {
      const data = JSON.parse(event.data);
      setScanProgress({ completed: data.completed, total: data.total });
    });

    eventSource.addEventListener('scan-complete', (event) => {
      const data = JSON.parse(event.data);
      setScanScore({ score: data.score ?? 0, grade: data.grade ?? 'F', risk: data.financialRiskUSDHour ?? 0 });
      setScanSummary(data.summary);
      setScanId(data.scanId);
      eventSource.close();
      scanRef.current = null;
      setScanning(false);
      if (!data.timedOut && !data.error) {
        setCelebration(true);
        setTimeout(() => setCelebration(false), 2500);
        showToast('Website scan complete!');
      } else {
        showToast('Scan timed out (partial results)');
      }
      fetchData(true);
    });

    eventSource.addEventListener('scan-error', (event) => {
      const data = JSON.parse(event.data);
      setScanError(data.error);
      eventSource.close();
      scanRef.current = null;
      setScanning(false);
    });

    eventSource.onerror = () => {
      if (eventSource.readyState === EventSource.CLOSED) {
        setScanError('Connection lost. Server may be unavailable.');
        scanRef.current = null;
        setScanning(false);
      }
    };
  };

  const cancelScan = () => {
    scanRef.current?.close();
    scanRef.current = null;
    setScanning(false);
    setScanError('Scan cancelled');
  };

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  
  // Modals / Form states
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyRpm, setNewKeyRpm] = useState(30);
  const [newKeyBudget, setNewKeyBudget] = useState(50.0);
  const [submittingKey, setSubmittingKey] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Fetch all data
  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [statsRes, keysRes, configRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/keys'),
        fetch('/api/config')
      ]);

      const statsData = await statsRes.json();
      const keysData = await keysRes.json();
      const configData = await configRes.json();

      if (statsData.stats) setStats(statsData.stats);
      if (statsData.recentLogs) setLogs(statsData.recentLogs);
      if (statsData.scans) setScans(statsData.scans);
      if (keysData.apiKeys) setApiKeys(keysData.apiKeys);
      if (configData.config) setConfig(configData.config);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll stats every 8 seconds for real-time update
    const interval = setInterval(() => {
      fetchData(true);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Create new key
  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setSubmittingKey(true);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName,
          rateLimit: newKeyRpm,
          maxCredits: newKeyBudget
        })
      });
      const data = await res.json();
      if (data.key) {
        setApiKeys([...apiKeys, data.key]);
        setNewKeyName('');
        showToast('API Key created successfully!');
      }
    } catch (err) {
      console.error('Error creating API key:', err);
    } finally {
      setSubmittingKey(false);
    }
  };

  // Delete key
  const handleDeleteKey = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this API key? Apps using it will immediately stop working.')) return;
    try {
      const res = await fetch(`/api/keys?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setApiKeys(apiKeys.filter((k) => k.id !== id));
        showToast('API Key revoked.');
      }
    } catch (err) {
      console.error('Error revoking API key:', err);
    }
  };

  // Update Config
  const handleUpdateConfig = async (updatedFields: Partial<AppConfig>) => {
    const updated = { ...config, ...updatedFields };
    setConfig(updated); // Optimistic UI
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields)
      });
      if (res.ok) {
        showToast('Settings saved successfully!');
      }
    } catch (err) {
      console.error('Error updating config:', err);
    }
  };

  const showToast = (message: string) => {
    setSuccessToast(message);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[#070708] text-[#f4f4f5] font-sans antialiased selection:bg-zinc-800 selection:text-zinc-250 relative overflow-hidden">
      
      {/* Soft Monochrome Light Beams */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-zinc-800/10 rounded-full blur-[140px] pointer-events-none -translate-y-1/2"></div>
      <div className="absolute top-1/3 right-1/4 w-[700px] h-[700px] bg-zinc-900/10 rounded-full blur-[160px] pointer-events-none"></div>

      {/* Cybernetic Dark Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff01_1px,transparent_1px),linear-gradient(to_bottom,#ffffff01_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"></div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#070708]/80 border-b border-zinc-900/60 px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-lime-500/10 to-emerald-500/10 p-1.5 rounded-xl border border-lime-500/20 flex items-center justify-center shadow-[0_0_15px_rgba(173,255,47,0.05)]">
              <img src="/promptshield_logo.png" alt="PromptShield Logo" className="w-7 h-7 rounded-lg object-contain" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center space-x-2">
                <span>PromptShield</span>
                <span className="text-[10px] uppercase font-mono bg-lime-500/10 text-lime-450 border border-lime-500/20 px-2 py-0.5 rounded">v0.2.0</span>
              </h1>
              <p className="text-xs text-zinc-550">Security Gateway & Real-Time Analytics Proxy</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button 
              onClick={handleRefresh}
              className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-all duration-300 cursor-pointer shadow-sm"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-white' : ''}`} />
            </button>
            <div className="h-6 w-px bg-zinc-850"></div>
            <div className="flex items-center space-x-2">
              <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.6)] animate-pulse"></div>
              <span className="text-xs font-mono text-emerald-450 font-bold tracking-wider">SHIELD ACTIVE</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="max-w-7xl mx-auto px-6 py-8 relative z-10">
        
        {/* Success Toast */}
        {successToast && (
          <div className="fixed bottom-6 right-6 bg-zinc-950 border border-zinc-800 text-zinc-200 px-4 py-3 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] flex items-center space-x-2 animate-bounce z-50">
            <Check className="w-4 h-4 text-white" />
            <span className="text-sm font-medium">{successToast}</span>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex space-x-1.5 bg-[#0e0e10]/95 p-1.5 rounded-xl border border-zinc-900 max-w-xl mb-8 backdrop-blur-md shadow-2xl">
          <button
            onClick={() => setActiveTab('scanner')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold transition-all duration-300 w-full justify-center cursor-pointer ${
              activeTab === 'scanner' 
                ? 'bg-zinc-900 text-white border border-zinc-800 shadow-sm' 
                : 'text-zinc-550 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Scanner</span>
          </button>
          <button
            onClick={() => setActiveTab('threats')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold transition-all duration-300 w-full justify-center cursor-pointer ${
              activeTab === 'threats' 
                ? 'bg-zinc-900 text-white border border-zinc-800 shadow-sm' 
                : 'text-zinc-550 hover:text-white'
            }`}
          >
            <Siren className="w-4 h-4" />
            <span>Threats</span>
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold transition-all duration-300 w-full justify-center cursor-pointer ${
              activeTab === 'analytics' 
                ? 'bg-zinc-900 text-white border border-zinc-800 shadow-sm' 
                : 'text-zinc-550 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Analytics</span>
          </button>
          <button
            onClick={() => setActiveTab('keys')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold transition-all duration-300 w-full justify-center cursor-pointer ${
              activeTab === 'keys' 
                ? 'bg-zinc-900 text-white border border-zinc-800 shadow-sm' 
                : 'text-zinc-550 hover:text-white'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>API Keys</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold transition-all duration-300 w-full justify-center cursor-pointer ${
              activeTab === 'settings' 
                ? 'bg-zinc-900 text-white border border-zinc-800 shadow-sm' 
                : 'text-zinc-550 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Guardrails</span>
          </button>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <RefreshCw className="w-10 h-10 text-zinc-550 animate-spin" />
            <p className="text-sm text-zinc-550 font-mono">Securing proxy configurations...</p>
          </div>
        ) : (
          <div>
            
            {/* TAB CONTENT: SECURITY SCANNER */}
            {activeTab === 'scanner' && (
              <div className="space-y-6 animate-fadeIn">
                
                {/* Scan Input */}
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-2xl relative overflow-hidden"
                >
                  {/* Background grid pattern */}
                  <div
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                      backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
                      backgroundSize: '24px 24px',
                    }}
                  />
                  <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-500/5 rounded-full blur-3xl pointer-events-none" />
                  <div className="relative z-10 max-w-xl space-y-3">
                    <motion.h3
                      className="font-bold text-white text-lg tracking-tight flex items-center space-x-2"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      <Shield className="w-5 h-5" />
                      <span>Web Check OSINT Scanner</span>
                    </motion.h3>
                    <motion.p
                      className="text-sm text-zinc-400 leading-relaxed"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.15 }}
                    >
                      Comprehensive analysis of any website: security, DNS, SSL, tech stack, ports, and more.
                    </motion.p>
                    <form onSubmit={handleScan} className="flex items-center space-x-3 pt-3">
                      <motion.div
                        className="relative flex-1"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                      >
                        <input
                          type="text"
                          placeholder="e.g. example.com or https://example.com"
                          value={scanUrl}
                          onChange={(e) => setScanUrl(e.target.value)}
                          className="w-full bg-[#030304] border border-zinc-850 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-zinc-700 focus:outline-none focus:border-lime-500/60 focus:ring-1 focus:ring-lime-500/25 transition-all duration-300 font-sans shadow-inner"
                          required
                          disabled={scanning}
                        />
                        {scanning && (
                          <div className="absolute inset-0 rounded-xl border border-lime-500/30 animate-pulse pointer-events-none" />
                        )}
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.25, type: 'spring', stiffness: 150 }}
                      >
                        {scanning ? (
                          <button
                            type="button"
                            onClick={cancelScan}
                            className="bg-rose-950/80 border border-rose-800/50 text-rose-350 font-bold px-6 py-3 rounded-xl text-sm flex items-center space-x-2 transition-all duration-300 flex-shrink-0 cursor-pointer hover:bg-rose-900 hover:shadow-[0_0_20px_rgba(244,63,94,0.15)] active:scale-95"
                          >
                            <span>Cancel</span>
                          </button>
                        ) : (
                          <button
                            type="submit"
                            className="bg-gradient-to-r from-[#adff2f] via-lime-500 to-[#10b981] hover:from-[#c0ff5f] hover:to-[#059669] text-black font-extrabold px-6 py-3 rounded-xl text-sm flex items-center space-x-2 transition-all duration-300 shadow-[0_0_20px_rgba(173,255,47,0.18)] hover:shadow-[0_0_25px_rgba(173,255,47,0.35)] flex-shrink-0 cursor-pointer active:scale-95"
                          >
                            <Shield className="w-4 h-4 text-black" />
                            <span>Run Scan</span>
                          </button>
                        )}
                      </motion.div>
                    </form>
                  </div>
                </motion.div>

                {/* Scanning Progress Bar */}
                {scanning && (
                  <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-5 overflow-hidden relative shadow-xl"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-zinc-800/0 via-zinc-700/10 to-zinc-800/0 animate-shimmer pointer-events-none" />
                    <div className="flex items-center justify-between mb-3 relative z-10">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <RefreshCw className="w-4 h-4 animate-spin text-zinc-200" />
                          <div className="absolute -inset-2 bg-zinc-300/5 rounded-full animate-pulse-glow" />
                        </div>
                        <div>
                          <span className="text-sm text-zinc-200 font-semibold">Scanning in progress</span>
                          <p className="text-[10px] text-zinc-500 mt-0.5">Running OSINT checks across {scanProgress.total} modules</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono text-zinc-300 font-bold">{scanProgress.completed}</span>
                        <span className="text-xs text-zinc-600 font-mono">/{scanProgress.total}</span>
                        <p className="text-[9px] text-zinc-600 mt-0.5">{Math.round((scanProgress.completed / scanProgress.total) * 100)}%</p>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-zinc-800/60 rounded-full overflow-hidden relative z-10">
                      <motion.div
                        className="h-full rounded-full relative overflow-hidden"
                        style={{
                          background: 'linear-gradient(90deg, #adff2f, #10b981, #adff2f)',
                          backgroundSize: '200% 100%',
                        }}
                        animate={{ backgroundPosition: ['0% 0%', '200% 0%'] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                        initial={false}
                      >
                        <motion.div
                          className="h-full"
                          layout
                          transition={{ type: 'spring', stiffness: 80, damping: 20 }}
                          style={{ width: `${(scanProgress.completed / scanProgress.total) * 100}%` }}
                        />
                      </motion.div>
                    </div>
                    <div className="flex justify-between mt-2 relative z-10">
                      <span className="text-[9px] text-zinc-600 font-mono">current check</span>
                      <span className="text-[9px] text-zinc-600 font-mono">{scanProgress.completed > 0 ? `${Math.round((scanProgress.completed / scanProgress.total) * 100)}% complete` : 'initializing...'}</span>
                    </div>
                  </motion.div>
                )}

                {/* Score Display */}
                {scanScore && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 100, damping: 20 }}
                    className="bg-gradient-to-br from-[#131316] to-[#0a0a0c] border border-zinc-800/80 rounded-2xl p-6 flex items-center justify-between overflow-hidden relative shadow-2xl"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-lime-500/5 via-transparent to-emerald-500/5 pointer-events-none" />
                    <div className="flex items-center space-x-6 relative z-10">
                      {/* Animated Score Circle */}
                      <div className="relative flex items-center justify-center">
                        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
                          <circle cx="36" cy="36" r="30" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="4.5" />
                          <motion.circle
                            cx="36" cy="36" r="30"
                            fill="none"
                            stroke={scanScore.score >= 75 ? '#10b981' : scanScore.score >= 50 ? '#f59e0b' : '#f43f5e'}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 30}`}
                            initial={{ strokeDashoffset: 2 * Math.PI * 30 }}
                            animate={{ strokeDashoffset: 2 * Math.PI * 30 * (1 - scanScore.score / 100) }}
                            transition={{ duration: 1.2, ease: 'easeOut' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <motion.span
                            className="text-2xl font-black tracking-tight"
                            style={{ color: scanScore.score >= 75 ? '#10b981' : scanScore.score >= 50 ? '#f59e0b' : '#f43f5e' }}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 200, delay: 0.3 }}
                          >
                            {scanScore.grade}
                          </motion.span>
                          <motion.span
                            className="text-[10px] font-mono text-zinc-550 mt-0.5"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                          >
                            {scanScore.score}/100
                          </motion.span>
                        </div>
                      </div>
                      <div className="h-14 w-px bg-gradient-to-b from-zinc-800 via-zinc-800 to-transparent" />
                      <div>
                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Security Summary</p>
                        <div className="flex items-center space-x-2 mt-2">
                          <motion.span
                            className="text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-450 px-2 py-0.5 rounded-md"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                          >
                            {scanSummary.passed} passed
                          </motion.span>
                          {scanSummary.warnings > 0 && (
                            <motion.span
                              className="text-xs font-bold bg-amber-500/10 border border-amber-500/20 text-amber-455 px-2 py-0.5 rounded-md"
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.3 }}
                            >
                              {scanSummary.warnings} warnings
                            </motion.span>
                          )}
                          {scanSummary.failed > 0 && (
                            <motion.span
                              className="text-xs font-bold bg-rose-500/10 border border-rose-500/20 text-rose-450 px-2 py-0.5 rounded-md"
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.4 }}
                            >
                              {scanSummary.failed} failed
                            </motion.span>
                          )}
                        </div>
                        <motion.p
                          className="text-xs text-zinc-650 mt-1.5"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.6 }}
                        >
                          <span className="text-zinc-500">Risk:</span> <span className="text-zinc-350 font-semibold">${scanScore.risk}/hr</span> · <span className="text-zinc-350">{scanSummary.total} checks</span>
                        </motion.p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 relative z-10">
                      {scanId && (
                        <motion.a
                          href={`/scan/${scanId}`}
                          target="_blank"
                          className="text-[11px] text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                          whileHover={{ x: 2 }}
                        >
                          Full Report ↗
                        </motion.a>
                      )}
                      {Object.keys(checkResults).length > 0 && (
                        <motion.button
                          onClick={() => {
                            const blob = new Blob([JSON.stringify({
                              url: scanUrl,
                              scanId,
                              score: scanScore,
                              checkResults
                            }, null, 2)], { type: 'application/json' });
                            const a = document.createElement('a');
                            a.href = URL.createObjectURL(blob);
                            a.download = `scan-${scanUrl.replace(/[^a-z0-9]/gi, '-')}-${Date.now()}.json`;
                            a.click();
                          }}
                          className="text-[11px] text-zinc-400 hover:text-zinc-200 underline underline-offset-2 cursor-pointer"
                          whileHover={{ x: 2 }}
                        >
                          Export JSON
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Advisory Panel */}
                {scanScore && Object.keys(checkResults).length > 0 && (
                  <AdvisoryPanel checkResults={checkResults} />
                )}

                {/* Celebration Particles */}
                {celebration && (
                  <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
                    {Array.from({ length: 20 }).map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: ['#22c55e', '#3b82f6', '#eab308', '#a855f7', '#ef4444', '#06b6d4'][i % 6],
                          left: `${Math.random() * 100}%`,
                          top: '50%',
                        }}
                        initial={{ y: 0, opacity: 1, scale: 1 }}
                        animate={{
                          y: -(200 + Math.random() * 300),
                          x: (Math.random() - 0.5) * 200,
                          opacity: [1, 1, 0],
                          scale: [1, Math.random() * 2 + 0.5, 0],
                        }}
                        transition={{
                          duration: 1.5 + Math.random(),
                          ease: 'easeOut',
                          delay: Math.random() * 0.5,
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Scan Error */}
                {scanError && (
                  <div className="bg-rose-950/20 border border-rose-500/20 rounded-2xl p-5 flex items-start space-x-3 text-sm shadow-xl">
                    <AlertTriangle className="w-5 h-5 text-rose-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-rose-200">Scan Failed</p>
                      <p className="mt-1 text-xs text-rose-300">{scanError}</p>
                    </div>
                  </div>
                )}

                {/* Check Results - Unified Flat Dashboard Grid */}
                {Object.keys(checkResults).length > 0 && (
                  <AnimatePresence>
                    {(() => {
                      const completedCheckIds = Object.keys(checkResults);
                      const scannerIds = completedCheckIds.filter(id => !THREAT_CHECK_IDS.includes(id));
                      const sortedIds = scannerIds.sort(
                        (a, b) => CHECK_ORDER.indexOf(a) - CHECK_ORDER.indexOf(b)
                      );

                      if (sortedIds.length === 0) return null;

                      return (
                        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 pt-6 [column-fill:_balance]">
                          {sortedIds.map((checkId, idx) => {
                            const result = checkResults[checkId];
                            const statusAccents: Record<string, string> = {
                              running: '#94a3b8',
                              pass: '#22c55e',
                              warn: '#eab308',
                              fail: '#ef4444',
                              error: '#ef4444',
                              skipped: '#6b7280',
                            };
                            const accent = statusAccents[result.status] || statusAccents.running;
                            const Icon = CHECK_ICONS[checkId] || Shield;
                            const hasDetails = !['pending', 'running', 'error', 'skipped'].includes(result.status) && result.details;

                            return (
                              <motion.div
                                key={checkId}
                                layout
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ type: 'spring', stiffness: 150, damping: 20, delay: idx * 0.01 }}
                                whileHover={{ y: -1, transition: { type: 'spring', stiffness: 300 } }}
                                className="break-inside-avoid mb-4 relative bg-[#131316] border border-zinc-800/80 rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.3)] flex flex-col min-h-[140px] group"
                              >
                                {/* Top status accent bar */}
                                <div className="h-0.5 w-full" style={{ backgroundColor: result.status === 'running' ? 'transparent' : accent }} />
                                {result.status === 'running' && (
                                  <div className="h-0.5 w-full bg-zinc-800 overflow-hidden">
                                    <motion.div
                                      className="h-full w-1/2"
                                      style={{ background: 'linear-gradient(90deg, transparent, #a1a1aa, transparent)' }}
                                      animate={{ x: ['-100%', '300%'] }}
                                      transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                                    />
                                  </div>
                                )}

                                {/* Card Header */}
                                <div className="p-3 border-b border-zinc-800/40 flex items-center justify-between">
                                  <div className="flex items-center space-x-2 min-w-0">
                                    <div className="w-5.5 h-5.5 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${accent}12`, color: accent }}>
                                      {result.status === 'running' ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Icon className="w-3 h-3" />}
                                    </div>
                                    <span className="text-xs font-bold text-lime-400 tracking-wide truncate">{result.label}</span>
                                  </div>
                                  <div className="flex items-center space-x-1.5 text-zinc-600 flex-shrink-0">
                                    <svg className="w-3.5 h-3.5 cursor-pointer hover:text-zinc-400 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <circle cx="12" cy="12" r="10" />
                                      <line x1="12" y1="16" x2="12" y2="12" />
                                      <line x1="12" y1="8" x2="12.01" y2="8" />
                                    </svg>
                                    <svg className="w-3.5 h-3.5 cursor-pointer hover:text-zinc-400 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                                    </svg>
                                  </div>
                                </div>

                                {/* Card Content */}
                                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                                  {result.status === 'running' ? (
                                    <div className="flex flex-col items-center justify-center py-4 space-y-2">
                                      <RefreshCw className="w-4 h-4 text-zinc-500 animate-spin" />
                                      <span className="text-[10px] text-zinc-500 font-medium">Scanning module...</span>
                                    </div>
                                  ) : (
                                    <>
                                      {hasDetails ? (
                                        <div className="w-full">
                                          <CheckDetailRenderer checkId={checkId} details={result.details} />
                                        </div>
                                      ) : (
                                        <div className="text-[11px] text-zinc-400 italic leading-relaxed py-1">
                                          {result.summary}
                                        </div>
                                      )}
                                      {result.error && (
                                        <div className="text-[10px] text-rose-455 border-t border-rose-950/20 pt-1.5 mt-1">
                                          {result.error}
                                        </div>
                                      )}
                                    </>
                                  )}
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </AnimatePresence>
                )}

            </div>
          )}

          {activeTab === 'threats' && (
            <div className="space-y-6 animate-fadeIn">
              {Object.keys(checkResults).length === 0 ? (
                <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-10 text-center flex flex-col items-center justify-center space-y-4 shadow-xl">
                  <div className="w-12 h-12 bg-zinc-800/50 border border-zinc-700/50 rounded-2xl flex items-center justify-center text-zinc-400">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">No Scan Data Found</h4>
                    <p className="text-xs text-zinc-550 mt-1 max-w-sm">Please go to the Scanner tab, enter a domain, and run a website check first to view threat intelligence and audits.</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('scanner')}
                    className="px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-bold bg-zinc-800 text-white hover:bg-zinc-750 transition-colors border border-zinc-700 shadow-sm cursor-pointer animate-pulse-glow"
                  >
                    Go to Scanner
                  </button>
                </div>
              ) : (
                <>
                  {/* Threat Level Assessment scorecard */}
                  {(() => {
                    const completedCheckIds = Object.keys(checkResults);
                    const threatIds = completedCheckIds.filter(id => THREAT_CHECK_IDS.includes(id));
                    const failedCount = threatIds.filter(id => checkResults[id].status === 'fail' || checkResults[id].status === 'error').length;
                    const warnCount = threatIds.filter(id => checkResults[id].status === 'warn').length;
                    
                    let threatLevel = 'SAFE';
                    let threatColor = 'text-emerald-450';
                    let threatBg = 'bg-emerald-500/10 border-emerald-500/20';
                    let threatDesc = 'No vulnerability triggers detected in active security profiles.';

                    if (failedCount > 0) {
                      threatLevel = 'CRITICAL RISK';
                      threatColor = 'text-rose-455';
                      threatBg = 'bg-rose-500/10 border-rose-500/20';
                      threatDesc = 'One or more critical security vulnerabilities or threat signatures triggered.';
                    } else if (warnCount > 0) {
                      threatLevel = 'WARNING';
                      threatColor = 'text-amber-455';
                      threatBg = 'bg-amber-500/10 border-amber-500/20';
                      threatDesc = 'Potential configuration concerns or informational security warnings identified.';
                    }

                    return (
                      <div className={`border rounded-2xl p-5 flex items-center justify-between shadow-xl ${threatBg}`}>
                        <div className="flex items-center space-x-4">
                          <div className="p-3 rounded-xl bg-black/20 flex items-center justify-center flex-shrink-0">
                            <Siren className={`w-6 h-6 ${threatColor}`} />
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Threat Audit Level</span>
                            <h4 className={`text-base font-black tracking-wide uppercase mt-0.5 ${threatColor}`}>{threatLevel}</h4>
                            <p className="text-xs text-zinc-400 mt-1">{threatDesc}</p>
                          </div>
                        </div>
                        <div className="flex space-x-4 font-mono text-xs text-zinc-450">
                          <div>
                            <span className="text-zinc-500">FAILED:</span> <span className="text-rose-400 font-bold">{failedCount}</span>
                          </div>
                          <div className="h-4 w-px bg-zinc-800" />
                          <div>
                            <span className="text-zinc-500">WARNINGS:</span> <span className="text-amber-400 font-bold">{warnCount}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Threat Audits - Masonry Grid */}
                  {(() => {
                    const completedCheckIds = Object.keys(checkResults);
                    const threatIds = completedCheckIds.filter(id => THREAT_CHECK_IDS.includes(id));
                    const sortedThreatIds = threatIds.sort(
                      (a, b) => CHECK_ORDER.indexOf(a) - CHECK_ORDER.indexOf(b)
                    );

                    if (sortedThreatIds.length === 0) return null;

                    return (
                      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 pt-4 [column-fill:_balance]">
                        {sortedThreatIds.map((checkId, idx) => {
                          const result = checkResults[checkId];
                          const statusAccents: Record<string, string> = {
                            running: '#94a3b8',
                            pass: '#22c55e',
                            warn: '#eab308',
                            fail: '#ef4444',
                            error: '#ef4444',
                            skipped: '#6b7280',
                          };
                          const accent = statusAccents[result.status] || statusAccents.running;
                          const Icon = CHECK_ICONS[checkId] || Shield;
                          const hasDetails = !['pending', 'running', 'error', 'skipped'].includes(result.status) && result.details;

                          return (
                            <motion.div
                              key={checkId}
                              layout
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ type: 'spring', stiffness: 150, damping: 20, delay: idx * 0.01 }}
                              whileHover={{ y: -1, transition: { type: 'spring', stiffness: 300 } }}
                              className="break-inside-avoid mb-4 relative bg-[#131316] border border-zinc-800/80 rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.3)] flex flex-col min-h-[140px] group"
                            >
                              <div className="h-0.5 w-full" style={{ backgroundColor: result.status === 'running' ? 'transparent' : accent }} />
                              {result.status === 'running' && (
                                <div className="h-0.5 w-full bg-zinc-800 overflow-hidden">
                                  <motion.div
                                    className="h-full w-1/2"
                                    style={{ background: 'linear-gradient(90deg, transparent, #a1a1aa, transparent)' }}
                                    animate={{ x: ['-100%', '300%'] }}
                                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                                  />
                                </div>
                              )}

                              <div className="p-3 border-b border-zinc-800/40 flex items-center justify-between">
                                <div className="flex items-center space-x-2 min-w-0">
                                  <div className="w-5.5 h-5.5 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${accent}12`, color: accent }}>
                                    {result.status === 'running' ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Icon className="w-3 h-3" />}
                                  </div>
                                  <span className="text-xs font-bold text-lime-400 tracking-wide truncate">{result.label}</span>
                                </div>
                              </div>

                              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                                {result.status === 'running' ? (
                                  <div className="flex flex-col items-center justify-center py-4 space-y-2">
                                    <RefreshCw className="w-4 h-4 text-zinc-500 animate-spin" />
                                    <span className="text-[10px] text-zinc-500 font-medium">Auditing threats...</span>
                                  </div>
                                ) : (
                                  <>
                                    {hasDetails ? (
                                      <div className="w-full">
                                        <CheckDetailRenderer checkId={checkId} details={result.details} />
                                      </div>
                                    ) : (
                                      <div className="text-[11px] text-zinc-400 italic leading-relaxed py-1">
                                        {result.summary}
                                      </div>
                                    )}
                                    {result.error && (
                                      <div className="text-[10px] text-rose-455 border-t border-rose-950/20 pt-1.5 mt-1">
                                        {result.error}
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

            {activeTab === 'analytics' && (
              <div className="space-y-8 animate-fadeIn font-sans">
                
                {/* Stats Summary Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  
                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36 hover:border-zinc-800 hover:shadow-[0_0_20px_rgba(255,255,255,0.02)] transition-all duration-300 shadow-xl group">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-sm font-semibold tracking-wide">Requests</span>
                      <Server className="w-5 h-5 text-zinc-400 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold tracking-tight font-mono">{stats.totalRequests}</div>
                      <p className="text-xs text-zinc-550 mt-1">Total proxy logs captured</p>
                    </div>
                  </div>

                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36 hover:border-zinc-800 hover:shadow-[0_0_20px_rgba(255,255,255,0.02)] transition-all duration-300 shadow-xl group">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-sm font-semibold tracking-wide">Cache Hit Rate</span>
                      <Zap className="w-5 h-5 text-white animate-pulse group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold tracking-tight font-mono text-white">{stats.cacheHitRate}%</div>
                      <p className="text-xs text-zinc-550 mt-1">
                        {stats.cacheHits} Hits / {stats.cacheMisses} Misses
                      </p>
                    </div>
                  </div>

                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36 hover:border-zinc-800 hover:shadow-[0_0_20px_rgba(255,255,255,0.02)] transition-all duration-300 shadow-xl group">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-sm font-semibold tracking-wide">Estimated Saved</span>
                      <DollarSign className="w-5 h-5 text-zinc-400 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold tracking-tight font-mono text-zinc-300">${stats.estimatedSavings.toFixed(4)}</div>
                      <p className="text-xs text-zinc-555 mt-1">Saved via prompt caching</p>
                    </div>
                  </div>

                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36 hover:border-zinc-800 hover:shadow-[0_0_20px_rgba(255,255,255,0.02)] transition-all duration-300 shadow-xl group">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-sm font-semibold tracking-wide">Avg Latency</span>
                      <Clock className="w-5 h-5 text-white group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold tracking-tight font-mono">{stats.avgLatencyMs}ms</div>
                      <p className="text-xs text-zinc-550 mt-1">Cached hits respond in &lt;5ms</p>
                    </div>
                  </div>

                </div>

                {/* Integration Helper Alert Box */}
                {logs.length === 0 && (
                  <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0 backdrop-blur-md shadow-lg">
                    <div className="flex items-start space-x-3">
                      <Unlock className="w-5 h-5 text-zinc-400 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-bold text-white">Pending proxy traffic</h4>
                        <p className="text-xs text-zinc-550 mt-1">Ready to forward. Set your client SDK `baseURL` to `http://localhost:3000/v1` and use key `shld_live_devkey12345`.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setActiveTab('keys')}
                      className="bg-gradient-to-r from-zinc-200 to-zinc-350 hover:from-white hover:to-zinc-200 text-black font-bold text-xs px-4 py-2.5 rounded-lg transition-all duration-300 cursor-pointer shadow-md"
                    >
                      View Integration Guide
                    </button>
                  </div>
                )}

                {/* Advanced Metrics Breakdown Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Top Consumers Card */}
                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-xl col-span-2">
                    <h3 className="font-bold text-white text-base mb-1">Top End-User Consumers</h3>
                    <p className="text-xs text-zinc-550 mb-4">Cost attribution mapped to specific customer User IDs via headers</p>
                    <div className="overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950/60">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-zinc-900 text-slate-400 font-mono uppercase bg-zinc-900/60">
                            <th className="px-4 py-3.5">User ID</th>
                            <th className="px-4 py-3.5 text-right font-sans font-semibold">Total Requests</th>
                            <th className="px-4 py-3.5 text-right font-sans font-semibold">Cumulative Cost</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-900 text-slate-300 font-mono">
                          {!stats.topUsers || stats.topUsers.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="px-4 py-6 text-center text-zinc-650 font-sans">
                                No active user sessions captured yet.
                              </td>
                            </tr>
                          ) : (
                            stats.topUsers.map((u, i) => (
                              <tr key={u.userId} className="hover:bg-white/2 transition-all duration-150">
                                <td className="px-4 py-3 flex items-center space-x-2 font-sans font-semibold text-white">
                                  <span className="w-5 h-5 flex items-center justify-center text-[10px] bg-stone-900 text-slate-400 border border-zinc-850 rounded-md font-mono">{i + 1}</span>
                                  <span>{u.userId}</span>
                                </td>
                                <td className="px-4 py-3 text-right">{u.requests} calls</td>
                                <td className="px-4 py-3 text-right text-white font-bold">${u.cost.toFixed(4)}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Environment Distribution Card */}
                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-xl col-span-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base mb-1">Environment Traffic</h3>
                      <p className="text-xs text-zinc-550 mb-4">Request volumes split by environment</p>
                      <div className="space-y-4 mt-2">
                        {Object.entries(stats.envBreakdown || {}).map(([env, count]) => {
                          const total = stats.totalRequests || 1;
                          const percent = Math.round((count / total) * 100);
                          const barColor = env === 'production' ? 'bg-zinc-350' : env === 'development' ? 'bg-zinc-600' : 'bg-stone-850';
                          return (
                            <div key={env} className="space-y-1.5 animate-fadeIn">
                              <div className="flex justify-between text-xs">
                                <span className="capitalize font-semibold text-white flex items-center space-x-1.5">
                                  <span className={`w-2 h-2 rounded-full ${env === 'production' ? 'bg-zinc-300' : env === 'development' ? 'bg-zinc-550' : 'bg-stone-750'}`}></span>
                                  <span>{env}</span>
                                </span>
                                <span className="text-slate-400 font-mono">{count} ({percent}%)</span>
                              </div>
                              <div className="w-full h-2 bg-stone-950 rounded-full border border-zinc-900 overflow-hidden">
                                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${percent}%` }}></div>
                              </div>
                            </div>
                          );
                        })}
                        {Object.keys(stats.envBreakdown || {}).length === 0 && (
                          <div className="text-center py-8 text-zinc-655 text-xs font-sans">No environment tags identified.</div>
                        )}
                      </div>
                    </div>
                    <div className="text-[10px] text-zinc-550 font-mono mt-4 border-t border-zinc-900 pt-3">
                      Pass <code className="text-white">x-promptshield-env</code> header to tag logs.
                    </div>
                  </div>
                </div>

                {/* Scanner Analytics & Vulnerability History */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Scanned Websites History */}
                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-xl lg:col-span-2">
                    <h3 className="font-bold text-white text-base mb-1">Scanned Websites History</h3>
                    <p className="text-xs text-zinc-550 mb-4">Historical audit trails and security posture records for scanned domains</p>
                    <div className="overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950/60">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-zinc-900 text-slate-400 font-mono uppercase bg-zinc-900/60">
                            <th className="px-4 py-3.5">Domain</th>
                            <th className="px-4 py-3.5">Scanned</th>
                            <th className="px-4 py-3.5 text-center">Score</th>
                            <th className="px-4 py-3.5 text-center">Vulnerabilities</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-900 text-slate-300 font-mono">
                          {scans.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-4 py-6 text-center text-zinc-650 font-sans">
                                No website scans performed yet. Go to the Scanner tab to run your first audit.
                              </td>
                            </tr>
                          ) : (
                            scans.map((s) => {
                              const scoreColor = s.score >= 90 ? 'text-emerald-450' : s.score >= 70 ? 'text-yellow-450' : 'text-rose-455';
                              const scoreBg = s.score >= 90 ? 'bg-emerald-500/10 border-emerald-500/20' : s.score >= 70 ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-rose-500/10 border-rose-500/20';
                              return (
                                <tr key={s.id} className="hover:bg-white/2 transition-all duration-150">
                                  <td className="px-4 py-3 flex items-center space-x-2 font-sans font-semibold text-white truncate max-w-[200px]">
                                    <Globe className="w-4 h-4 text-zinc-500" />
                                    <span>{s.url.replace(/^https?:\/\//i, '')}</span>
                                  </td>
                                  <td className="px-4 py-3 text-zinc-500 font-sans">
                                    {new Date(s.timestamp).toLocaleString()}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${scoreColor} ${scoreBg}`}>
                                      {s.score}/100 ({s.grade})
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {s.vulnerabilitiesCount > 0 ? (
                                      <span className="text-rose-455 font-bold bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded text-[10px]">
                                        {s.vulnerabilitiesCount} issues
                                      </span>
                                    ) : (
                                      <span className="text-emerald-450 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded text-[10px]">
                                        Secure
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Vulnerability Distribution Summary */}
                  <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-xl lg:col-span-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base mb-1">Scanner Statistics</h3>
                      <p className="text-xs text-zinc-550 mb-4">Risk and scanner execution highlights</p>
                      
                      {(() => {
                        const totalScans = scans.length || 1;
                        const totalIssues = scans.reduce((acc, s) => acc + s.vulnerabilitiesCount, 0);
                        const avgScore = Math.round(scans.reduce((acc, s) => acc + s.score, 0) / totalScans);
                        const criticalScansCount = scans.filter(s => s.score < 70).length;

                        return (
                          <div className="space-y-4 mt-2">
                            <div className="flex justify-between items-center text-xs py-1 border-b border-zinc-900">
                              <span className="text-zinc-400">Total Scans Run</span>
                              <span className="font-mono text-white font-bold">{scans.length}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs py-1 border-b border-zinc-900">
                              <span className="text-zinc-400">Average Security Score</span>
                              <span className={`font-mono font-bold ${avgScore >= 90 ? 'text-emerald-450' : avgScore >= 70 ? 'text-yellow-450' : 'text-rose-455'}`}>{avgScore}/100</span>
                            </div>
                            <div className="flex justify-between items-center text-xs py-1 border-b border-zinc-900">
                              <span className="text-zinc-400">Total Threats Flagged</span>
                              <span className="font-mono text-rose-455 font-bold">{totalIssues} items</span>
                            </div>
                            <div className="flex justify-between items-center text-xs py-1">
                              <span className="text-zinc-400">At Critical Risk</span>
                              <span className={`font-mono font-bold ${criticalScansCount > 0 ? 'text-rose-455' : 'text-emerald-450'}`}>{criticalScansCount} sites</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    
                    <button
                      onClick={() => setActiveTab('scanner')}
                      className="w-full mt-6 bg-[#18181b] border border-zinc-800 hover:border-zinc-700 text-white font-bold text-xs py-2.5 rounded-lg transition-all duration-300 cursor-pointer shadow-md text-center"
                    >
                      Audit Another Domain
                    </button>
                  </div>
                </div>

                {/* Log Stream Panel */}
                <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl shadow-xl overflow-hidden">
                  <div className="px-6 py-5 border-b border-zinc-900 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base">Live Logs Stream</h3>
                      <p className="text-xs text-zinc-550">Real-time LLM requests intercepted and processed by PromptShield</p>
                    </div>
                    <div className="text-xs font-mono bg-stone-950 border border-zinc-900 px-3 py-1.5 rounded-lg text-white animate-pulse">
                      Live connection active
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-900 text-slate-400 text-xs font-medium uppercase font-mono bg-[#0c0c0e]">
                          <th className="px-6 py-4">Timestamp</th>
                          <th className="px-6 py-4">Key</th>
                          <th className="px-6 py-4 font-sans font-semibold">User</th>
                          <th className="px-6 py-4 font-sans font-semibold">Env</th>
                          <th className="px-6 py-4">Model</th>
                          <th className="px-6 py-4">Cache</th>
                          <th className="px-6 py-4 text-right">Latency</th>
                          <th className="px-6 py-4 text-right">Tokens</th>
                          <th className="px-6 py-4 text-right">Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900 text-slate-300 text-xs font-mono">
                        {logs.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="px-6 py-12 text-center text-slate-600 font-sans">
                              No request logs recorded. Trigger an API call to see traffic populate.
                            </td>
                          </tr>
                        ) : (
                          logs.map((log) => (
                            <tr key={log.id} className="hover:bg-white/2 transition-all duration-150">
                              <td className="px-6 py-4 text-slate-500">
                                {new Date(log.timestamp).toLocaleTimeString()}
                              </td>
                              <td className="px-6 py-4 font-sans text-white font-medium">
                                {log.apiKeyName}
                              </td>
                              <td className="px-6 py-4">
                                {log.userId ? (
                                  <span className="font-sans font-semibold text-slate-300 bg-stone-950 border border-zinc-900 px-2 py-0.5 rounded">
                                    {log.userId}
                                  </span>
                                ) : (
                                  <span className="text-slate-650">-</span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                {log.environment ? (
                                  <span className={`text-[10px] uppercase font-mono tracking-wider font-bold px-1.5 py-0.5 rounded border ${
                                    log.environment === 'production' 
                                      ? 'bg-zinc-800 text-white border border-zinc-700/50' 
                                      : 'bg-zinc-900 text-zinc-450 border border-zinc-800'
                                  }`}>
                                    {log.environment}
                                  </span>
                                ) : (
                                  <span className="text-slate-650">-</span>
                                )}
                              </td>
                              <td className="text-zinc-300 px-6 py-4">
                                {log.model}
                              </td>
                              <td className="px-6 py-4">
                                {log.wasCached ? (
                                  <span className="bg-zinc-800 text-white border border-zinc-700/50 px-2 py-0.5 rounded font-bold text-[10px]">
                                    HIT
                                  </span>
                                ) : (
                                  <span className="bg-zinc-900 text-zinc-550 border border-zinc-800 px-2 py-0.5 rounded text-[10px]">
                                    MISS
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-right text-slate-300">
                                {log.latencyMs}ms
                              </td>
                              <td className="px-6 py-4 text-right text-slate-400">
                                {log.tokens || '-'}
                              </td>
                              <td className="px-6 py-4 text-right text-white font-bold">
                                {log.cost > 0 ? `$${log.cost.toFixed(5)}` : '$0.00000'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* TAB CONTENT: API KEYS */}
            {activeTab === 'keys' && (
              <div className="space-y-8 animate-fadeIn font-sans">
                
                {/* Master Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  
                  {/* Create Key Panel */}
                  <div className="lg:col-span-1 bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-xl h-fit">
                    <h3 className="font-bold text-white text-base mb-2">Issue Key</h3>
                    <p className="text-xs text-slate-400 mb-6 leading-relaxed">Allocate virtual API credentials configured with custom rate limits and credit quotas.</p>
                    
                    <form onSubmit={handleCreateKey} className="space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Identifier / Label</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Production Web Client"
                          value={newKeyName}
                          onChange={(e) => setNewKeyName(e.target.value)}
                          className="w-full bg-[#030304] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-zinc-700 transition"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Limits (RPM)</label>
                          <input 
                            type="number" 
                            value={newKeyRpm}
                            onChange={(e) => setNewKeyRpm(Number(e.target.value))}
                            className="w-full bg-[#030304] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-zinc-700 transition"
                            required
                            min={1}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Budget (USD)</label>
                          <input 
                            type="number" 
                            step="0.01"
                            value={newKeyBudget}
                            onChange={(e) => setNewKeyBudget(Number(e.target.value))}
                            className="w-full bg-[#030304] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-zinc-700 transition"
                            required
                            min={0.1}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submittingKey}
                        className="w-full bg-gradient-to-r from-zinc-200 to-zinc-350 hover:from-white hover:to-zinc-200 text-black font-bold py-3 rounded-lg text-sm flex items-center justify-center space-x-2 transition-all duration-300 shadow-[0_0_15px_rgba(255,255,255,0.06)] disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-black" />
                        <span>{submittingKey ? 'Issuing...' : 'Generate Access Token'}</span>
                      </button>
                    </form>
                  </div>

                  {/* API Keys Table */}
                  <div className="lg:col-span-2 bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl shadow-xl overflow-hidden">
                    <div className="px-6 py-5 border-b border-zinc-900">
                      <h3 className="font-bold text-white text-base">Distributed API Credentials</h3>
                      <p className="text-xs text-slate-400">Manage, monitor, and revoke issued proxy keys instantly.</p>
                    </div>

                    <div className="divide-y divide-zinc-900">
                      {apiKeys.length === 0 ? (
                        <div className="px-6 py-12 text-center text-slate-550 text-sm">
                          No active developer keys found. Generate one to start proxying.
                        </div>
                      ) : (
                        apiKeys.map((key) => {
                          const percentage = Math.min((key.usedCredits / key.maxCredits) * 100, 100);
                          return (
                            <div key={key.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0 hover:bg-white/2 transition-all duration-150">
                              <div className="space-y-1.5">
                                <h4 className="font-bold text-white text-sm flex items-center space-x-2">
                                  <span>{key.name}</span>
                                  {key.key === 'shld_live_devkey12345' && (
                                    <span className="text-[9px] uppercase tracking-wider font-mono font-bold bg-zinc-900 text-white border border-zinc-800 px-1.5 py-0.5 rounded animate-pulse">DEV DEFAULT</span>
                                  )}
                                </h4>
                                <div className="flex items-center space-x-2">
                                  <span className="font-mono text-xs text-slate-350 select-all tracking-wider">{key.key}</span>
                                  <button
                                    onClick={() => copyToClipboard(key.key)}
                                    className="text-slate-500 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                                    title="Copy to Clipboard"
                                  >
                                    {copiedKey === key.key ? (
                                      <Check className="w-3.5 h-3.5 text-white" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  Rate Limit: {key.rateLimit} RPM • Issued: {new Date(key.createdAt).toLocaleDateString()}
                                </div>
                              </div>

                              <div className="flex items-center space-x-6">
                                <div className="text-right space-y-1.5">
                                  <div className="text-xs font-mono text-slate-300">
                                    Used: <span className="font-bold">${key.usedCredits.toFixed(4)}</span> / ${key.maxCredits.toFixed(2)}
                                  </div>
                                  {/* Progress bar */}
                                  <div className="w-36 h-1.5 bg-stone-950 rounded-full overflow-hidden border border-zinc-900">
                                    <div 
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        percentage > 85 ? 'bg-rose-550 shadow-[0_0_8px_rgba(244,63,94,0.4)]' : percentage > 50 ? 'bg-zinc-550' : 'bg-gradient-to-r from-zinc-300 to-white'
                                      }`}
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                </div>

                                <button
                                  onClick={() => handleDeleteKey(key.id)}
                                  className="text-slate-500 hover:text-rose-450 p-2 rounded-lg hover:bg-stone-950 border border-transparent hover:border-zinc-850 transition-all duration-200"
                                  title="Revoke Token"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                </div>

                {/* API Integration Guide Box */}
                <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl p-6 shadow-2xl">
                  <h3 className="font-bold text-white text-base mb-1">Developer SDK Integration Guide</h3>
                  <p className="text-xs text-slate-400 mb-6">Redirect your model calls by modifying your client instantiation config.</p>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-mono text-xs">
                    
                    <div>
                      <h4 className="text-slate-200 font-bold mb-2.5 flex items-center space-x-2 font-sans">
                        <span className="w-2 h-2 bg-zinc-350 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.4)] animate-pulse"></span>
                        <span>Node.js SDK Integration</span>
                      </h4>
                      <pre className="bg-[#030304] border border-zinc-900 rounded-xl p-4 text-slate-450 overflow-x-auto leading-relaxed shadow-inner">
{`import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: 'shld_live_devkey12345',
  baseURL: 'http://localhost:3000/v1' 
});

const completion = await groq.chat.completions.create({
  model: 'llama-3.3-70b-versatile',
  messages: [{ role: 'user', content: 'Hi' }],
  stream: true,
  headers: {
    'x-promptshield-user-id': 'customer_user_abc123',
    'x-promptshield-env': 'production'
  }
});`}
                      </pre>
                    </div>

                    <div>
                      <h4 className="text-slate-200 font-bold mb-2.5 flex items-center space-x-2 font-sans">
                        <span className="w-2 h-2 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.4)] animate-pulse"></span>
                        <span>Python SDK Integration</span>
                      </h4>
                      <pre className="bg-[#030304] border border-zinc-900 rounded-xl p-4 text-slate-450 overflow-x-auto leading-relaxed shadow-inner">
{`from openai import OpenAI

client = OpenAI(
    api_key="shld_live_devkey12345",
    base_url="http://localhost:3000/v1"
)

response = client.chat.completions.create(
    model="llama-3.3-70b-versatile",
    messages=[{"role": "user", "content": "Hi"}],
    stream=True,
    extra_headers={
        "x-promptshield-user-id": "customer_user_abc123",
        "x-promptshield-env": "production"
    }
)`}
                      </pre>
                    </div>

                  </div>
                </div>

              </div>
            )}

            {/* TAB CONTENT: SETTINGS & GUARDRAILS */}
            {activeTab === 'settings' && (
              <div className="space-y-8 animate-fadeIn max-w-3xl font-sans">
                
                {/* App Configuration Settings Panel */}
                <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl shadow-xl overflow-hidden">
                  <div className="px-6 py-5 border-b border-zinc-900">
                    <h3 className="font-bold text-white text-base">Guardrails & Upstream Configurations</h3>
                    <p className="text-xs text-slate-400">Configure global prompt caching, failovers, and master connection API keys.</p>
                  </div>

                  <div className="p-6 space-y-6">
                    
                    {/* Cache Guardrail */}
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 pr-4">
                        <h4 className="text-sm font-semibold text-white">Cache Layer Shield</h4>
                        <p className="text-xs text-slate-400">Stores prompt hash outputs and returns identical inputs immediately. Reduces latency to sub-5ms and completely eliminates API costs for duplicate runs.</p>
                      </div>
                      <button
                        onClick={() => handleUpdateConfig({ cachingEnabled: !config.cachingEnabled })}
                        className={`w-12 h-6.5 rounded-full flex items-center transition-all duration-300 focus:outline-none cursor-pointer ${
                          config.cachingEnabled ? 'bg-gradient-to-r from-zinc-200 to-zinc-400 justify-end' : 'bg-zinc-800 justify-start'
                        } p-1 shadow-inner`}
                      >
                        <span className="w-4.5 h-4.5 bg-white rounded-full shadow-md"></span>
                      </button>
                    </div>

                    {config.cachingEnabled && (
                      <div className="pl-6 border-l-2 border-zinc-800 py-2 animate-fadeIn">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cache Time-To-Live (Seconds)</label>
                        <div className="flex items-center space-x-3">
                          <input 
                            type="number"
                            value={config.cacheTtlSeconds}
                            onChange={(e) => handleUpdateConfig({ cacheTtlSeconds: Number(e.target.value) })}
                            className="bg-[#030304] border border-zinc-800 rounded-lg px-4 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-zinc-700 transition w-36"
                          />
                          <span className="text-xs text-zinc-550">({Math.round(config.cacheTtlSeconds / 60)} minutes cache expiration)</span>
                        </div>
                      </div>
                    )}

                    <div className="h-px bg-zinc-900"></div>

                    {/* Failover Guardrail */}
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 pr-4">
                        <h4 className="text-sm font-semibold text-white">Dynamic Uptime Failover</h4>
                        <p className="text-xs text-slate-400">If the primary API (Groq) fails or triggers limits, dynamically re-routes request payloads to a configured backup model (e.g. OpenAI) to ensure 100% uptime.</p>
                      </div>
                      <button
                        onClick={() => handleUpdateConfig({ failoverEnabled: !config.failoverEnabled })}
                        className={`w-12 h-6.5 rounded-full flex items-center transition-all duration-300 focus:outline-none cursor-pointer ${
                          config.failoverEnabled ? 'bg-gradient-to-r from-zinc-200 to-zinc-400 justify-end' : 'bg-zinc-800 justify-start'
                        } p-1 shadow-inner`}
                      >
                        <span className="w-4.5 h-4.5 bg-white rounded-full shadow-md"></span>
                      </button>
                    </div>

                    <div className="h-px bg-zinc-900"></div>

                    {/* API keys inputs */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                          <span>Primary API Provider Key (Groq)</span>
                          {config.primaryApiKey && <span className="text-[9px] bg-zinc-800 text-white border border-zinc-700/50 px-1.5 py-0.5 rounded font-mono font-bold tracking-wider animate-pulse">CONNECTED</span>}
                        </label>
                        <input 
                          type="password"
                          placeholder="gsk_..."
                          value={config.primaryApiKey}
                          onChange={(e) => handleUpdateConfig({ primaryApiKey: e.target.value })}
                          className="w-full bg-[#030304] border border-stone-800 rounded-lg px-4 py-2.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-zinc-700 transition"
                        />
                        <p className="text-[10px] text-zinc-555 mt-1">Default upstream key used to invoke Groq llama models.</p>
                      </div>

                      {config.failoverEnabled && (
                        <div className="animate-fadeIn">
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                            <span>Backup API Provider Key (OpenAI / Secondary Groq Key)</span>
                          </label>
                          <input 
                            type="password"
                            placeholder="sk-proj-..."
                            value={config.failoverApiKey}
                            onChange={(e) => handleUpdateConfig({ failoverApiKey: e.target.value })}
                            className="w-full bg-[#030304] border border-stone-850 rounded-lg px-4 py-2.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-zinc-700 transition"
                          />
                          <p className="text-[10px] text-zinc-555 mt-1">Key used as a backup if the primary key runs into service limits.</p>
                        </div>
                      )}
                    </div>

                  </div>
                </div>

                {/* Secure Environment Notice */}
                <div className="bg-zinc-900/20 border border-zinc-900 rounded-2xl p-5 flex items-start space-x-3 text-slate-400 text-xs">
                  <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                  <div className="leading-relaxed">
                    <p className="font-semibold text-slate-200">Local Isolation Mode Enabled</p>
                    <p className="mt-1">All keys and configuration options are saved directly in your workspace directory inside the <code className="text-white font-mono">database.json</code> file. PromptShield never shares your credentials with any external third party.</p>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
}

function WebCheckScannerReport({
  scanReport,
  onOpenKeys,
}: {
  scanReport: any;
  onOpenKeys: () => void;
}) {
  const vulnerabilities = scanReport?.vulnerabilities || [];
  const issueCounts = vulnerabilities.reduce(
    (acc: { critical: number; high: number; medium: number; low: number }, vuln: any) => {
      const severity = String(vuln.severity || '').toLowerCase();
      if (severity === 'critical') acc.critical += 1;
      else if (severity === 'high') acc.high += 1;
      else if (severity === 'medium') acc.medium += 1;
      else acc.low += 1;
      return acc;
    },
    { critical: 0, high: 0, medium: 0, low: 0 }
  );

  const issues = issueCounts.critical + issueCounts.high;
  const warnings = issueCounts.medium;
  const informational = issueCounts.low;
  const passes = Math.max((scanReport?.meta?.totalHeadersCount || 6) - (scanReport?.meta?.secureHeadersCount || 0), 0);

  return (
    <div className="space-y-7 animate-fadeIn">
      <section className="bg-zinc-900/55 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-mono">Advisory</p>
            <h2 className="text-2xl font-semibold text-white mt-1 break-all">{scanReport?.domain || 'Target Site'}</h2>
            <p className="text-xs text-zinc-400 mt-1">Security report generated at {new Date().toLocaleString()}</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-[10px] uppercase text-zinc-500 font-mono">Grade</p>
              <p className="text-4xl font-black text-white">{scanReport?.grade || '-'}</p>
              <p className="text-xs text-zinc-400">Score {scanReport?.score || 0}/100</p>
            </div>
            <div className="h-16 w-px bg-zinc-800" />
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <Clock className="w-3.5 h-3.5" />
                <span>Response time: {scanReport?.meta?.responseTimeMs ?? '-'}ms</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-300">
                <Unlock className="w-3.5 h-3.5" />
                <span>{scanReport?.meta?.isHttps ? 'HTTPS enabled' : 'HTTPS not detected'}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-300">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Risk: ${Number(scanReport?.financialRiskUSDHour || 0).toFixed(2)}/hr</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-rose-950/30 border border-rose-500/25 rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-rose-300">Issues</p>
          <p className="text-2xl font-bold text-rose-100 mt-1">{issues}</p>
        </div>
        <div className="bg-amber-950/20 border border-amber-500/25 rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-amber-300">Warnings</p>
          <p className="text-2xl font-bold text-amber-100 mt-1">{warnings}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400">Informational</p>
          <p className="text-2xl font-bold text-zinc-100 mt-1">{informational}</p>
        </div>
        <div className="bg-emerald-950/20 border border-emerald-500/25 rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-emerald-300">Passes</p>
          <p className="text-2xl font-bold text-emerald-100 mt-1">{passes}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="bg-zinc-900/45 border border-zinc-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">HTTP Security</h3>
          <p className="text-xs text-zinc-500 mt-1">Header posture and protocol safety checks.</p>
          <div className="mt-4 space-y-2 text-xs">
            {[
              ['Content-Security-Policy', scanReport?.meta?.headersChecked?.csp],
              ['Strict-Transport-Security', scanReport?.meta?.headersChecked?.hsts],
              ['X-Content-Type-Options', scanReport?.meta?.headersChecked?.xcontent],
              ['X-Frame-Options', scanReport?.meta?.headersChecked?.xframe],
              ['Referrer-Policy', scanReport?.meta?.headersChecked?.referrer],
              ['Permissions-Policy', scanReport?.meta?.headersChecked?.permissionsPolicy],
            ].map(([name, ok]) => (
              <div key={String(name)} className="flex items-center justify-between border-b border-zinc-800/70 pb-2 last:border-0">
                <span className="text-zinc-300">{name}</span>
                <span className={ok ? 'text-emerald-300' : 'text-rose-300'}>{ok ? 'Pass' : 'Missing'}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="bg-zinc-900/45 border border-zinc-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Threats</h3>
          <p className="text-xs text-zinc-500 mt-1">Validated leaks, endpoint exposure, and route findings.</p>
          <div className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Exposed credentials</span>
              <span className="text-zinc-100 font-mono">{scanReport?.leaks?.length || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Exposed server files</span>
              <span className="text-zinc-100 font-mono">{scanReport?.exposedFiles?.length || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Unprotected endpoints</span>
              <span className="text-zinc-100 font-mono">
                {(scanReport?.endpointChecks || []).filter((c: any) => c.status === 'unprotected').length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Prompt-injection vulnerable</span>
              <span className="text-zinc-100 font-mono">
                {(scanReport?.endpointChecks || []).filter((c: any) => c.injectionVulnerable).length}
              </span>
            </div>
            <div className="pt-2">
              <button
                onClick={onOpenKeys}
                className="w-full bg-zinc-100 text-black hover:bg-white font-semibold py-2 rounded-lg transition-colors"
              >
                Open API Keys Guardrails
              </button>
            </div>
          </div>
        </article>
      </section>

      <section className="space-y-3">
        <details className="bg-zinc-900/45 border border-zinc-800 rounded-xl p-4" open>
          <summary className="cursor-pointer text-sm font-semibold text-white">Vulnerabilities</summary>
          <div className="mt-3 space-y-2">
            {(scanReport?.vulnerabilities || []).length === 0 && (
              <p className="text-xs text-zinc-400">No vulnerabilities were detected in this scan.</p>
            )}
            {(scanReport?.vulnerabilities || []).map((vuln: any, idx: number) => (
              <div key={idx} className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-white font-medium">{vuln.title}</p>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-300">{vuln.severity}</span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">{vuln.description}</p>
              </div>
            ))}
          </div>
        </details>

        <details className="bg-zinc-900/45 border border-zinc-800 rounded-xl p-4" open>
          <summary className="cursor-pointer text-sm font-semibold text-white">Endpoint Checks</summary>
          <div className="mt-3 space-y-2">
            {(scanReport?.endpointChecks || []).map((check: any, idx: number) => (
              <div key={idx} className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-zinc-200 font-mono">{check.path}</p>
                  <span className="uppercase tracking-wider text-zinc-400">{check.status}</span>
                </div>
                <p className="text-zinc-400 mt-1">{check.message || 'No details'}</p>
              </div>
            ))}
          </div>
        </details>

        <details className="bg-zinc-900/45 border border-zinc-800 rounded-xl p-4">
          <summary className="cursor-pointer text-sm font-semibold text-white">Detected Paths</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {(scanReport?.detectedEndpoints || []).map((ep: string, idx: number) => (
              <span key={idx} className="text-xs font-mono bg-zinc-950 border border-zinc-800 text-zinc-200 px-2 py-1 rounded-md">
                {ep}
              </span>
            ))}
          </div>
        </details>
      </section>

      {scanReport?.meta && <DiagnosticsChecklist scanReport={scanReport} />}
    </div>
  );
}

function DiagnosticsChecklist({ scanReport }: { scanReport: any }) {
  if (!scanReport || !scanReport.meta) return null;
  
  return (
    <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-900 rounded-2xl shadow-2xl p-6 space-y-6 font-sans mt-8 text-left">
      <div className="border-b border-zinc-900 pb-4">
        <h3 className="font-bold text-white text-base">Advanced Diagnostics Checklist</h3>
        <p className="text-xs text-zinc-550">Deeper network, server configuration, and static site asset metadata analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1: Granular Security Headers Check */}
        <div className="lg:col-span-1 space-y-4">
          <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-mono">HTTP Security Headers</h4>
          <div className="space-y-2.5">
            {[
              { key: 'csp', name: 'Content-Security-Policy (CSP)', desc: 'Blocks unauthorized scripts and cross-site scripting (XSS).' },
              { key: 'hsts', name: 'Strict-Transport-Security', desc: 'Enforces secure HTTPS connections for all browser requests.' },
              { key: 'xframe', name: 'X-Frame-Options', desc: 'Prevents clickjacking attacks by disabling unauthorized frames.' },
              { key: 'xcontent', name: 'X-Content-Type-Options', desc: 'Prevents MIME-type sniffing of application resources.' },
              { key: 'referrer', name: 'Referrer-Policy', desc: 'Controls metadata sent in the HTTP Referer header.' },
              { key: 'permissionsPolicy', name: 'Permissions-Policy', desc: 'Restricts access to browser APIs (camera, geoloc, etc).' }
            ].map((header) => {
              const isPresent = !!(scanReport.meta.headersChecked && scanReport.meta.headersChecked[header.key]);
              return (
                <div key={header.key} className="bg-[#030304] border border-zinc-850 rounded-xl p-3.5 flex items-start space-x-3">
                  <div className={`p-1.5 rounded-lg border mt-0.5 flex-shrink-0 flex items-center justify-center ${
                    isPresent ? 'bg-zinc-800/50 border-zinc-700/50 text-white' : 'bg-rose-500/10 border-rose-500/20 text-rose-550'
                  }`}>
                    {isPresent ? <Check className="w-3.5 h-3.5 text-zinc-300" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />}
                  </div>
                  <div className="space-y-1 w-full">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white leading-none">{header.name}</span>
                      <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded border font-semibold ${
                        isPresent ? 'bg-zinc-900 text-zinc-300 border-zinc-800' : 'bg-rose-500/10 text-rose-550 border-rose-500/20'
                      }`}>
                        {isPresent ? 'Secure' : 'Missing'}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-550 leading-relaxed mt-1">{header.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2: Cookie Security & Server tech disclosure */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Server Disclosure Section */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-mono">Server Footprint Audit</h4>
            <div className="bg-[#030304] border border-zinc-850 rounded-xl p-4 space-y-3">
              <div>
                <div className="text-[10px] text-zinc-550 uppercase font-mono">Server Software Signature</div>
                <div className="text-xs font-bold text-white mt-1 font-mono">
                  {scanReport.meta.serverHeader ? (
                    <span className="text-amber-500">{scanReport.meta.serverHeader}</span>
                  ) : (
                    <span className="text-zinc-400 font-sans">Not Disclosed (Protected)</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-550 uppercase font-mono">Application Framework</div>
                <div className="text-xs font-bold text-white mt-1 font-mono">
                  {scanReport.meta.poweredByHeader ? (
                    <span className="text-amber-500">{scanReport.meta.poweredByHeader}</span>
                  ) : (
                    <span className="text-zinc-400 font-sans">Not Disclosed (Protected)</span>
                  )}
                </div>
              </div>
              <div className="text-[10px] text-zinc-555 leading-relaxed pt-1.5 border-t border-zinc-900 font-sans">
                {!scanReport.meta.serverHeader && !scanReport.meta.poweredByHeader ? (
                  <span className="text-zinc-450">✔ No backend technology signatures leaked in headers. Good isolation.</span>
                ) : (
                  <span className="text-amber-550">⚠ Leaking framework or server software metadata helps attackers locate target CVEs.</span>
                )}
              </div>
            </div>
          </div>

          {/* Cookie Audit Section */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-mono">Cookie Flag Security</h4>
            <div className="bg-[#030304] border border-zinc-850 rounded-xl p-4">
              {!scanReport.meta.cookiesChecked ? (
                <div className="text-xs text-zinc-500 flex items-center space-x-2 py-1">
                  <Check className="w-4 h-4 text-zinc-400" />
                  <span>No session cookies set during handshake.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400">Total Cookies Set</span>
                    <span className="font-mono text-white font-bold">{scanReport.meta.cookiesChecked.count}</span>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-zinc-900">
                    {[
                      { label: 'HttpOnly Flag', val: scanReport.meta.cookiesChecked.allHttpOnly, desc: 'Prevents client-side scripts from reading cookies' },
                      { label: 'Secure Flag', val: scanReport.meta.cookiesChecked.allSecure, desc: 'Forces cookies to be transmitted only via HTTPS' },
                      { label: 'SameSite Flag', val: scanReport.meta.cookiesChecked.allSameSite, desc: 'Prevents CSRF attacks via cross-site request routing' }
                    ].map((flag, i) => (
                      <div key={i} className="flex items-center justify-between text-[11px] py-1 border-b border-zinc-900/55 last:border-0">
                        <div className="space-y-0.5">
                          <div className="text-zinc-300 font-semibold">{flag.label}</div>
                          <div className="text-[9px] text-zinc-555 leading-none">{flag.desc}</div>
                        </div>
                        <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded font-bold border ${
                          flag.val ? 'bg-zinc-900 text-zinc-300 border-zinc-800' : 'bg-rose-500/10 text-rose-550 border-rose-500/20'
                        }`}>
                          {flag.val ? 'Secure' : 'Vulnerable'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Column 3: Site Discovery files and asset counts */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Site Discovery files */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-mono">Web Discovery Integrations</h4>
            <div className="bg-[#030304] border border-zinc-850 rounded-xl p-4 space-y-3.5">
              {[
                { label: 'robots.txt', val: scanReport.meta.robotsTxtPresent, desc: 'Defines crawler directions. Search for hidden paths.' },
                { label: 'security.txt', val: scanReport.meta.securityTxtPresent, desc: 'v12.2.0 RFC 9116 security vulnerability reporting contact.' },
                { label: 'sitemap.xml', val: scanReport.meta.sitemapXmlPresent, desc: 'Google Search index indexing schema mapping path.' }
              ].map((file, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <div className="text-zinc-200 font-semibold">{file.label}</div>
                    <div className="text-[10px] text-zinc-550">{file.desc}</div>
                  </div>
                  <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded font-bold border ${
                    file.val ? 'bg-zinc-900 text-zinc-300 border-zinc-800' : 'bg-zinc-950 text-zinc-650 border-zinc-900'
                  }`}>
                    {file.val ? 'Found' : 'Missing'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Page Assets Details */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-mono">Resource Distribution</h4>
            <div className="bg-[#030304] border border-zinc-850 rounded-xl p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-zinc-500" />
                  <span>JavaScript Bundles</span>
                </span>
                <span className="font-mono text-white font-bold">{scanReport.meta.scriptCount ?? 0} files</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-zinc-500" />
                  <span>CSS Stylesheets</span>
                </span>
                <span className="font-mono text-white font-bold">{scanReport.meta.cssCount ?? 0} files</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 flex items-center space-x-1.5">
                  <Image className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Images Scanned</span>
                </span>
                <span className="font-mono text-white font-bold">{scanReport.meta.imgCount ?? 0} assets</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
