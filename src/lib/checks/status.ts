import https from 'https';
import { UA } from './_base';
import type { CheckResult, StatusResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const startTime = performance.now();
    const response = await new Promise<{ statusCode: number; responseTime: number }>((resolve, reject) => {
      const req = https.get(url, { headers: { 'User-Agent': UA } }, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode || 0, responseTime: performance.now() - startTime });
        });
      });
      req.on('error', reject);
      req.setTimeout(8000, () => { req.destroy(); reject(new Error('Timeout')); });
    });

    const isUp = response.statusCode >= 200 && response.statusCode < 400;
    const result: StatusResult = { isUp, responseCode: response.statusCode, responseTime: Math.round(response.responseTime) };

    return {
      status: isUp ? 'pass' : 'fail',
      label: 'Server Status',
      summary: `${isUp ? 'Online' : 'Offline'} (${response.statusCode})`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'fail', label: 'Server Status', summary: 'Offline / unreachable', error: err.message };
  }
}
