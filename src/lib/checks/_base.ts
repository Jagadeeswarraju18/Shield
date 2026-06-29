const CHECK_TIMEOUT = 10000;

export interface CheckConfig {
  url: string;
  hostname: string;
  domain: string;
  signal?: AbortSignal;
}

export function parseTarget(url: string): { hostname: string; domain: string; href: string; port?: string } {
  const parsed = new URL(url);
  const hostname = parsed.hostname;
  const parts = hostname.split('.');
  const domain = parts.length > 2 ? parts.slice(-2).join('.') : hostname;
  return { hostname, domain, href: url, port: parsed.port || undefined };
}

export function withTimeout<T>(promise: Promise<T>, ms: number = CHECK_TIMEOUT): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
  });

  // Attach a dummy catch handler to the original promise to prevent Node.js unhandledRejection
  // crashes if the resolved task rejects after the timeout duration has already passed.
  promise.catch(() => {});

  return Promise.race([
    promise.then((val) => {
      clearTimeout(timer);
      return val;
    }),
    timeoutPromise,
  ]);
}

export function obfuscateKey(key: string): string {
  if (key.length <= 12) return '***';
  return `${key.slice(0, 8)}...${key.slice(-4)}`;
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) PromptShieldScanner/2.0';

export async function httpGet(url: string, options?: any): Promise<{ data: any; headers: Headers; status: number }> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, ...options?.headers },
    signal: options?.signal,
    next: { revalidate: 0 },
  });
  const text = await res.text();
  let data: any = text;
  try { data = JSON.parse(text); } catch {}
  return { data, headers: res.headers, status: res.status };
}

export async function httpPost(url: string, body: any, options?: any): Promise<{ data: any; status: number }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'User-Agent': UA,
      'Content-Type': options?.form ? 'application/x-www-form-urlencoded' : 'application/json',
      ...options?.headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    signal: options?.signal,
    next: { revalidate: 0 },
  });
  const text = await res.text();
  let data: any = text;
  try { data = JSON.parse(text); } catch {}
  return { data, status: res.status };
}

export function getBaseDomain(hostname: string): string {
  const parts = hostname.split('.');
  return parts.length > 2 ? parts.slice(-2).join('.') : hostname;
}

export function isIP(hostname: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':');
}

export { UA };
