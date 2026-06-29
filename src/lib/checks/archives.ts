import { httpGet } from './_base';
import type { CheckResult, ArchivesResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const encoded = encodeURIComponent(url);
    const res = await httpGet(
      `https://web.archive.org/cdx/search/cdx?url=${encoded}&output=json&fl=timestamp,statuscode,digest,length&collapse=timestamp:8`,
      { signal }
    );

    const data = res.data;
    if (!Array.isArray(data) || data.length <= 1) {
      return { status: 'skipped', label: 'Archives', summary: 'Never archived by Wayback Machine' };
    }

    data.shift();
    const firstScan = data[0][0];
    const lastScan = data[data.length - 1][0];
    const daysArchived = data.length;

    let prevDigest: string | null = null;
    let changeCount = -1;
    let totalSize = 0;

    data.forEach((row: string[]) => {
      if (row[2] !== prevDigest) { changeCount++; prevDigest = row[2]; }
      totalSize += parseInt(row[3] || '0', 10);
    });

    const averagePageSize = Math.round(totalSize / data.length);
    const dayFactor = (new Date(lastScan).getTime() - new Date(firstScan).getTime()) / (1000 * 60 * 60 * 24);
    const scansPerDay = parseFloat(((data.length - 1) / dayFactor).toFixed(2));

    const result: ArchivesResult = {
      firstScan: new Date(parseInt(firstScan.slice(0, 4), 10), parseInt(firstScan.slice(4, 6), 10) - 1, parseInt(firstScan.slice(6, 8), 10)).toISOString(),
      lastScan: new Date(parseInt(lastScan.slice(0, 4), 10), parseInt(lastScan.slice(4, 6), 10) - 1, parseInt(lastScan.slice(6, 8), 10)).toISOString(),
      daysArchived,
      changeCount,
      averagePageSize,
      scanFrequency: { daysBetweenScans: parseFloat((dayFactor / data.length).toFixed(2)), daysBetweenChanges: parseFloat((dayFactor / Math.max(changeCount, 1)).toFixed(2)), scansPerDay, changesPerDay: parseFloat((changeCount / dayFactor).toFixed(2)) },
    };

    return { status: 'pass', label: 'Wayback Archive', summary: `${daysArchived} snapshots since ${new Date(result.firstScan!).getFullYear()}`, details: result };
  } catch (err: any) {
    return { status: 'skipped', label: 'Wayback Archive', summary: 'Archive API unavailable', error: err.message };
  }
}
