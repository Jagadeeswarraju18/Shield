import { parseTarget } from './_base';
import type { CheckResult, RankResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);

    let globalRank: number | undefined;
    let estimatedVisitors: number | undefined;

    try {
      const res = await fetch(`https://www.alexa.com/siteinfo/${hostname}`, {
        signal, next: { revalidate: 0 }, headers: { 'User-Agent': 'Mozilla/5.0' }
      });
    } catch {}

    try {
      const similarRes = await fetch(`https://api.similarweb.com/v1/similar-rank/${hostname}/rank?api_key=demo`, {
        signal, next: { revalidate: 0 }
      });
      if (similarRes.ok) {
        const data = await similarRes.json();
        globalRank = data?.rank;
      }
    } catch {}

    const result: RankResult = { globalRank, estimatedVisitors };
    if (globalRank) {
      return { status: 'pass', label: 'Site Rank', summary: `Global rank ~${globalRank}`, details: result };
    }
    return { status: 'skipped', label: 'Site Rank', summary: 'Rank data unavailable (requires API key)', details: result };
  } catch (err: any) {
    return { status: 'skipped', label: 'Site Rank', summary: 'Unavailable', error: err.message };
  }
}
