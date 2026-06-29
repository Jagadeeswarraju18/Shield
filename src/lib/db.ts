import fs from 'fs';
import path from 'path';

// Define the Database Schema Types
export interface AppConfig {
  cachingEnabled: boolean;
  cacheTtlSeconds: number;
  rateLimitRequestsPerMinute: number;
  failoverEnabled: boolean;
  primaryApiKey: string; // Groq API key
  failoverApiKey: string; // Fallback API key (e.g. OpenAI or another Groq key)
}

export interface ApiKey {
  id: string;
  name: string;
  key: string; // shld_live_...
  rateLimit: number; // Requests per minute
  maxCredits: number; // virtual budget in USD
  usedCredits: number; // cumulative usage in USD
  createdAt: string;
}

export interface PromptCache {
  hash: string; // SHA-256 hash of (model + messages)
  response: any; // Raw completion object or string content
  createdAt: string;
}

export interface UsageLog {
  id: string;
  timestamp: string;
  apiKeyName: string;
  model: string;
  tokens: number;
  cost: number;
  latencyMs: number;
  wasCached: boolean;
  promptHash: string;
  userId?: string;
  environment?: string;
}

export interface ScanHistoryEntry {
  id: string;
  url: string;
  score: number;
  grade: string;
  timestamp: string;
  vulnerabilitiesCount: number;
}

export interface DbSchema {
  config: AppConfig;
  apiKeys: ApiKey[];
  cache: PromptCache[];
  logs: UsageLog[];
  scans?: ScanHistoryEntry[];
}

// Default Configuration values
const DEFAULT_DB: DbSchema = {
  config: {
    cachingEnabled: true,
    cacheTtlSeconds: 3600, // 1 hour default
    rateLimitRequestsPerMinute: 30,
    failoverEnabled: false,
    primaryApiKey: process.env.GROQ_API_KEY || '',
    failoverApiKey: ''
  },
  apiKeys: [
    {
      id: 'default-key-id',
      name: 'Default Development Key',
      key: 'shld_live_devkey12345',
      rateLimit: 30,
      maxCredits: 50.0,
      usedCredits: 0.0,
      createdAt: new Date().toISOString()
    }
  ],
  cache: [],
  logs: [
    {
      id: 'log-1',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-70b-versatile',
      tokens: 1540,
      cost: 0.00092,
      latencyMs: 342,
      wasCached: false,
      promptHash: 'hash-1',
      userId: 'usr_premium_99',
      environment: 'production'
    },
    {
      id: 'log-2',
      timestamp: new Date(Date.now() - 3.5 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-70b-versatile',
      tokens: 1540,
      cost: 0.00005,
      latencyMs: 4,
      wasCached: true,
      promptHash: 'hash-1',
      userId: 'usr_premium_99',
      environment: 'production'
    },
    {
      id: 'log-3',
      timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'mixtral-8x7b-32768',
      tokens: 2840,
      cost: 0.00170,
      latencyMs: 512,
      wasCached: false,
      promptHash: 'hash-2',
      userId: 'usr_dev_12',
      environment: 'development'
    },
    {
      id: 'log-4',
      timestamp: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-8b-instant',
      tokens: 820,
      cost: 0.00008,
      latencyMs: 120,
      wasCached: false,
      promptHash: 'hash-3',
      userId: 'usr_free_4',
      environment: 'staging'
    },
    {
      id: 'log-5',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-70b-versatile',
      tokens: 4120,
      cost: 0.00247,
      latencyMs: 480,
      wasCached: false,
      promptHash: 'hash-4',
      userId: 'usr_premium_99',
      environment: 'production'
    },
    {
      id: 'log-6',
      timestamp: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-70b-versatile',
      tokens: 4120,
      cost: 0.00005,
      latencyMs: 3,
      wasCached: true,
      promptHash: 'hash-4',
      userId: 'usr_premium_99',
      environment: 'production'
    },
    {
      id: 'log-7',
      timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'gemma2-9b-it',
      tokens: 1850,
      cost: 0.00037,
      latencyMs: 290,
      wasCached: false,
      promptHash: 'hash-5',
      userId: 'usr_dev_12',
      environment: 'development'
    },
    {
      id: 'log-8',
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'mixtral-8x7b-32768',
      tokens: 2840,
      cost: 0.00005,
      latencyMs: 5,
      wasCached: true,
      promptHash: 'hash-2',
      userId: 'usr_dev_12',
      environment: 'development'
    },
    {
      id: 'log-9',
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-70b-versatile',
      tokens: 1200,
      cost: 0.00072,
      latencyMs: 220,
      wasCached: false,
      promptHash: 'hash-6',
      userId: 'usr_premium_99',
      environment: 'production'
    },
    {
      id: 'log-10',
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      apiKeyName: 'Default Development Key',
      model: 'llama-3.1-70b-versatile',
      tokens: 1200,
      cost: 0.00005,
      latencyMs: 4,
      wasCached: true,
      promptHash: 'hash-6',
      userId: 'usr_premium_99',
      environment: 'production'
    }
  ],
  scans: [
    {
      id: 'scan-demo-1',
      url: 'https://secure-portal.com',
      score: 94,
      grade: 'A',
      timestamp: new Date(Date.now() - 3.2 * 60 * 60 * 1000).toISOString(),
      vulnerabilitiesCount: 1
    },
    {
      id: 'scan-demo-2',
      url: 'https://vulnerable-test-shop.org',
      score: 38,
      grade: 'F',
      timestamp: new Date(Date.now() - 2.8 * 60 * 60 * 1000).toISOString(),
      vulnerabilitiesCount: 14
    },
    {
      id: 'scan-demo-3',
      url: 'https://dev-sandbox.local',
      score: 72,
      grade: 'C',
      timestamp: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
      vulnerabilitiesCount: 6
    },
    {
      id: 'scan-demo-4',
      url: 'https://api-prod-gateway.net',
      score: 86,
      grade: 'B',
      timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      vulnerabilitiesCount: 3
    }
  ]
};

const DB_FILE_PATH = path.join(process.cwd(), 'database.json');

// Write Queue to handle concurrency safely
class WriteQueue {
  private queue: Promise<void> = Promise.resolve();

  async enqueue(action: () => Promise<void> | void): Promise<void> {
    this.queue = this.queue.then(async () => {
      try {
        await action();
      } catch (err) {
        console.error('[DB Write Queue Error]', err);
      }
    });
    return this.queue;
  }
}

const writeQueue = new WriteQueue();

// Initialize the database on disk if not exists
export function initDb(): DbSchema {
  if (!fs.existsSync(DB_FILE_PATH)) {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return DEFAULT_DB;
  }
  try {
    const data = fs.readFileSync(DB_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(data) as DbSchema;
    
    // Ensure all schema structures exist (for migrations/safety)
    if (!parsed.config) parsed.config = DEFAULT_DB.config;
    if (!parsed.apiKeys) parsed.apiKeys = DEFAULT_DB.apiKeys;
    if (!parsed.cache) parsed.cache = DEFAULT_DB.cache;
    
    if (!parsed.logs || parsed.logs.length === 0) {
      parsed.logs = DEFAULT_DB.logs;
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    
    if (!parsed.scans || parsed.scans.length === 0) {
      parsed.scans = DEFAULT_DB.scans;
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    
    return parsed;
  } catch (err) {
    console.error('Error reading database.json, resetting to default:', err);
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return DEFAULT_DB;
  }
}

// Read database contents
export function readDb(): DbSchema {
  return initDb();
}

// Write database contents atomic-style with a lock queue
export async function writeDb(data: DbSchema): Promise<void> {
  await writeQueue.enqueue(() => {
    const tempPath = `${DB_FILE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, DB_FILE_PATH);
  });
}

// Helper: Query Config
export function getConfig(): AppConfig {
  const db = readDb();
  // Sync process environment variable if db config is empty
  if (!db.config.primaryApiKey && process.env.GROQ_API_KEY) {
    db.config.primaryApiKey = process.env.GROQ_API_KEY;
    writeDb(db);
  }
  return db.config;
}

// Helper: Update Config
export async function updateConfig(newConfig: Partial<AppConfig>): Promise<AppConfig> {
  const db = readDb();
  db.config = { ...db.config, ...newConfig };
  await writeDb(db);
  return db.config;
}

// Helper: Find API Key
export function validateApiKey(keyString: string): ApiKey | null {
  const db = readDb();
  const apiKey = db.apiKeys.find((k) => k.key === keyString);
  return apiKey || null;
}

// Helper: Deduct/Log Cost to API Key
export async function incrementApiKeyUsage(keyString: string, costUSD: number): Promise<void> {
  const db = readDb();
  const index = db.apiKeys.findIndex((k) => k.key === keyString);
  if (index !== -1) {
    db.apiKeys[index].usedCredits += costUSD;
    await writeDb(db);
  }
}

// Helper: Add API Key
export async function addApiKey(name: string, rateLimit = 30, maxCredits = 50.0): Promise<ApiKey> {
  const db = readDb();
  
  // Generate random API key shld_live_...
  const randomBytes = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const keyString = `shld_live_${randomBytes}`;
  
  const newKey: ApiKey = {
    id: 'key_' + Math.random().toString(36).substring(2, 9),
    name,
    key: keyString,
    rateLimit,
    maxCredits,
    usedCredits: 0.0,
    createdAt: new Date().toISOString()
  };
  
  db.apiKeys.push(newKey);
  await writeDb(db);
  return newKey;
}

// Helper: Delete API Key
export async function deleteApiKey(id: string): Promise<boolean> {
  const db = readDb();
  const initialLength = db.apiKeys.length;
  db.apiKeys = db.apiKeys.filter((k) => k.id !== id);
  if (db.apiKeys.length !== initialLength) {
    await writeDb(db);
    return true;
  }
  return false;
}

// Helper: Check Cache
export function checkCache(hash: string): PromptCache | null {
  const db = readDb();
  const config = db.config;
  if (!config.cachingEnabled) return null;
  
  const cacheItem = db.cache.find((c) => c.hash === hash);
  if (!cacheItem) return null;
  
  // Validate expiration time
  const createdDate = new Date(cacheItem.createdAt).getTime();
  const expiryTime = createdDate + config.cacheTtlSeconds * 1000;
  if (Date.now() > expiryTime) {
    // Clean up expired cache item in background
    cleanExpiredCache(hash);
    return null;
  }
  
  return cacheItem;
}

async function cleanExpiredCache(hash: string) {
  const db = readDb();
  db.cache = db.cache.filter((c) => c.hash !== hash);
  await writeDb(db);
}

// Helper: Write Cache
export async function setCache(hash: string, response: any): Promise<void> {
  const db = readDb();
  if (!db.config.cachingEnabled) return;
  
  // Remove existing if any
  db.cache = db.cache.filter((c) => c.hash !== hash);
  db.cache.push({
    hash,
    response,
    createdAt: new Date().toISOString()
  });
  
  await writeDb(db);
}

// Helper: Add Usage Log
export async function addLog(log: Omit<UsageLog, 'id' | 'timestamp'>): Promise<void> {
  const db = readDb();
  const newLog: UsageLog = {
    ...log,
    id: 'log_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
    timestamp: new Date().toISOString()
  };
  
  db.logs.push(newLog);
  
  // Cap logs to last 1000 items to prevent file bloating
  if (db.logs.length > 1000) {
    db.logs = db.logs.slice(-1000);
  }
  
  await writeDb(db);
}

// Helper: Save Scan to History
export async function saveScanToHistory(scan: ScanHistoryEntry): Promise<void> {
  const db = readDb();
  if (!db.scans) db.scans = [];
  
  // Exclude duplicate domains and prepend the new scan (keep last 20)
  db.scans = [scan, ...db.scans.filter((s) => s.url.toLowerCase() !== scan.url.toLowerCase())].slice(0, 20);
  
  await writeDb(db);
}
