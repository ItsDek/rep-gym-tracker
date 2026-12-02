import type { Exercise } from '../data/exercises';
import { GROUPS, type Group } from '../data/muscles';
import { currentBodyweight, exById, state, type SetEntry } from '../store';
import { addDays, mondayOf } from './date';

export const num = (n: number, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d);

/** Load actually moved: assisted machines subtract the assistance from bodyweight. */
export function load(ex: Exercise, s: SetEntry): number {
  if (ex.assisted) return Math.max(0, currentBodyweight() - s.w);
  return s.w;
}

/** Epley estimated one-rep max. */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));

export function volume(sets: SetEntry[]): number {
  let v = 0;
  for (const s of sets) {
    const ex = exById(s.ex);
    if (ex.kind === 'weight') v += load(ex, s) * s.r;
  }
  return v;
}

export const fmtVol = (v: number) => (v >= 1000 ? num(v / 1000) + ' t' : Math.round(v) + ' kg');

export function fmtSet(ex: Exercise, s: SetEntry, short = false): string {
  if (ex.kind === 'cardio') return `${s.r} min${s.w ? ` · ${num(s.w)} km/h` : ''}`;
  if (ex.kind === 'time') return (s.w ? `${num(s.w)} kg · ` : '') + `${s.r}s`;
  if (ex.assisted) return short ? `−${num(s.w)}×${s.r}` : `${num(s.w)} kg assist × ${s.r}`;
  if (s.w === 0) return short ? `BW×${s.r}` : `Bodyweight × ${s.r}`;
  return short ? `${num(s.w)}×${s.r}` : `${num(s.w)} kg × ${s.r}`;
}

/** Sets per muscle group. A direct set counts 1, a set where the group only helps counts 0.5. */
export function muscleSets(sets: SetEntry[]): Record<Group, number> {
  const out = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  for (const s of sets) {
    const ex = exById(s.ex);
    if (ex.kind === 'cardio') continue;
    out[ex.primary] += 1;
    for (const g of ex.secondary || []) out[g] += 0.5;
  }
  return out;
}

export function weekSets(monday: string): SetEntry[] {
  const end = addDays(monday, 6);
  return state.sets.filter((s) => s.date >= monday && s.date <= end);
}

export function workoutDays(sets: SetEntry[]): string[] {
  return [...new Set(sets.map((s) => s.date))].sort();
}

/** Consecutive weeks (ending this or last week) with at least 3 workouts. */
export function weekStreak(today: string): number {
  const count = (m: string) => workoutDays(weekSets(m)).length;
  let m = mondayOf(today);
  if (count(m) < 3) m = addDays(m, -7);
  let n = 0;
  while (count(m) >= 3 && n < 520) { n++; m = addDays(m, -7); }
  return n;
}

export function parseRange(reps: string): [number, number] | null {
  const m = reps.match(/(\d+)\s*-\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  const one = reps.match(/^(\d+)/);
  return one ? [Number(one[1]), Number(one[1])] : null;
}

/** Simple double progression: hit the top of the range on every set, then go up in weight. */
export function suggestion(ex: Exercise, last: SetEntry[] | undefined, reps: string): string | null {
  if (!last || !last.length || ex.kind === 'cardio') return null;
  const range = parseRange(reps);
  if (!range) return null;
  const [lo, hi] = range;
  if (ex.kind === 'time') {
    const best = Math.max(...last.map((s) => s.r));
    return best >= hi ? `You held ${best}s last time. Try ${best + 5}s.` : `Aim for ${Math.min(hi, best + 5)}s.`;
  }
  const top = Math.max(...last.map((s) => s.w));
  const atTop = last.filter((s) => s.w === top);
  const minReps = Math.min(...atTop.map((s) => s.r));
  const drop = tooHeavy(ex, last, lo);
  if (drop) return drop;
  if (minReps >= hi) {
    if (ex.assisted) return `You hit ${hi} reps on every set. Take 5 kg of assistance off (${num(Math.max(0, top - 5))} kg).`;
    if (top === 0) return `You hit ${hi} reps on every set. Add a slower lowering or a little weight.`;
    const step = top < 20 ? 1 : 2.5;
    return `You hit ${hi} reps on every set. Go up to ${num(top + step)} kg.`;
  }
  if (minReps < lo) return `Below ${lo} reps last time. Stay at ${fmtLoad(ex, top)} or go a little lighter.`;
  return `Stay at ${fmtLoad(ex, top)} and add a rep where you can (goal: ${hi}).`;
}
/** Reps collapsing across sets (e.g. 12, 8, 6, 5) means the weight is too heavy for this many sets. */
export function tooHeavy(ex: Exercise, sets: SetEntry[], lo: number): string | null {
  if (ex.kind !== 'weight' || sets.length < 3) return null;
  const first = sets[0].r, last = sets.at(-1)!.r, top = Math.max(...sets.map((s) => s.w));
  if (first - last < 4 || last >= lo) return null;
  if (ex.assisted) return `Reps fell from ${first} to ${last}. Add about 5 kg of assistance (${num(top + 5)} kg) so every set stays in range.`;
  if (top === 0) return `Reps fell from ${first} to ${last}. Rest a bit longer between sets.`;
  const step = top < 30 ? 1 : 2.5; // dumbbells go up in ~1-2 kg, machines in 2.5-5 kg
  const lighter = Math.round((top * 0.85) / step) * step;
  return `Reps fell from ${first} to ${last}. Too heavy for this many sets: start around ${num(lighter)} kg and keep every set at ${lo}+ reps.`;
}

export const fmtRest = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const fmtLoad = (ex: Exercise, w: number) => (ex.assisted ? `${num(w)} kg assist` : w === 0 ? 'bodyweight' : `${num(w)} kg`);

export interface PR { ex: Exercise; best: SetEntry; e1: number; date: string; last: string }
export function personalRecords(): PR[] {
  const by = new Map<string, SetEntry[]>();
  for (const s of state.sets) { const a = by.get(s.ex) || []; a.push(s); by.set(s.ex, a); }
  const out: PR[] = [];
  for (const [id, list] of by) {
    const ex = exById(id);
    if (ex.kind === 'cardio') continue;
    let best = list[0], bestScore = -1;
    for (const s of list) {
      const score = ex.kind === 'time' ? s.r : load(ex, s) > 0 ? e1rm(load(ex, s), s.r) : s.r;
      if (score > bestScore) { bestScore = score; best = s; }
    }
    out.push({ ex, best, e1: ex.kind === 'weight' && load(ex, best) > 0 ? e1rm(load(ex, best), best.r) : 0, date: best.date, last: list.map((s) => s.date).sort().at(-1)! });
  }
  return out.sort((a, b) => b.last.localeCompare(a.last));
}

/** Metric for one session of one exercise. */
export type Metric = 'top' | 'e1rm' | 'volume' | 'reps';
export function sessionMetric(ex: Exercise, sets: SetEntry[], m: Metric): number {
  if (ex.kind === 'cardio') return m === 'volume' ? sets.reduce((a, s) => a + s.r, 0) : Math.max(...sets.map((s) => s.w));
  if (ex.kind === 'time') return m === 'volume' ? sets.reduce((a, s) => a + s.r, 0) : Math.max(...sets.map((s) => s.r));
  if (m === 'reps') return sets.reduce((a, s) => a + s.r, 0);
  if (m === 'volume') return sets.reduce((a, s) => a + load(ex, s) * s.r, 0);
  if (m === 'e1rm') return Math.max(...sets.map((s) => e1rm(load(ex, s), s.r)));
  return Math.max(...sets.map((s) => load(ex, s)));
}
