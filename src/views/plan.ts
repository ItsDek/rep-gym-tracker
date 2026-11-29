import { GROUPS, WEEKLY_MAX, WEEKLY_MIN, type Group } from '../data/muscles';
import { addDays, DAY_NAMES, DAY_SHORT, fmtShort, mondayOf, weekday } from '../lib/date';
import { num } from '../lib/stats';
import { commit, defaultPlan, exById, sessionFor, setsOn, state, today } from '../store';
import { bodyMap, zonePaints } from '../ui/bodymap';
import { h, type Child } from '../ui/dom';
import { icon } from '../ui/icons';
import { openBuilder } from './builder';
import { openExercise, tipsBlock } from './exercise';
import { showDate } from './today';

let openDay: number | null = null;

export function renderPlan(goToday: () => void): Child[] {
  const t = today();
  const monday = mondayOf(t);
  if (openDay === null) openDay = weekday(t);

  // Planned weekly sets per muscle (direct 1, helper 0.5)
  const planned = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  for (const d of state.plan) for (const it of d.items) {
    const ex = exById(it.ex);
    if (ex.kind === 'cardio') continue;
    planned[ex.primary] += it.sets;
    for (const g of ex.secondary || []) planned[g] += it.sets * 0.5;
  }
  const low = GROUPS.filter((g) => planned[g] < WEEKLY_MIN);

  return [
    h('header', { class: 'top' }, h('div', {}, h('div', { class: 'eyebrow' }, 'Weekly plan'), h('h1', {}, 'Your week'))),

    h('div', { class: 'week-strip' }, state.plan.map((d, i) => {
      const date = addDays(monday, i);
      const sess = sessionFor(date);
      const target = sess.items.reduce((a, it) => a + (exById(it.ex).kind === 'cardio' ? 1 : it.sets), 0);
      const n = setsOn(date).length;
      const cls = ['wk-day', i === openDay ? 'sel' : '', date === t ? 'today' : '', !d.items.length ? 'rest' : '', target && n >= target ? 'done' : n ? 'some' : ''].join(' ');
      return h('button', { class: cls, onclick: () => { openDay = i; commit(); } },
        h('span', { class: 'wk-name' }, DAY_SHORT[i]),
        h('span', { class: 'wk-date' }, fmtShort(date).split('/')[0]),
        h('i', { class: 'wk-dot' }));
    })),

    state.plan.map((d, i) => {
      if (i !== openDay) return null;
      const date = addDays(monday, i);
      return h('section', { class: 'card day-card' },
        h('div', { class: 'day-head' },
          h('div', {}, h('div', { class: 'eyebrow' }, DAY_NAMES[i] + ' · ' + fmtShort(date)), h('h2', {}, d.name || 'Rest')),
          h('button', { class: 'pill-btn', onclick: () => openBuilder({ day: i, name: d.name, items: d.items }) }, icon('edit', 16), 'Edit')),
        !d.items.length && h('p', { class: 'muted' }, 'Rest day. Tap Edit to plan something.'),
        d.items.map((it) => {
          const ex = exById(it.ex);
          const n = setsOn(date, it.ex).length;
          return h('div', { class: 'plan-item' },
            h('div', { class: 'ex-main' },
              h('div', { class: 'ex-name' }, ex.name),
              h('div', { class: 'ex-sub' }, (ex.kind === 'cardio' ? it.reps : `${it.sets} × ${it.reps}${ex.kind === 'time' ? 's' : ''}`) + ' · ' + ex.primary),
              tipsBlock(ex)),
            date <= t && h('button', { class: 'pill-btn' + (n >= it.sets ? ' ok' : ''), onclick: () => openExercise(it.ex, date, it) }, n ? `${n}/${ex.kind === 'cardio' ? 1 : it.sets}` : 'Log'));
        }),
        h('div', { class: 'row-actions' },
          date === t && d.items.length > 0 && h('button', { class: 'btn primary', onclick: goToday }, 'Start today'),
          date > t && d.items.length > 0 && h('button', { class: 'btn ghost', onclick: () => { showDate(date); goToday(); } }, 'Open this day'),
          d.items.length > 0 && h('button', { class: 'btn ghost', onclick: () => { if (confirm(`Make ${DAY_NAMES[i]} a rest day?`)) { state.plan[i] = { name: 'Rest', items: [] }; commit(); } } }, 'Make rest day')));
    }),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'Is the week balanced?'),
      h('p', { class: 'small muted' }, `Planned sets per muscle per week. ${WEEKLY_MIN}-${WEEKLY_MAX} is the sweet spot for growth.`),
      h('div', { class: 'cov-grid' },
        h('div', { class: 'cov-map' }, bodyMap(zonePaints(planned, WEEKLY_MIN, WEEKLY_MAX), { compact: true })),
        h('div', { class: 'zone-list' }, GROUPS.map((g) => h('div', { class: 'zone-row' },
          h('span', {}, g),
          h('span', { class: 'zone ' + (planned[g] < WEEKLY_MIN ? 'under' : planned[g] <= WEEKLY_MAX ? 'in' : 'over') }, num(planned[g])))))),
      low.length > 0 && h('p', { class: 'small' }, 'Under 10: ' + low.join(', ') + '. Fine if that is on purpose (forearms and calves often are).')),

    h('div', { class: 'actions' },
      h('button', { class: 'btn primary', onclick: () => openBuilder({ day: openDay ?? 0 }) }, icon('spark', 18), 'Build a session'),
      h('button', { class: 'btn ghost', onclick: () => { if (confirm('Reset the whole weekly plan to the default?')) { state.plan = defaultPlan(); commit(); } } }, 'Reset plan to default'))
  ];
}
