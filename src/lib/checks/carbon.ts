import { parseTarget, httpGet } from './_base';
import type { CheckResult, CarbonResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await httpGet(url, { signal });
    const html = typeof res.data === 'string' ? res.data : '';
    const pageSizeBytes = new TextEncoder().encode(html).length;

    const bytesPerVisit = pageSizeBytes;
    const gramsPerVisit = (bytesPerVisit / 1000000) * 0.6;
    const annualVisits = 10000;
    const gramsPerAnnual = gramsPerVisit * annualVisits;

    let isGreen = false;
    try {
      const greenRes = await fetch(`https://api.thegreenwebfoundation.org/api/v2/greencheck/${parseTarget(url).hostname}`, { signal, next: { revalidate: 0 } });
      const greenData = await greenRes.json();
      isGreen = greenData?.green === true;
    } catch {}

    const cleanerThan = Math.max(0, Math.min(100, Math.round(100 - (gramsPerVisit / 3) * 100)));

    const result: CarbonResult = {
      gramsPerVisit: parseFloat(gramsPerVisit.toFixed(4)),
      gramsPerAnnual: parseFloat(gramsPerAnnual.toFixed(2)),
      isGreen,
      cleanerThan,
    };

    return {
      status: gramsPerVisit < 0.5 ? 'pass' : gramsPerVisit < 1.5 ? 'warn' : 'fail',
      label: 'Carbon Footprint',
      summary: `${result.gramsPerVisit}g CO2/visit${isGreen ? ' (green hosting)' : ''}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'Carbon Footprint', summary: 'Calculation failed', error: err.message };
  }
}
