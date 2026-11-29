import { GROUP_SLUGS, type Group } from '../data/muscles';
import { addDays, DAY_NAMES, fmtLong, relDay, weekday } from '../lib/date';
import { fmtSet, fmtVol, volume } from '../lib/stats';
import { commit, exById, lastSession, sessionFor, setsOn, state, today } from '../store';
import { bodyMap, type Paints } from '../ui/bodymap';
import { ring } from '../ui/charts';
import { h, type Child } from '../ui/dom';
import { icon } from '../ui/icons';
import { closeSheet, openSheet } from '../ui/sheet';
import { openBuilder } from './builder';
import { openExercise } from './exercise';
import { openPicker } from './picker';

let viewDate: string | null = null;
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
  const go = (d: string) => { viewDate = d === t ? null : d; commit(); window.scrollTo(0, 0); };

  return [
    h('header', { class: 'top' },
      h('div', {},
        h('div', { class: 'eyebrow' }, date === t ? fmtLong(date) : relDay(date, t) + ' · ' + fmtLong(date)),
        h('h1', {}, isRest && !logged.length ? 'Rest day' : sess.name || DAY_NAMES[weekday(date)])),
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

    sess.oneOff && h('p', { class: 'small muted pad' }, 'One-off session for this day. Your weekly plan is unchanged.'),

    !isRest && h('section', { class: 'card list' },
      sess.items.map((it, i) => {
        const ex = exById(it.ex);
        const n = setsOn(date, it.ex).length;
        const target = ex.kind === 'cardio' ? 1 : it.sets;
        const complete = n >= target;
        const last = lastSession(it.ex, date);
        const todays = setsOn(date, it.ex);
        return h('button', { class: 'ex-row' + (complete ? ' done' : ''), onclick: () => openExercise(it.ex, date, it) },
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
      h('div', { class: 'card-title' }, isRest ? 'Logged' : 'Extra'),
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
      h('p', {}, 'Nothing planned today. Rest is when muscles grow.'),
      h('p', { class: 'muted small' }, 'Feel like training anyway? Pick another session or add an exercise.')),

    h('div', { class: 'actions' },
      h('button', { class: 'btn primary', onclick: () => openPicker('Add exercise', (id) => openExercise(id, date)) }, icon('plus', 20), 'Add exercise'),
      h('button', { class: 'btn ghost', onclick: () => changeSession(date) }, 'Change session'))
  ];
}

function changeSession(date: string): void {
  const sess = sessionFor(date);
  openSheet('Session for ' + relDay(date, today()).toLowerCase(), () => [
    h('p', { class: 'muted small' }, 'Swap in another day from your plan, just for this date.'),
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
    h('button', { class: 'btn primary', onclick: () => { closeSheet(true); openBuilder({ date }); } }, icon('spark', 18), 'Build a new session'),
    sess.oneOff && h('button', { class: 'btn ghost', onclick: () => { delete state.sessions[date]; closeSheet(); commit(); } }, 'Back to the planned session')
  ]);
}
