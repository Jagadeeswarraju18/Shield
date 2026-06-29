import { parseTarget, httpGet, withTimeout } from './_base';
import type { CheckResult, TlsLabsResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const res = await withTimeout(
      httpGet(`https://api.ssllabs.com/api/v3/analyze?host=${hostname}&fromCache=on&maxAge=168&all=done`, { signal }),
      15000
    );
    const data = res.data;
    if (data?.status === 'READY' && data.endpoints?.length) {
      const endpoint = data.endpoints[0];
      const result: TlsLabsResult = {
        grade: endpoint.grade,
        rating: endpoint.rating,
        endpoints: data.endpoints,
      };
      return {
        status: 'pass',
        label: 'SSL Labs',
        summary: `Grade ${endpoint.grade || 'N/A'}`,
        details: result,
      };
    }
    if (data?.status === 'DNS' || data?.status === 'IN_PROGRESS') {
      return { status: 'skipped', label: 'SSL Labs', summary: 'Assessment in progress - try again later' };
    }
    return { status: 'skipped', label: 'SSL Labs', summary: 'No SSL Labs report available' };
  } catch (err: any) {
    return { status: 'skipped', label: 'SSL Labs', summary: 'SSL Labs API unavailable', error: err.message };
  }
}
