export const CALCULATION_EPSILON = 1e-9;

export function nearlyEqual(a: number, b: number, epsilon = CALCULATION_EPSILON): boolean {
  return Math.abs(a - b) <= epsilon;
}

export function roundTo(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatScore(value: number | null, decimals = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return roundTo(value, decimals).toFixed(decimals);
}

export function formatGpa(value: number | null, decimals = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return roundTo(value, decimals).toFixed(decimals);
}

export function formatPercentage(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${roundTo(value, decimals).toFixed(decimals)}%`;
}
