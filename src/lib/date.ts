// Dates are stored as local 'YYYY-MM-DD' strings.

/** Sets logged before this hour count toward the previous day (late-night sessions). */
export const DAY_START_HOUR = 4;

const pad = (n: number) => String(n).padStart(2, '0');

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** The training day "now" belongs to (a 00:30 set counts for yesterday). */
export function trainingDay(now = new Date()): string {
  const d = new Date(now.getTime() - DAY_START_HOUR * 3600_000);
  return toIso(d);
}

export function addDays(s: string, n: number): string {
  const d = parseIso(s);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

/** 0 = Monday … 6 = Sunday */
export const weekday = (s: string) => (parseIso(s).getDay() + 6) % 7;
export const mondayOf = (s: string) => addDays(s, -weekday(s));

export function daysBetween(a: string, b: string): number {
  const A = parseIso(a), B = parseIso(b);
  return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 864e5);
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const fmtLong = (s: string) => parseIso(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtMed = (s: string) => parseIso(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtShort = (s: string) => { const d = parseIso(s); return `${d.getDate()}/${d.getMonth() + 1}`; };

export function relDay(s: string, today: string): string {
  const n = daysBetween(s, today);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n === -1) return 'Tomorrow';
  return fmtMed(s);
}
