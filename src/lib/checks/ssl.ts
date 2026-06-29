import tls from 'tls';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, SslCertResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname, port } = parseTarget(url);
    const result = await withTimeout(new Promise<SslCertResult>((resolve, reject) => {
      const socket = tls.connect({
        host: hostname,
        port: port ? Number(port) : 443,
        servername: hostname,
        rejectUnauthorized: false,
      }, () => {
        const cert = socket.getPeerCertificate();
        if (!cert || Object.keys(cert).length === 0) {
          reject(new Error('No certificate presented'));
          socket.end();
          return;
        }
        const subject: Record<string, string> = {};
        if (cert.subject) Object.entries(cert.subject).forEach(([k, v]) => subject[k] = String(v));
        const issuer: Record<string, string> = {};
        if (cert.issuer) Object.entries(cert.issuer).forEach(([k, v]) => issuer[k] = String(v));

        resolve({
          subject,
          issuer,
          validFrom: cert.valid_from || '',
          validTo: cert.valid_to || '',
          fingerprint: cert.fingerprint || '',
          serialNumber: cert.serialNumber || '',
          subjectaltname: cert.subjectaltname || undefined,
          bits: cert.bits || 0,
          isValid: socket.authorized,
          authError: socket.authorizationError ? String(socket.authorizationError) : null,
        });
        socket.end();
      });
      socket.on('error', (e) => reject(new Error(`SSL connection failed: ${e.message}`)));
    }), 8000);

    const daysLeft = Math.round((new Date(result.validTo).getTime() - Date.now()) / 86400000);
    const issuerName = result.issuer?.O || result.issuer?.CN || 'Unknown';
    return {
      status: result.isValid ? 'pass' : 'warn',
      label: 'SSL Certificate',
      summary: `Issued by ${issuerName}, ${daysLeft > 0 ? `${daysLeft} days valid` : 'EXPIRED'}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'SSL Certificate', summary: 'SSL handshake failed', error: err.message };
  }
}
