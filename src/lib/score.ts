import type { CheckResult } from '@/types/scan';

export function computeScore(results: Record<string, CheckResult>): { score: number; grade: string } {
  let deductions = 0;

  for (const [, result] of Object.entries(results)) {
    if (result.status === 'fail') deductions += 15;
    else if (result.status === 'warn') deductions += 5;
    else if (result.status === 'error') deductions += 10;
  }

  const score = Math.max(10, 100 - deductions);
  let grade = 'A';
  if (score < 45) grade = 'F';
  else if (score < 60) grade = 'D';
  else if (score < 75) grade = 'C';
  else if (score < 90) grade = 'B';

  return { score, grade };
}

export function computeFinancialRisk(results: Record<string, CheckResult>): number {
  let risk = 0;
  const leaks = results['credentials']?.details?.leaks;
  const activeLeaks = leaks?.filter((l: any) => l.isActive)?.length || 0;
  const exposedFiles = results['exposed-files']?.details?.files?.length || 0;
  const openPorts = results['ports']?.details?.openPorts?.length || 0;

  if (exposedFiles > 0 || activeLeaks > 0) {
    risk = 5000 + activeLeaks * 1500 + exposedFiles * 1000;
  } else if (openPorts > 0) {
    risk = openPorts * 500;
  }

  return risk;
}
