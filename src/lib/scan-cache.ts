import type { ScanReport } from '@/types/scan';

const cache = new Map<string, { report: ScanReport; timestamp: number }>();
const TTL = 15 * 60 * 1000;

export function getScan(id: string): ScanReport | null {
  const entry = cache.get(id);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > TTL) {
    cache.delete(id);
    return null;
  }
  return entry.report;
}

export function setScan(id: string, report: ScanReport): void {
  cache.set(id, { report, timestamp: Date.now() });
}
