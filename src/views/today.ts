import { GROUP_SLUGS, GROUPS, SESSION_GOAL, type Group } from '../data/muscles';
import { generateSession, sessionName } from '../lib/generate';
import { addDays, DAY_NAMES, fmtLong, relDay, weekday } from '../lib/date';
import { fmtSet, fmtVol, volume } from '../lib/stats';
import { commit, exById, lastSession, sessionFor, setsOn, state, today, type PlanItem } from '../store';
import { bodyMap, levelPaints, type Paints } from '../ui/bodymap';
import { ring } from '../ui/charts';
import { h, type Child } from '../ui/dom';
import { icon } from '../ui/icons';
import { closeSheet, openSheet, refreshSheet } from '../ui/sheet';
import { openBuilder } from './builder';
import { openExercise } from './exercise';
import { openPicker } from './picker';
import { reviewCard } from './review';

let viewDate: string | null = null;
const FREE = 'Free session';
/** Nudges the user dismissed this app session. */
const dismissed = new Set<string>();
export const showDate = (d: string) => { viewDate = d; };

export function renderToday(): Child[] {
  const t = today();
  const date = viewDate || t;
  const sess = sessionFor(date);
  const logged = setsOn(date);
  const planIds = new Set(sess.items.map((i) => i.ex));
  const extra = [...new Set(logged.filter((s) => !planIds.has(s.ex)).map((s) => s.ex))];

  let planned = 0, done = 0;
  for (const it of sess.items) {
    const ex = exById(it.ex);
    const target = ex.kind === 'cardio' ? 1 : it.sets;
    planned += target;
    done += Math.min(setsOn(date, it.ex).length, target);
  }
  const frac = planned ? done / planned : 0;
  const mins = logged.length > 1 ? Math.round((logged.at(-1)!.t - logged[0].t) / 60000) : 0;

  // Muscles of this session, brighter as their exercises get done.
  const paints: Paints = {};
  const groupDone = new Map<Group, [number, number]>();
  for (const it of sess.items) {
    const ex = exById(it.ex);
    if (ex.kind === 'cardio') continue;
    const [d, p] = groupDone.get(ex.primary) || [0, 0];
    groupDone.set(ex.primary, [d + Math.min(setsOn(date, it.ex).length, it.sets), p + it.sets]);
  }
  for (const id of extra) { const ex = exById(id); if (!groupDone.has(ex.primary)) groupDone.set(ex.primary, [1, 1]); }
  for (const [g, [d, p]] of groupDone) for (const sl of GROUP_SLUGS[g]) paints[sl] = { color: 'var(--accent)', opacity: 0.22 + 0.78 * (p ? d / p : 0) };

  const isRest = !sess.items.length;

  // Logged sets that don't match the session: suggest the plan day that fits best.
  let switchTo: number | null = null;
  const plannedDone = sess.items.some((it) => setsOn(date, it.ex).length > 0);
  if (logged.length >= 2 && !plannedDone && !dismissed.has(date) && sess.name !== FREE) {
    const loggedGroups = new Map<Group, number>();
    for (const s of logged) { const ex = exById(s.ex); if (ex.kind !== 'cardio') loggedGroups.set(ex.primary, (loggedGroups.get(ex.primary) || 0) + 1); }
    let best = 0;
    state.plan.forEach((d, i) => {
      if (d.name === sess.name && d.items.length === sess.items.length) return;
      const groups = new Set(d.items.map((it) => exById(it.ex).primary));
      let score = 0; for (const [g, n] of loggedGroups) if (groups.has(g)) score += n;
      if (score > best) { best = score; switchTo = i; }
    });
  }

  // Nothing done yet today, and yesterday's planned session was skipped.
  const y = addDays(date, -1);
  const ySess = sessionFor(y);
  const missed = date === t && !logged.length && !sess.oneOff && ySess.items.length > 0 && ySess.name !== FREE &&
    !setsOn(y).length && !dismissed.has('missed-' + date) && ySess.name !== sess.name;
  const go = (d: string) => { viewDate = d === t ? null : d; commit(); window.scrollTo(0, 0); };

  return [
    h('header', { class: 'top' },
      h('div', {},
        h('div', { class: 'eyebrow' }, date === t ? fmtLong(date) : relDay(date, t) + ' · ' + fmtLong(date)),
        h('h1', {}, isRest && !logged.length ? 'Rest day' : sess.name || DAY_NAMES[weekday(date)]),
        h('button', { class: 'focus-line', onclick: () => openDayMuscles(date) },
          focusGroups(date).length ? focusGroups(date).map((g) => h('span', { class: 'chip mini' }, g)) : h('span', { class: 'chip mini' }, 'No muscles'),
          h('span', { class: 'focus-edit' }, icon('edit', 14), 'Muscles'))),
      h('div', { class: 'datenav' },
        h('button', { class: 'icon-btn', 'aria-label': 'Previous day', onclick: () => go(addDays(date, -1)) }, icon('chevL', 20)),
        date !== t && h('button', { class: 'pill-btn', onclick: () => go(t) }, 'Today'),
        h('button', { class: 'icon-btn', 'aria-label': 'Next day', onclick: () => go(addDays(date, 1)) }, icon('chevR', 20)))),

    h('section', { class: 'card hero' },
      h('div', { class: 'hero-left' },
        ring(frac, planned ? Math.round(frac * 100) + '%' : String(logged.length), planned ? `${done}/${planned} sets` : 'sets'),
        h('div', { class: 'hero-stats' },
          h('div', {}, h('b', {}, String(logged.length)), h('span', {}, 'sets')),
          h('div', {}, h('b', {}, fmtVol(volume(logged))), h('span', {}, 'volume')),
          h('div', {}, h('b', {}, mins ? mins + ' min' : '–'), h('span', {}, 'time')))),
      h('div', { class: 'hero-map' }, bodyMap(paints, { compact: true, label: 'Muscles in this session' }))),

    switchTo !== null && h('section', { class: 'card nudge' },
      h('div', {}, h('b', {}, `Looks like a ${state.plan[switchTo].name} day`),
        h('p', { class: 'small muted' }, `What you logged doesn't match ${sess.name}. Switch so the right exercises and goals show? Your logged sets stay.`)),
      h('div', { class: 'nudge-actions' },
        h('button', { class: 'btn primary small', onclick: () => { const d = state.plan[switchTo!]; state.sessions[date] = structuredClone({ name: d.name, items: d.items }); commit(); } }, 'Switch'),
        h('button', { class: 'btn ghost small', onclick: () => { dismissed.add(date); commit(); } }, 'Keep'))),

    missed && h('section', { class: 'card nudge' },
      h('div', {}, h('b', {}, `You skipped ${ySess.name} yesterday`),
        h('p', { class: 'small muted' }, `Do it today instead of ${isRest ? 'resting' : sess.name}? Only today changes; your weekly plan stays the same.`)),
      h('div', { class: 'nudge-actions' },
        h('button', { class: 'btn primary small', onclick: () => { state.sessions[date] = structuredClone({ name: ySess.name, items: ySess.items }); commit(); } }, 'Do it today'),
        h('button', { class: 'btn ghost small', onclick: () => { dismissed.add('missed-' + date); commit(); } }, 'No thanks'))),

    sess.oneOff && h('div', { class: 'oneoff' },
      h('span', { class: 'small muted' }, sess.name === FREE ? 'Free session: log whatever you do.' : `Changed for this day (plan: ${state.plan[weekday(date)].name || 'Rest'}).`),
      h('button', { class: 'link-btn', onclick: () => { delete state.sessions[date]; dismissed.add(date); commit(); } }, 'Undo')),

    !isRest && h('section', { class: 'card list' },
      sess.items.map((it, i) => {
        const ex = exById(it.ex);
        const n = setsOn(date, it.ex).length;
        const target = ex.kind === 'cardio' ? 1 : it.sets;
        const complete = n >= target;
        const last = lastSession(it.ex, date);
        const todays = setsOn(date, it.ex);
        return h('button', { class: 'ex-row' + (complete ? ' done' : ''), onclick: () => openExercise(it.ex, date, it, () => swapItem(date, i)) },
          h('span', { class: 'ex-idx' }, complete ? icon('check', 16) : String(i + 1)),
          h('div', { class: 'ex-main' },
            h('div', { class: 'ex-name' }, ex.name),
            h('div', { class: 'ex-sub' },
              ex.kind === 'cardio' ? it.reps : `${it.sets} × ${it.reps}${ex.kind === 'time' ? 's' : ''}`,
              todays.length ? ' · ' + todays.map((s) => fmtSet(ex, s, true)).join(', ')
                : last ? ' · last ' + last.sets.map((s) => fmtSet(ex, s, true)).join(', ') : '')),
          h('span', { class: 'ex-count' + (complete ? ' ok' : '') }, ex.kind === 'cardio' ? (n ? '✓' : '') : `${n}/${it.sets}`));
      })),

    extra.length > 0 && h('section', { class: 'card list' },
      h('div', { class: 'card-title' }, isRest ? 'Logged' : 'Also done'),
      extra.map((id) => {
        const ex = exById(id);
        const sets = setsOn(date, id);
        return h('button', { class: 'ex-row done', onclick: () => openExercise(id, date) },
          h('span', { class: 'ex-idx' }, icon('check', 16)),
          h('div', { class: 'ex-main' }, h('div', { class: 'ex-name' }, ex.name),
            h('div', { class: 'ex-sub' }, sets.map((s) => fmtSet(ex, s, true)).join(', '))),
          h('span', { class: 'ex-count ok' }, String(sets.length)));
      })),

    isRest && !logged.length && h('section', { class: 'card empty-card' },
      h('p', {}, sess.name === FREE ? 'Free session. Tap Add exercise to log anything.' : 'Nothing planned today. Rest is when muscles grow.'),
      h('p', { class: 'muted small' }, 'Feel like training anyway? Pick another session or add an exercise.')),

    h('div', { class: 'actions' },
      h('button', { class: 'btn primary', onclick: () => openPicker('Add exercise', (id) => openExercise(id, date)) }, icon('plus', 20), 'Add exercise'),
      h('button', { class: 'btn ghost', onclick: () => changeSession(date) }, 'Change session')),

    date === t && reviewCard()
  ];
}

/** Replace one planned exercise (machine taken, or you use a different variant). */
function swapItem(date: string, index: number): void {
  const sess = sessionFor(date);
  const old = sess.items[index];
  const group = exById(old.ex).primary;
  openPicker(`Swap ${exById(old.ex).name}`, (id) => {
    const items = structuredClone(sess.items);
    items[index] = { ...old, ex: id, reps: exById(id).kind === exById(old.ex).kind ? old.reps : exById(id).reps };
    state.sessions[date] = { name: sess.name, items };
    // The plan day this session comes from: today's weekday, or the day it was switched to.
    const planDay = [state.plan[weekday(date)], ...state.plan].find((d) => d.name === sess.name && d.items[index]?.ex === old.ex);
    if (planDay &&
      confirm(`Also use ${exById(id).name} instead of ${exById(old.ex).name} in your weekly plan?`)) {
      planDay.items[index] = { ...planDay.items[index], ex: id, reps: items[index].reps };
      if (planDay === state.plan[weekday(date)]) delete state.sessions[date];
    }
    commit();
    openExercise(id, date, items[index]);
  }, group);
}

/** Main muscles of a day: from the session, plus anything logged outside it. */
function focusGroups(date: string): Group[] {
  const set = new Set<Group>();
  for (const it of sessionFor(date).items) { const ex = exById(it.ex); if (ex.kind !== 'cardio') set.add(ex.primary); }
  for (const s of setsOn(date)) { const ex = exById(s.ex); if (ex.kind !== 'cardio') set.add(ex.primary); }
  return GROUPS.filter((g) => set.has(g));
}

/** Pick the muscles for a day; the session is rebuilt around them. */
function openDayMuscles(date: string): void {
  const sess = sessionFor(date);
  const selected = new Set<Group>(focusGroups(date));
  // Keep what's planned and what's already logged, so swaps and done work count.
  const keep: PlanItem[] = [...sess.items];
  for (const s of setsOn(date)) {
    if (!keep.some((k) => k.ex === s.ex)) keep.push({ ex: s.ex, sets: Math.max(3, setsOn(date, s.ex).length), reps: exById(s.ex).reps });
  }
  let alsoPlan = false;
  openSheet('Muscles for ' + relDay(date, today()).toLowerCase(), () => {
    const groups = GROUPS.filter((g) => selected.has(g));
    const items = generateSession(groups, keep);
    const levels: Partial<Record<Group, number>> = {};
    for (const g of groups) levels[g] = 1;
    const total = items.reduce((a, i) => a + (exById(i.ex).kind === 'cardio' ? 0 : i.sets), 0);
    return [
      h('p', { class: 'small muted' }, 'Pick what you want to train. The session is rebuilt around them, keeping exercises you already did or swapped in.'),
      h('div', { class: 'chips wrap' }, GROUPS.map((g) => h('button', {
        class: 'chip' + (selected.has(g) ? ' solid' : ''),
        onclick: () => { if (selected.has(g)) selected.delete(g); else selected.add(g); refreshSheetLocal(); }
      }, g))),
      groups.length > 0 && h('section', { class: 'card' },
        h('div', { class: 'cov-grid' },
          h('div', { class: 'cov-map' }, bodyMap(levelPaints(levels), { compact: true })),
          h('div', {}, h('div', { class: 'card-title' }, sessionName(groups)),
            h('div', { class: 'small muted' }, `${items.length} exercises · ${total} sets · ~${Math.round(total * 2.6)} min`),
            h('div', { class: 'tiny muted', style: 'margin-top:6px' }, groups.map((g) => `${g} ${SESSION_GOAL[g]}`).join(' · ') + ' sets'))),
        h('div', { class: 'gen-list' }, items.map((it) => {
          const ex = exById(it.ex);
          const n = setsOn(date, it.ex).length;
          return h('div', { class: 'line' },
            h('div', {}, h('div', { class: 'ex-name' }, ex.name), h('div', { class: 'tiny muted' }, ex.primary + (n ? ` · ${n} done` : ''))),
            h('span', { class: 'small muted' }, ex.kind === 'cardio' ? it.reps : `${it.sets} × ${it.reps}`));
        }))),
      groups.length > 0 && h('label', { class: 'switch-row' }, h('span', { class: 'small' }, `Also make this my ${DAY_NAMES[weekday(date)]} plan`),
        h('input', { type: 'checkbox', class: 'switch', checked: alsoPlan, onchange: (e: Event) => { alsoPlan = (e.target as HTMLInputElement).checked; } })),
      h('button', { class: 'btn primary', disabled: !groups.length, onclick: () => {
        const day = { name: sessionName(groups), items };
        if (alsoPlan) { state.plan[weekday(date)] = structuredClone(day); delete state.sessions[date]; }
        else state.sessions[date] = day;
        closeSheet(); commit();
      } }, groups.length ? `Train ${sessionName(groups)}` : 'Pick at least one muscle')
    ];
  });
}
const refreshSheetLocal = () => refreshSheet();

function changeSession(date: string): void {
  const sess = sessionFor(date);
  openSheet('Session for ' + relDay(date, today()).toLowerCase(), () => [
    h('p', { class: 'muted small' }, 'Swap in another day from your plan, just for this date. Sets you already logged stay.'),
    h('div', { class: 'card list' }, state.plan.map((d, i) => h('button', {
      class: 'ex-row', onclick: () => {
        if (i === weekday(date)) delete state.sessions[date];
        else state.sessions[date] = structuredClone({ name: d.name, items: d.items });
        closeSheet(); commit();
      }
    },
      h('span', { class: 'ex-idx' }, DAY_NAMES[i].slice(0, 2)),
      h('div', { class: 'ex-main' }, h('div', { class: 'ex-name' }, d.name), h('div', { class: 'ex-sub' }, d.items.length ? d.items.map((x) => exById(x.ex).name).join(', ') : 'Rest')),
      i === weekday(date) && h('span', { class: 'badge' }, 'Planned')))),
    h('button', { class: 'btn ghost', onclick: () => { state.sessions[date] = { name: FREE, items: [] }; closeSheet(); commit(); } }, 'Free session (no plan)'),
    h('button', { class: 'btn primary', onclick: () => { closeSheet(true); openBuilder({ date }); } }, icon('spark', 18), 'Build a new session'),
    sess.oneOff && h('button', { class: 'btn ghost', onclick: () => { delete state.sessions[date]; closeSheet(); commit(); } }, 'Back to the planned session')
  ]);
}
