import { getScan } from '@/lib/scan-cache';
import { notFound } from 'next/navigation';

export default async function ScanResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = getScan(id);

  if (!report) {
    notFound();
  }

  const statusColors: Record<string, string> = {
    pass: '#22c55e', warn: '#eab308', fail: '#ef4444', error: '#ef4444', skipped: '#6b7280', pending: '#6b7280',
  };

  return (
    <div className="min-h-screen bg-[#070708] text-[#f4f4f5] font-sans antialiased p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Scan Report</h1>
            <p className="text-zinc-400 text-sm mt-1">{report.domain}</p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-black" style={{ color: report.score >= 75 ? '#22c55e' : report.score >= 50 ? '#eab308' : '#ef4444' }}>
              {report.grade}
            </div>
            <p className="text-zinc-500 text-xs">{report.score}/100</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Passed', count: report.summary.passed, color: '#22c55e' },
            { label: 'Warnings', count: report.summary.warnings, color: '#eab308' },
            { label: 'Failed', count: report.summary.failed, color: '#ef4444' },
            { label: 'Risk', count: `$${report.financialRiskUSDHour}/hr`, color: '#f97316' },
          ].map(s => (
            <div key={s.label} className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">{s.label}</p>
              <p className="text-2xl font-bold mt-1" style={{ color: s.color }}>{s.count}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(report.results).map(([checkId, result]) => (
            <div key={checkId} className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 transition-all">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-white">{result.label}</h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded" style={{
                  backgroundColor: `${statusColors[result.status]}20`,
                  color: statusColors[result.status],
                  border: `1px solid ${statusColors[result.status]}40`,
                }}>
                  {result.status.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-zinc-400">{result.summary}</p>
              {result.error && <p className="text-xs text-rose-400 mt-1">{result.error}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
