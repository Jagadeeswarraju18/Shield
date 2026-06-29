import tls from 'tls';
import { parseTarget, withTimeout } from './_base';
import type { CheckResult, TlsConnectionResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname, port } = parseTarget(url);
    const result = await withTimeout(new Promise<TlsConnectionResult>((resolve, reject) => {
      let ocspStapled = false;
      const socket = tls.connect({
        host: hostname,
        port: port ? Number(port) : 443,
        servername: hostname,
        ALPNProtocols: ['h2', 'http/1.1'],
        rejectUnauthorized: false,
      } as any);
      socket.on('OCSPResponse', (res: any) => { ocspStapled = res?.length > 0; });

      socket.once('secureConnect', () => {
        const cipher = socket.getCipher();
        const protocol = socket.getProtocol();
        const ephemeral = typeof socket.getEphemeralKeyInfo === 'function' ? socket.getEphemeralKeyInfo() : null;
        resolve({
          protocol,
          cipher: cipher ? { name: cipher.name, standardName: cipher.standardName, version: cipher.version } : null,
          alpnProtocol: socket.alpnProtocol || null,
          authorized: socket.authorized,
          authError: socket.authorizationError ? String(socket.authorizationError) : null,
          forwardSecrecy: protocol === 'TLSv1.3' || (!!cipher && /^(ECDHE|DHE)/.test(cipher.name)),
          ocspStapled,
        });
        socket.end();
      });
      socket.on('timeout', () => { socket.destroy(); reject(new Error('TLS handshake timed out')); });
      socket.on('error', (e) => reject(new Error(`TLS error: ${e.message}`)));
      socket.setTimeout(5000);
    }), 7000);

    return {
      status: result.authorized ? 'pass' : 'warn',
      label: 'TLS Connection',
      summary: `${result.protocol || 'Unknown'} with ${result.cipher?.name || 'unknown cipher'}`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'TLS Connection', summary: 'Handshake failed', error: err.message };
  }
}
