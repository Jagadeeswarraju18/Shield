import type { CheckResult, CredentialResult } from '@/types/scan';

const PATTERNS: Record<string, RegExp> = {
  groq: /gsk_[a-zA-Z0-9]{48}/g,
  openai: /sk-proj-[a-zA-Z0-9_-]{40,80}/g,
  openai_legacy: /sk-[a-zA-Z0-9]{48}/g,
  anthropic: /sk-ant-[a-zA-Z0-9_-]{40,100}/g,
  stripe_secret: /sk_live_[a-zA-Z0-9]{24,32}/g,
  aws_key: /AKIA[0-9A-Z]{16}/g,
};

function scanContent(text: string, source: string): Array<{ type: string; source: string; key: string }> {
  const leaks: Array<{ type: string; source: string; key: string }> = [];
  for (const [provider, regex] of Object.entries(PATTERNS)) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      leaks.push({ type: provider.toUpperCase(), key: match[0], source });
    }
  }
  return leaks;
}

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PromptShieldScanner/2.0' },
      signal, next: { revalidate: 0 },
    });
    const html = await res.text();

    const leaks = scanContent(html, 'index.html');

    const scriptRegex = /<script[^>]*src=["']([^"']+)["']/gi;
    let match;
    const scriptUrls: string[] = [];
    while ((match = scriptRegex.exec(html)) !== null) {
      let src = match[1];
      if (src.startsWith('//')) src = `https:${src}`;
      else if (src.startsWith('/')) src = `${new URL(url).origin}${src}`;
      else if (!/^https?:\/\//i.test(src)) src = `${new URL(url).origin}/${src}`;
      scriptUrls.push(src);
    }

    await Promise.all(scriptUrls.slice(0, 5).map(async (scriptUrl) => {
      try {
        const scriptRes = await fetch(scriptUrl, { signal, next: { revalidate: 0 } });
        if (scriptRes.ok) {
          const scriptText = await scriptRes.text();
          leaks.push(...scanContent(scriptText, scriptUrl.split('/').pop() || 'script.js'));
        }
      } catch {}
    }));

    const unique = new Map<string, typeof leaks[0]>();
    leaks.forEach(l => unique.set(`${l.type}:${l.key}`, l));

    const result: CredentialResult = { leaks: Array.from(unique.values()) };
    return {
      status: result.leaks.length === 0 ? 'pass' : 'fail',
      label: 'Credential Leaks',
      summary: result.leaks.length > 0 ? `${result.leaks.length} potential leak(s)` : 'None detected',
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Credential Leaks', summary: 'Scan failed', error: err.message };
  }
}
