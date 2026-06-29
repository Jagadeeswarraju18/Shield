import type { CheckResult, ScreenshotResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    let imageBase64 = '';

    try {
      const puppeteerCore = await import('puppeteer-core').catch(() => null);
      const chromium = await import('@sparticuz/chromium').catch(() => null);

      if (puppeteerCore && chromium) {
        const launchTimeout = new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Browser launch timed out')), 15000));
        const browser = await Promise.race([
          puppeteerCore.default.launch({
            args: [...chromium.default.args, '--no-sandbox', '--disable-setuid-sandbox'],
            executablePath: process.env.CHROME_PATH || (await chromium.default.executablePath()),
            headless: true,
            defaultViewport: { width: 1280, height: 800 },
          }),
          launchTimeout,
        ]).catch(() => null);

        if (browser) {
          try {
            const page = await browser.newPage();
            await page.goto(url, { waitUntil: 'networkidle0', timeout: 10000 }).catch(() => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 8000 }));
            const buffer = await page.screenshot({ type: 'png', fullPage: false });
            imageBase64 = (buffer as any).toString('base64');
          } finally {
            await browser.close().catch(() => {});
          }
        }
      }
    } catch {}

    if (!imageBase64) {
      try {
        const { execFile } = await import('child_process');
        const { randomUUID } = await import('crypto');
        const { promises: fs } = await import('fs');
        const path = await import('path');

        const tmpDir = process.env.TEMP || '/tmp';
        const screenshotPath = path.join(tmpDir, `screenshot-${randomUUID()}.png`);
        const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

        await new Promise<void>((resolve, reject) => {
          execFile(chromePath, ['--headless', '--disable-gpu', '--no-sandbox', `--screenshot=${screenshotPath}`, url], { timeout: 10000 }, (error) => {
            if (error) reject(error); else resolve();
          });
        });

        const buf = await fs.readFile(screenshotPath);
        imageBase64 = buf.toString('base64');
        await fs.unlink(screenshotPath).catch(() => {});
      } catch {}
    }

    if (!imageBase64) {
      return { status: 'skipped', label: 'Screenshot', summary: 'Screenshot unavailable (no browser installed)' };
    }

    const result: ScreenshotResult = { image: imageBase64 };
    return { status: 'pass', label: 'Screenshot', summary: 'Captured', details: result };
  } catch (err: any) {
    return { status: 'skipped', label: 'Screenshot', summary: 'Unavailable', error: err.message };
  }
}
