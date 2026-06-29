import { httpGet } from './_base';
import type { CheckResult, CookieResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await httpGet(url, { signal });
    const setCookieHeaders = res.headers.getSetCookie ? res.headers.getSetCookie() : [];

    if (setCookieHeaders.length === 0) {
      return { status: 'pass', label: 'Cookies', summary: 'No cookies set', details: { count: 0, cookies: [] } };
    }

    let allHttpOnly = true;
    let allSecure = true;
    let allSameSite = true;
    const cookies: CookieResult['cookies'] = [];

    for (const cookie of setCookieHeaders) {
      const parts = cookie.split(';').map(s => s.trim());
      const nameValue = parts[0].split('=');
      const cookieLower = cookie.toLowerCase();
      const httpOnly = cookieLower.includes('httponly');
      const secure = cookieLower.includes('secure');
      const hasSameSite = cookieLower.includes('samesite');
      const sameSite = parts.find(p => p.toLowerCase().startsWith('samesite='))?.split('=')[1];

      if (!httpOnly) allHttpOnly = false;
      if (!secure) allSecure = false;
      if (!hasSameSite) allSameSite = false;

      cookies.push({
        name: nameValue[0],
        value: nameValue.slice(1).join('='),
        httpOnly,
        secure,
        sameSite,
        expires: parts.find(p => p.toLowerCase().startsWith('expires='))?.split('=')[1],
        path: parts.find(p => p.toLowerCase().startsWith('path='))?.split('=')[1],
        domain: parts.find(p => p.toLowerCase().startsWith('domain='))?.split('=')[1],
      });
    }

    const result: CookieResult = { count: setCookieHeaders.length, allHttpOnly, allSecure, allSameSite, cookies };
    const issues = [!allHttpOnly && '!HttpOnly', !allSecure && '!Secure', !allSameSite && '!SameSite'].filter(Boolean);

    return {
      status: issues.length === 0 ? 'pass' : issues.length <= 1 ? 'warn' : 'fail',
      label: 'Cookies',
      summary: `${setCookieHeaders.length} cookie(s) set${issues.length > 0 ? ` (${issues.join(', ')})` : ''}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Cookies', summary: 'Check failed', error: err.message };
  }
}
