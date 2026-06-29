import { parseTarget, httpGet } from './_base';
import type { CheckResult, ThreatResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);

    let safeBrowsing: any = { skipped: 'No API key configured' };
    let urlHaus: any = { skipped: 'Unavailable' };
    let phishTank: any = { skipped: 'Unavailable' };
    let cloudmersive: any = { skipped: 'No API key configured' };

    const GOOGLE_API_KEY = process.env.GOOGLE_CLOUD_API_KEY;

    if (GOOGLE_API_KEY) {
      try {
        const safeRes = await fetch(
          `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${GOOGLE_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              threatInfo: {
                threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
                platformTypes: ['ANY_PLATFORM'],
                threatEntryTypes: ['URL'],
                threatEntries: [{ url }],
              },
            }),
            signal, next: { revalidate: 0 },
          }
        );
        const safeData = await safeRes.json();
        safeBrowsing = safeData?.matches ? { unsafe: true, details: safeData.matches } : { unsafe: false };
      } catch {}
    }

    try {
      const hausRes = await fetch('https://urlhaus-api.abuse.ch/v1/host/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `host=${hostname}`,
        signal, next: { revalidate: 0 },
      });
      if (hausRes.ok) urlHaus = await hausRes.json();
    } catch {}

    try {
      const ptRes = await fetch('https://checkurl.phishtank.com/checkurl/', {
        method: 'POST',
        headers: { 'User-Agent': 'phishtank/web-check', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `url=${Buffer.from(url).toString('base64')}&format=json`,
        signal, next: { revalidate: 0 },
      });
      if (ptRes.ok) phishTank = await ptRes.json();
    } catch {}

    const result: ThreatResult = { safeBrowsing, urlHaus, phishTank, cloudmersive };
    const isUnsafe = safeBrowsing?.unsafe || urlHaus?.query_status === 'ok' || phishTank?.results?.in_database === true;

    return {
      status: isUnsafe ? 'fail' : 'pass',
      label: 'Threat Intel',
      summary: isUnsafe ? 'Threat detected' : 'No threats found',
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'Threat Intel', summary: 'Check failed', error: err.message };
  }
}
