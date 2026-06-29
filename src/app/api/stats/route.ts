import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export async function GET() {
  const db = readDb();
  const logs = db.logs;
  
  const totalRequests = logs.length;
  const cacheHits = logs.filter(l => l.wasCached).length;
  const cacheMisses = totalRequests - cacheHits;
  const cacheHitRate = totalRequests > 0 ? (cacheHits / totalRequests) * 100 : 0;
  
  // Calculate total spent USD
  const totalSpent = logs.reduce((acc, l) => acc + l.cost, 0);

  // Calculate estimated USD saved via Cache
  // For each cache hit, calculate what it would have costed if it was not cached.
  // We can look at the average cost of cache misses as an estimate, or assume a fixed default.
  // A clean way is: look up the model pricing, count hypothetical tokens (e.g. 500 input + 1000 output avg, or check the cached object size if stored).
  // Let's look up model pricing and estimate $0.001 per hit (or use average actual miss cost).
  const avgMissCost = logs.filter(l => !l.wasCached).reduce((acc, l) => acc + l.cost, 0) / (logs.filter(l => !l.wasCached).length || 1);
  const estimatedSavings = cacheHits * (avgMissCost > 0 ? avgMissCost : 0.0015);

  // Calculate average latency
  const avgLatency = logs.length > 0 
    ? logs.reduce((acc, l) => acc + l.latencyMs, 0) / logs.length 
    : 0;

  // Group requests by model for a breakdown chart
  const modelBreakdown: Record<string, number> = {};
  logs.forEach(l => {
    modelBreakdown[l.model] = (modelBreakdown[l.model] || 0) + 1;
  });

  // Group by user id to find top consumers
  const userBreakdown: Record<string, { cost: number; requests: number }> = {};
  logs.forEach(l => {
    const uid = l.userId || 'anonymous';
    if (!userBreakdown[uid]) {
      userBreakdown[uid] = { cost: 0, requests: 0 };
    }
    userBreakdown[uid].cost += l.cost;
    userBreakdown[uid].requests += 1;
  });
  
  const topUsers = Object.entries(userBreakdown)
    .map(([userId, data]) => ({
      userId,
      cost: Math.round(data.cost * 10000) / 10000,
      requests: data.requests
    }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 5);

  // Group by environment
  const envBreakdown: Record<string, number> = {};
  logs.forEach(l => {
    const env = l.environment || 'unspecified';
    envBreakdown[env] = (envBreakdown[env] || 0) + 1;
  });

  return NextResponse.json({
    stats: {
      totalRequests,
      cacheHits,
      cacheMisses,
      cacheHitRate: Math.round(cacheHitRate * 10) / 10,
      totalSpent: Math.round(totalSpent * 10000) / 10000,
      estimatedSavings: Math.round(estimatedSavings * 10000) / 10000,
      avgLatencyMs: Math.round(avgLatency),
      modelBreakdown,
      topUsers,
      envBreakdown
    },
    recentLogs: logs.slice(-50).reverse(),
    scans: db.scans || []
  });
}
