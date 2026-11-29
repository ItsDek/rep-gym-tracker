import { LIBRARY, LIB_BY_ID, type Exercise } from './data/exercises';
import { GROUPS, type Group } from './data/muscles';
import { trainingDay, weekday } from './lib/date';

export interface SetEntry {
  id: string;
  date: string;   // training day, YYYY-MM-DD
  ex: string;     // exercise id
  w: number;      // kg (assistance kg for assisted moves, km/h for cardio)
  r: number;      // reps (seconds for time moves, minutes for cardio)
  t: number;      // timestamp
}

export interface PlanItem { ex: string; sets: number; reps: string }
export interface PlanDay { name: string; items: PlanItem[] }
export interface BodyEntry { date: string; kg: number }

export interface Settings {
  restSecs: number;
  autoRest: boolean;
  bodyweight: number;
}

export interface State {
  v: 2;
  sets: SetEntry[];
  plan: PlanDay[];      // 7 days, Monday first
  sessions: Record<string, PlanDay>; // one-off session for a specific date (overrides the plan)
  custom: Exercise[];
  body: BodyEntry[];
  settings: Settings;
}

const KEY = 'rep.v2';

const P = (ex: string, sets: number, reps?: string): PlanItem => ({ ex, sets, reps: reps ?? LIB_BY_ID.get(ex)!.reps });

export function defaultPlan(): PlanDay[] {
  return [
    { name: 'Chest, Shoulders & Arms', items: [P('chest-press', 4), P('incline-press', 3), P('pec-deck', 3), P('shoulder-press', 3), P('lateral-raise', 3), P('triceps-pushdown', 3), P('biceps-curl', 3)] },
    { name: 'Legs', items: [P('leg-press', 4), P('leg-extension', 3), P('leg-curl', 4), P('hip-thrust', 3), P('calf-raise', 4)] },
    { name: 'Rest / easy cardio', items: [P('incline-walk', 1)] },
    { name: 'Back & Abs', items: [P('assisted-pullup', 4), P('divergent-row', 4), P('divergent-pulldown', 4), P('back-extension', 3), P('ab-machine', 3), P('plank', 2)] },
    { name: 'Legs & Glutes', items: [P('leg-press', 3), P('rdl', 3), P('hip-thrust', 4), P('leg-curl', 3), P('calf-raise', 3)] },
    { name: 'Rest', items: [] },
    { name: 'Cardio, Hips, Forearms & Abs', items: [P('treadmill', 1), P('hip-abduction', 3), P('hip-adduction', 3), P('wrist-curl', 3), P('reverse-wrist-curl', 3), P('leg-raise', 3), P('plank', 2)] }
  ];
}

function fresh(): State {
  return { v: 2, sets: [], plan: defaultPlan(), sessions: {}, custom: [], body: [], settings: { restSecs: 90, autoRest: true, bodyweight: 84 } };
}

function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.v === 2 && Array.isArray(raw.sets)) {
      const base = fresh();
      return {
        ...base, ...raw,
        plan: Array.isArray(raw.plan) && raw.plan.length === 7 ? raw.plan : base.plan,
        sessions: raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {},
        settings: { ...base.settings, ...raw.settings }
      };
    }
  } catch { /* corrupted: start fresh */ }
  return fresh();
}

export const state: State = load();

const listeners = new Set<() => void>();
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function commit(): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { alert('Could not save. Storage may be full or blocked.'); }
  listeners.forEach((fn) => fn());
}

export function replaceState(next: State): void {
  Object.assign(state, next);
  commit();
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const today = () => trainingDay();

// ---------- exercises ----------
export function allExercises(): Exercise[] {
  return [...LIBRARY, ...state.custom];
}
export function exById(id: string): Exercise {
  return LIB_BY_ID.get(id) || state.custom.find((e) => e.id === id) || {
    id, name: id, kind: 'weight', primary: 'Back', reps: '10-12', custom: true
  };
}
export function addCustom(name: string, primary: Group, kind: Exercise['kind']): Exercise {
  const clean = name.trim().replace(/\s+/g, ' ');
  const existing = allExercises().find((e) => e.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  const ex: Exercise = { id: 'c-' + uid(), name: clean, kind, primary, reps: kind === 'time' ? '30-45' : kind === 'cardio' ? '20 min' : '10-12', custom: true };
  state.custom.push(ex);
  commit();
  return ex;
}

// ---------- sets ----------
export function setsOn(date: string, ex?: string): SetEntry[] {
  return state.sets.filter((s) => s.date === date && (!ex || s.ex === ex)).sort((a, b) => a.t - b.t);
}
export function setsOf(ex: string): SetEntry[] {
  return state.sets.filter((s) => s.ex === ex).sort((a, b) => a.date.localeCompare(b.date) || a.t - b.t);
}
export function lastSession(ex: string, before: string): { date: string; sets: SetEntry[] } | null {
  let best: string | null = null;
  for (const s of state.sets) if (s.ex === ex && s.date < before && (!best || s.date > best)) best = s.date;
  return best ? { date: best, sets: setsOn(best, ex) } : null;
}
export function addSet(date: string, ex: string, w: number, r: number): SetEntry {
  const s: SetEntry = { id: uid(), date, ex, w, r, t: Date.now() };
  state.sets.push(s);
  commit();
  return s;
}
export function deleteSet(id: string): void {
  state.sets = state.sets.filter((s) => s.id !== id);
  commit();
}

/** The session for a date: a one-off session if set, otherwise that weekday's plan. */
export function sessionFor(date: string): PlanDay & { oneOff: boolean } {
  const one = state.sessions[date];
  if (one) return { ...one, oneOff: true };
  return { ...state.plan[weekday(date)], oneOff: false };
}

/** Bodyweight for assisted-load math: latest logged entry, else the setting. */
export function currentBodyweight(): number {
  if (!state.body.length) return state.settings.bodyweight;
  return [...state.body].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!.kg;
}

export { GROUPS };
