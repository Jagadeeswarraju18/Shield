import type { CheckResult } from '@/types/scan';
import { httpGet } from './_base';

function detectServer(server: string): string[] {
  const features: string[] = [];
  const s = server.toLowerCase();
  if (s.includes('apache')) features.push('Apache');
  if (s.includes('nginx')) features.push('Nginx');
  if (s.includes('cloudflare')) features.push('Cloudflare');
  if (s.includes('openresty')) features.push('OpenResty');
  if (s.includes('iis')) features.push('IIS');
  if (s.includes('caddy')) features.push('Caddy');
  if (s.includes('lighttpd')) features.push('Lighttpd');
  if (s.includes('gunicorn')) features.push('Gunicorn');
  if (s.includes('express')) features.push('Express');
  if (s.includes('cloudways')) features.push('Cloudways');
  if (s.includes('node')) features.push('Node.js');
  return features;
}

function detectCdn(headers: Record<string, string>): string[] {
  const cdn: string[] = [];
  const h = Object.keys(headers).reduce((acc, k) => ({ ...acc, [k.toLowerCase()]: headers[k] }), {} as Record<string, string>);
  if (h['cf-ray'] || h['cf-cache-status']) cdn.push('Cloudflare');
  if (h['x-cache']?.includes('cloudfront') || h['x-amz-cf-id']) cdn.push('CloudFront (AWS)');
  if (h['x-cache']?.toLowerCase().includes('fastly') || h['x-fastly-request-id']) cdn.push('Fastly');
  if (h['x-cache']?.includes('HIT') || h['x-cache']?.includes('MISS')) cdn.push('Generic CDN');
  if (h['akamai-request-id'] || h['x-akamai']) cdn.push('Akamai');
  if (h['x-sucuri-id'] || h['x-sucuri-cache']) cdn.push('Sucuri');
  if (h['x-edge-ip'] || h['x-edge-location']) cdn.push('Edge CDN');
  if (h['server']?.toLowerCase().includes('cloudflare')) { if (!cdn.includes('Cloudflare')) cdn.push('Cloudflare'); }
  if (h['x-azure-ref']) cdn.push('Azure CDN');
  return cdn;
}

function detectFramework(headers: Record<string, string>, body?: string): string[] {
  const fw: string[] = [];
  const h = Object.keys(headers).reduce((acc, k) => ({ ...acc, [k.toLowerCase()]: headers[k] }), {} as Record<string, string>);
  if (h['x-powered-by']) {
    const p = h['x-powered-by'];
    if (p.includes('ASP.NET')) fw.push('ASP.NET');
    if (p.includes('PHP')) fw.push('PHP');
    if (p.includes('Express')) fw.push('Express');
    if (p.includes('Ruby')) fw.push('Ruby on Rails');
    if (p.includes('Django')) fw.push('Django');
    if (p.includes('Flask')) fw.push('Flask');
    if (p.includes('Next.js')) fw.push('Next.js');
    if (p.includes('Rails')) fw.push('Ruby on Rails');
  }
  if (h['x-generator']) fw.push(h['x-generator']);
  if (h['x-drupal-cache']) fw.push('Drupal');
  if (h['x-varnish']) fw.push('Varnish');
  if (body) {
    const b = body.toLowerCase();
    if (b.includes('wp-content') || b.includes('wp-json') || b.includes('wordpress')) fw.push('WordPress');
    if (b.includes('data-reactroot') || b.includes('__next')) fw.push('React');
    if (b.includes('vue.js') || b.includes('vuex')) fw.push('Vue.js');
    if (b.includes('angular')) fw.push('Angular');
    if (b.includes('jquery')) fw.push('jQuery');
    if (b.includes('bootstrap')) fw.push('Bootstrap');
    if (b.includes('tailwind')) fw.push('Tailwind CSS');
    if (b.includes('drupal') || b.includes('drupal.js')) fw.push('Drupal');
    if (b.includes('joomla')) fw.push('Joomla');
    if (b.includes('shopify') || b.includes('/cdn/shopify/')) fw.push('Shopify');
    if (b.includes('squarespace')) fw.push('Squarespace');
    if (b.includes('wix') || b.includes('wixstatic')) fw.push('Wix');
  }
  return [...new Set(fw)];
}

function detectAnalytics(body?: string): string[] {
  if (!body) return [];
  const analytics: string[] = [];
  const b = body.toLowerCase();
  if (b.includes('google-analytics') || b.includes('ga.js') || b.includes('gtag')) analytics.push('Google Analytics');
  if (b.includes('googletagmanager')) analytics.push('Google Tag Manager');
  if (b.includes('fbq(') || b.includes('facebook-pixel') || b.includes('connect.facebook.net')) analytics.push('Facebook Pixel');
  if (b.includes('hotjar')) analytics.push('Hotjar');
  if (b.includes('clarity')) analytics.push('Microsoft Clarity');
  if (b.includes('segment.io') || b.includes('segment analytics')) analytics.push('Segment');
  if (b.includes('mixpanel')) analytics.push('Mixpanel');
  if (b.includes('amplitude')) analytics.push('Amplitude');
  if (b.includes('hubspot')) analytics.push('HubSpot');
  if (b.includes('intercom')) analytics.push('Intercom');
  if (b.includes('crisp')) analytics.push('Crisp Chat');
  if (b.includes('livechat')) analytics.push('LiveChat');
  if (b.includes('tawk')) analytics.push('Tawk.to');
  if (b.includes('newrelic') || b.includes('nr-data')) analytics.push('New Relic');
  if (b.includes('datadog')) analytics.push('Datadog');
  if (b.includes('sentry')) analytics.push('Sentry');
  if (b.includes('cookiebot')) analytics.push('Cookiebot');
  if (b.includes('onetrust')) analytics.push('OneTrust');
  return [...new Set(analytics)];
}

function detectHosting(headers: Record<string, string>): string[] {
  const hosting: string[] = [];
  const h = Object.keys(headers).reduce((acc, k) => ({ ...acc, [k.toLowerCase()]: headers[k] }), {} as Record<string, string>);
  if (h['server']?.includes('AmazonS3') || h['x-amz-bucket-region']) hosting.push('AWS S3');
  if (h['server']?.includes('EC2')) hosting.push('AWS EC2');
  if (h['x-azure-ref']) hosting.push('Azure');
  if (h['server']?.includes('gws')) hosting.push('Google Workspace');
  if (h['x-vercel-id'] || h['x-vercel-cache'] || h['x-vercel-deployment-url'] || h['x-vercel-region']) hosting.push('Vercel');
  if (h['x-render-origin-server']) hosting.push('Render');
  if (h['x-robots-tag']?.includes('netlify') || h['x-nf-request-id']) hosting.push('Netlify');
  if (h['x-github-request-id']) hosting.push('GitHub Pages');
  if (h['x-powered-by']?.includes('Express')) hosting.push('Node.js hosting');
  if (h['x-powered-by']?.includes('ASP.NET')) hosting.push('Windows Server');
  return [...new Set(hosting)];
}

function headersToRecord(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => { result[key.toLowerCase()] = value; });
  return result;
}

export default async function featuresCheck(url: string): Promise<CheckResult> {
  try {
    const resp = await httpGet(url, { timeout: 10000 });
    const headers = headersToRecord(resp.headers);
    const body = typeof resp.data === 'string' ? resp.data : undefined;

    const server = headers['server'] || '';
    const allFeatures: Record<string, string[]> = {
      'Server Software': detectServer(server),
      'CDN': detectCdn(headers),
      'Framework/CMS': detectFramework(headers, body),
      'Analytics/Tracking': detectAnalytics(body),
      'Hosting': detectHosting(headers),
    };

    const flatFeatures = Object.entries(allFeatures).flatMap(([cat, items]) =>
      items.map(item => ({ category: cat, name: item }))
    );

    if (flatFeatures.length === 0) {
      return {
        status: 'pass',
        label: 'Site Features',
        summary: 'No specific features detected',
        details: allFeatures,
      };
    }

    return {
      status: 'pass',
      label: 'Site Features',
      summary: `${flatFeatures.length} features detected: ${flatFeatures.slice(0, 5).map(f => f.name).join(', ')}${flatFeatures.length > 5 ? ` +${flatFeatures.length - 5} more` : ''}`,
      details: allFeatures,
    };
  } catch (err: any) {
    return {
      status: 'error',
      label: 'Site Features',
      summary: 'Could not fetch site features',
      error: err.message,
    };
  }
}
