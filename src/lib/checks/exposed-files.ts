import { parseTarget, httpGet } from './_base';
import type { CheckResult, ExposedFilesResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname, href } = parseTarget(url);
    const base = `${href.startsWith('https') ? 'https' : 'http'}://${hostname}`;
    const exposed: string[] = [];

    const filesToCheck = [
      { path: '/.env', label: '.env' },
      { path: '/.env.local', label: '.env.local' },
      { path: '/.git/config', label: '.git/config' },
      { path: '/package.json', label: 'package.json' },
      { path: '/.gitignore', label: '.gitignore' },
    ];

    for (const file of filesToCheck) {
      try {
        const res = await fetch(`${base}${file.path}`, {
          signal, next: { revalidate: 0 },
          headers: { 'User-Agent': 'PromptShieldScanner/2.0' },
        });
        if (res.ok) {
          const text = await res.text();
          if (!text.includes('<!DOCTYPE') && !text.includes('<html') && text.length > 10) {
            const isEnv = file.path.includes('.env') && (text.includes('=') || text.includes('KEY') || text.includes('SECRET'));
            const isGit = file.path.includes('.git') && text.includes('[core]');
            const isPackage = file.path.includes('package.json') && text.includes('"dependencies"');
            if (isEnv || isGit || isPackage) {
              exposed.push(file.label);
            }
          }
        }
      } catch {}
    }

    const result: ExposedFilesResult = { files: exposed };
    return {
      status: exposed.length === 0 ? 'pass' : 'fail',
      label: 'Exposed Files',
      summary: exposed.length > 0 ? `${exposed.length} file(s) exposed: ${exposed.join(', ')}` : 'None exposed',
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Exposed Files', summary: 'Check failed', error: err.message };
  }
}
