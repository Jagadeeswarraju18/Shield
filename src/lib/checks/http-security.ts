import { httpGet } from './_base';
import type { CheckResult, HttpSecurityResult } from '@/types/scan';

const HEADERS_MAP: Record<string, keyof HttpSecurityResult> = {
  'content-security-policy': 'contentSecurityPolicy',
  'strict-transport-security': 'strictTransportPolicy',
  'x-content-type-options': 'xContentTypeOptions',
  'x-frame-options': 'xFrameOptions',
  'x-xss-protection': 'xXSSProtection',
  'referrer-policy': 'referrerPolicy',
  'permissions-policy': 'permissionsPolicy',
  'cross-origin-opener-policy': 'crossOriginOpenerPolicy',
  'cross-origin-resource-policy': 'crossOriginResourcePolicy',
  'cross-origin-embedder-policy': 'crossOriginEmbedderPolicy',
};

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await httpGet(url, { signal });
    const result: HttpSecurityResult = {
      contentSecurityPolicy: false,
      strictTransportPolicy: false,
      xContentTypeOptions: false,
      xFrameOptions: false,
      xXSSProtection: false,
      referrerPolicy: false,
      permissionsPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      crossOriginEmbedderPolicy: false,
    };

    for (const [header, key] of Object.entries(HEADERS_MAP)) {
      if (res.headers.has(header)) (result as any)[key] = true;
    }

    const present = Object.values(result).filter(Boolean).length;
    return {
      status: present >= 6 ? 'pass' : present >= 3 ? 'warn' : 'fail',
      label: 'HTTP Security',
      summary: `${present}/10 security headers present`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'HTTP Security', summary: 'Check failed', error: err.message };
  }
}
