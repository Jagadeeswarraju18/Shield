import net from 'net';
import { parseTarget } from './_base';
import type { CheckResult, PortResult } from '@/types/scan';

const COMMON_PORTS = [
  { port: 21, name: 'FTP' }, { port: 22, name: 'SSH' }, { port: 23, name: 'Telnet' },
  { port: 25, name: 'SMTP' }, { port: 53, name: 'DNS' }, { port: 80, name: 'HTTP' },
  { port: 110, name: 'POP3' }, { port: 143, name: 'IMAP' }, { port: 443, name: 'HTTPS' },
  { port: 465, name: 'SMTPS' }, { port: 587, name: 'SMTP Submission' },
  { port: 993, name: 'IMAPS' }, { port: 995, name: 'POP3S' },
  { port: 1433, name: 'MSSQL' }, { port: 1521, name: 'Oracle' },
  { port: 3306, name: 'MySQL' }, { port: 3389, name: 'RDP' },
  { port: 5432, name: 'PostgreSQL' }, { port: 5900, name: 'VNC' },
  { port: 6379, name: 'Redis' }, { port: 8080, name: 'HTTP-Proxy' },
  { port: 8443, name: 'HTTPS-Alt' }, { port: 27017, name: 'MongoDB' },
];

function checkPort(port: number, hostname: string): Promise<number | null> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1500);
    socket.once('connect', () => { socket.destroy(); resolve(port); });
    socket.once('timeout', () => { socket.destroy(); resolve(null); });
    socket.once('error', () => { socket.destroy(); resolve(null); });
    socket.connect(port, hostname);
  });
}

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const { hostname } = parseTarget(url);
    const openPorts: number[] = [];
    const services: PortResult['services'] = [];

    const promises = COMMON_PORTS.map(({ port, name }) =>
      checkPort(port, hostname).then(result => {
        if (result) {
          openPorts.push(port);
          services.push({ port, name, status: 'open' });
        } else {
          services.push({ port, name, status: 'closed' });
        }
      })
    );

    await Promise.all(promises);
    openPorts.sort((a, b) => a - b);

    const result: PortResult = {
      openPorts,
      failedPorts: COMMON_PORTS.filter(p => !openPorts.includes(p.port)).map(p => p.port),
      totalChecked: COMMON_PORTS.length,
      services,
    };

    return {
      status: openPorts.length > 0 ? 'warn' : 'pass',
      label: 'Port Scan',
      summary: `${openPorts.length}/${COMMON_PORTS.length} open`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'error', label: 'Port Scan', summary: 'Scan failed', error: err.message };
  }
}
