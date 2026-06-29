declare module 'psl' {
  export function parse(host: string): { domain?: string; sld?: string; tld?: string } | null;
}

declare module 'wappalyzer' {
  interface WappalyzerOptions {}
  interface AnalyzeResult {
    technologies: Array<{
      name: string;
      slug: string;
      categories: string[];
      confidence: number;
      version?: string;
      icon?: string;
    }>;
  }
  class Wappalyzer {
    constructor(options?: WappalyzerOptions);
    init(): Promise<void>;
    open(url: string, browserOptions?: any, pageOptions?: any): Promise<{ analyze: () => Promise<AnalyzeResult> }>;
    destroy(): Promise<void>;
  }
  export default Wappalyzer;
}

declare module 'whoiser' {
  export function whoisDomain(domain: string, options?: { follow?: number; timeout?: number }): Promise<Record<string, Record<string, string | string[]>>>;
}

declare module '@sparticuz/chromium' {
  export const args: string[];
  export function executablePath(): Promise<string>;
}
