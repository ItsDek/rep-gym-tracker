import { GROUPS, WEEKLY_MAX, WEEKLY_MIN, type Group } from '../data/muscles';
import { exById, sessionFor, setsOn, state } from '../store';
import { addDays, DAY_NAMES } from './date';
import { e1rm, fmtSet, load, muscleSets, parseRange, tooHeavy, volume, weekSets, workoutDays } from './stats';

export type Tone = 'todo' | 'win' | 'warn' | 'info';
export interface Note { tone: Tone; title: string; text: string }

/** Muscles where under 10 sets a week is normal for most people. */
const LOW_PRIORITY = new Set<Group>(['Forearms', 'Calves', 'Adductors']);

export interface Review {
  monday: string;
  finished: boolean;          // the week is over (or it's Sunday)
  workouts: number;
  sessionsPlanned: number;
  sessionsDone: number;
  sets: number;
  volume: number;
  volumeChange: number | null; // vs previous week, as a fraction
  perGroup: Record<Group, number>;
  plannedLeft: Record<Group, number>; // sets still planned from today to Sunday
  notes: Note[];
}

export function weekReview(monday: string, today: string): Review {
  const end = addDays(monday, 6);
  const sets = weekSets(monday);
  const prev = weekSets(addDays(monday, -7));
  const strength = sets.filter((s) => exById(s.ex).kind !== 'cardio');
  const perGroup = muscleSets(sets);
  const finished = today > end || today === end;
  const notes: Note[] = [];

  // Sessions planned vs done; skipped sessions so far
  let sessionsPlanned = 0, sessionsDone = 0;
  const skipped: { day: number; name: string }[] = [];
  const plannedLeft = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  const upcoming: { day: number; groups: Set<Group> }[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const sess = sessionFor(date);
    const strengthItems = sess.items.filter((it) => exById(it.ex).kind !== 'cardio');
    if (!strengthItems.length) continue;
    sessionsPlanned++;
    const doneHere = setsOn(date).length > 0;
    if (doneHere) sessionsDone++;
    if (date < today && !doneHere) skipped.push({ day: i, name: sess.name });
    if (date >= today && !(date === today && doneHere)) {
      const groups = new Set<Group>();
      for (const it of strengthItems) {
        const ex = exById(it.ex);
        plannedLeft[ex.primary] += it.sets;
        for (const g of ex.secondary || []) plannedLeft[g] += it.sets * 0.5;
        groups.add(ex.primary);
      }
      upcoming.push({ day: i, groups });
    }
  }

  const vol = volume(sets), prevVol = volume(prev);
  // Only compare full weeks; mid-week totals are always lower.
  const volumeChange = prevVol > 0 && finished ? (vol - prevVol) / prevVol : null;

  const dayName = (i: number) => (addDays(monday, i) === today ? 'today' : DAY_NAMES[i]);

  // 1. Skipped sessions, and which muscles they would have covered
  const coveredBySkipped = new Set<Group>();
  for (const sk of skipped) {
    const groups = [...new Set(sessionFor(addDays(monday, sk.day)).items.map((it) => exById(it.ex)).filter((e) => e.kind !== 'cardio').map((e) => e.primary))];
    groups.forEach((g) => coveredBySkipped.add(g));
    notes.push({
      tone: 'todo', title: `Skipped ${sk.name} (${DAY_NAMES[sk.day]})`,
      text: finished ? `Start next week with it: ${groups.join(', ').toLowerCase()} missed out.`
        : `Fit it in on your next free day: it covers ${groups.join(', ').toLowerCase()}.`
    });
  }

  // 2. Muscles under the weekly range, counting what is still planned
  const main = GROUPS.filter((g) => !LOW_PRIORITY.has(g));
  const short = main.filter((g) => perGroup[g] + (finished ? 0 : plannedLeft[g]) < WEEKLY_MIN && !coveredBySkipped.has(g));
  const covered = main.filter((g) => !finished && perGroup[g] < WEEKLY_MIN && perGroup[g] + plannedLeft[g] >= WEEKLY_MIN);
  if (short.length) {
    const gaps = short.map((g) => ({ g, n: Math.ceil(WEEKLY_MIN - perGroup[g] - (finished ? 0 : plannedLeft[g])) })).sort((a, b) => b.n - a.n);
    const next = upcoming[0];
    notes.push({
      tone: 'todo', title: finished ? 'Under 10 sets this week' : 'Still short after your plan',
      text: gaps.map(({ g, n }) => `${g} +${n}`).join(', ') + '. ' + (finished
        ? 'Give these more sets next week.'
        : `Biggest gaps: ${gaps.slice(0, 2).map((x) => x.g.toLowerCase()).join(' and ')}. Add them ${next ? (dayName(next.day) === 'today' ? 'to today' : 'on ' + dayName(next.day)) : 'before Sunday'} with Today → Muscles.`)
        + (gaps.length > 4 ? ' If this shows up every week, your plan needs more of these: use Plan → Is the week balanced?' : '')
    });
  }
  if (covered.length) notes.push({ tone: 'info', title: 'Covered by your plan', text: `${covered.join(', ')} will reach 10+ if you do the sessions still planned this week.` });
  const lowPri = GROUPS.filter((g) => LOW_PRIORITY.has(g) && perGroup[g] + (finished ? 0 : plannedLeft[g]) < 4);
  if (lowPri.length && sets.length) notes.push({ tone: 'info', title: 'Lower priority', text: `${lowPri.join(', ')}: little work. Fine, but add 2-3 sets if you want them to grow.` });

  // 3. Too much
  for (const g of GROUPS.filter((x) => perGroup[x] > WEEKLY_MAX)) {
    notes.push({ tone: 'warn', title: `${g}: ${fmt(perGroup[g])} sets`, text: 'Above 20 a week. More is not better here: keep the rest of the week light for this muscle.' });
  }

  // 4. Weight too heavy (reps collapsing)
  const byExDay = new Map<string, typeof sets>();
  for (const s of strength) { const k = s.ex + '|' + s.date; byExDay.set(k, [...(byExDay.get(k) || []), s]); }
  const warned = new Set<string>();
  for (const [k, list] of byExDay) {
    const ex = exById(k.split('|')[0]);
    if (warned.has(ex.id)) continue;
    const msg = tooHeavy(ex, list.sort((a, b) => a.t - b.t), parseRange(ex.reps)?.[0] ?? 0);
    if (msg) { warned.add(ex.id); notes.push({ tone: 'warn', title: ex.name, text: msg }); }
  }

  // 5. Personal bests this week
  const bests: string[] = [];
  const seen = new Set<string>();
  for (const s of strength) {
    if (seen.has(s.ex)) continue;
    const ex = exById(s.ex);
    if (ex.kind !== 'weight') continue;
    const score = (x: typeof s) => (load(ex, x) > 0 ? e1rm(load(ex, x), x.r) : x.r);
    const before = state.sets.filter((x) => x.ex === s.ex && x.date < monday);
    if (!before.length) continue;
    const thisWeek = strength.filter((x) => x.ex === s.ex);
    const best = thisWeek.reduce((a, b) => (score(b) > score(a) ? b : a));
    if (score(best) > Math.max(...before.map(score)) * 1.001) { bests.push(`${ex.name} ${fmtSet(ex, best, true)}`); }
    seen.add(s.ex);
  }
  if (bests.length) notes.push({ tone: 'win', title: `New best${bests.length > 1 ? 's' : ''}`, text: bests.slice(0, 4).join(' · ') + (bests.length > 4 ? ` +${bests.length - 4}` : '') });

  // 6. Overall
  const workouts = workoutDays(sets).length;
  if (!sets.length) {
    notes.unshift({ tone: 'todo', title: 'Nothing logged yet', text: 'Start with the session on Today, or pick the muscles you want to train.' });
  } else if (!notes.some((n) => n.tone === 'todo' || n.tone === 'warn')) {
    notes.unshift({ tone: 'win', title: finished ? 'Solid week' : 'On track', text: finished ? 'Every main muscle got enough work. Keep the same plan and add weight or reps.' : 'Keep following the plan.' });
  }
  if (volumeChange !== null && sets.length && finished) {
    const pct = Math.round(volumeChange * 100);
    if (pct >= 5) notes.push({ tone: 'win', title: `Volume +${pct}%`, text: 'More total work than last week.' });
    else if (pct <= -15) notes.push({ tone: 'info', title: `Volume ${pct}%`, text: 'Lighter week than the last one. Fine if you needed rest.' });
  }

  return { monday, finished, workouts, sessionsPlanned, sessionsDone, sets: strength.length, volume: vol, volumeChange, perGroup, plannedLeft, notes };
}

const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** The single most useful line for a compact card. */
export function headline(r: Review): Note {
  return r.notes.find((n) => n.tone === 'todo') || r.notes.find((n) => n.tone === 'warn') || r.notes[0];
}

