import { parseTarget, httpGet } from './_base';
import type { CheckResult, TechStackResult } from '@/types/scan';

export default async function check(url: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await httpGet(url, { signal }).catch(() => null);
    if (!res) {
      return { status: 'skipped', label: 'Tech Stack', summary: 'Could not fetch target page' };
    }

    const html = typeof res.data === 'string' ? res.data : '';
    const headers = res.headers;
    const detected: Array<{ name: string; slug: string; categories: string[]; confidence: number }> = [];

    // Helper to add technology
    const addTech = (name: string, slug: string, categories: string[], confidence = 100) => {
      if (!detected.some(t => t.slug === slug)) {
        detected.push({ name, slug, categories, confidence });
      }
    };

    // Header checks
    const serverHeader = headers.get('server')?.toLowerCase() || '';
    const poweredBy = headers.get('x-powered-by')?.toLowerCase() || '';

    if (serverHeader.includes('cloudflare')) {
      addTech('Cloudflare', 'cloudflare', ['CDN', 'Security'], 100);
    }
    if (serverHeader.includes('nginx')) {
      addTech('Nginx', 'nginx', ['Web Servers'], 95);
    }
    if (serverHeader.includes('apache')) {
      addTech('Apache', 'apache', ['Web Servers'], 95);
    }
    if (serverHeader.includes('vercel') || headers.has('x-vercel-id') || headers.has('x-vercel-cache')) {
      addTech('Vercel', 'vercel', ['PaaS', 'Hosting'], 100);
      addTech('Next.js', 'next-js', ['Web Frameworks'], 95);
      addTech('React', 'react', ['JavaScript Libraries'], 90);
    }
    if (serverHeader.includes('litespeed')) {
      addTech('LiteSpeed', 'litespeed', ['Web Servers'], 95);
    }

    if (poweredBy.includes('next.js') || poweredBy.includes('next')) {
      addTech('Next.js', 'next-js', ['Web Frameworks'], 100);
      addTech('React', 'react', ['JavaScript Libraries'], 95);
    }
    if (poweredBy.includes('express')) {
      addTech('Express', 'express', ['Web Frameworks'], 100);
      addTech('Node.js', 'node-js', ['Programming Languages'], 95);
    }
    if (poweredBy.includes('php')) {
      addTech('PHP', 'php', ['Programming Languages'], 100);
    }
    if (poweredBy.includes('asp.net')) {
      addTech('ASP.NET', 'asp-net', ['Web Frameworks'], 100);
    }

    // HTML checks
    if (html.includes('__NEXT_DATA__') || html.includes('/_next/static') || html.includes('next-head-count')) {
      addTech('Next.js', 'next-js', ['Web Frameworks'], 100);
      addTech('React', 'react', ['JavaScript Libraries'], 100);
    }
    if (html.includes('react') || html.includes('data-reactroot') || html.includes('react-hydration-error')) {
      addTech('React', 'react', ['JavaScript Libraries'], 95);
    }
    if (html.includes('wp-content') || html.includes('wp-includes')) {
      addTech('WordPress', 'wordpress', ['CMS'], 100);
      addTech('PHP', 'php', ['Programming Languages'], 90);
    }
    if (html.includes('jquery') || html.includes('jquery.min.js')) {
      addTech('jQuery', 'jquery', ['JavaScript Libraries'], 100);
    }
    if (html.includes('gtag') || html.includes('google-analytics') || html.includes('analytics.js')) {
      addTech('Google Analytics', 'google-analytics', ['Analytics'], 100);
    }
    if (html.includes('tailwind') || html.includes('tailwindcss')) {
      addTech('Tailwind CSS', 'tailwind-css', ['CSS Frameworks'], 95);
    }
    if (html.includes('bootstrap') || html.includes('bootstrap.min.css')) {
      addTech('Bootstrap', 'bootstrap', ['CSS Frameworks'], 95);
    }
    if (html.includes('nuxt') || html.includes('__NUXT__')) {
      addTech('Nuxt.js', 'nuxt-js', ['Web Frameworks'], 100);
      addTech('Vue.js', 'vue-js', ['JavaScript Libraries'], 100);
    }
    if (html.includes('vue') || html.includes('vue.min.js') || html.includes('v-')) {
      addTech('Vue.js', 'vue-js', ['JavaScript Libraries'], 90);
    }
    if (html.includes('gatsby') || html.includes('gatsby-image')) {
      addTech('Gatsby', 'gatsby', ['Web Frameworks'], 100);
      addTech('React', 'react', ['JavaScript Libraries'], 100);
    }
    if (html.includes('shopify') || html.includes('cdn.shopify.com')) {
      addTech('Shopify', 'shopify', ['Ecommerce'], 100);
    }

    if (detected.length === 0) {
      return { status: 'warn', label: 'Tech Stack', summary: 'No technologies detected', details: { technologies: [] } };
    }

    const result: TechStackResult = {
      technologies: detected,
    };

    return {
      status: 'pass',
      label: 'Tech Stack',
      summary: `${result.technologies.length} technologies detected`,
      details: result,
    };
  } catch (err: any) {
    return { status: 'warn', label: 'Tech Stack', summary: 'Detection failed', error: err.message };
  }
}
