import { GROUPS, SESSION_GOAL, WEEKLY_MIN, type Group } from '../data/muscles';
import { DAY_NAMES, mondayOf, relDay, weekday } from '../lib/date';
import { muscleSets, num, weekSets } from '../lib/stats';
import { allExercises, commit, exById, state, today, type PlanItem } from '../store';
import { bodyMap, levelPaints } from '../ui/bodymap';
import { h, toast } from '../ui/dom';
import { icon } from '../ui/icons';
import { closeSheet, openSheet, refreshSheet } from '../ui/sheet';
import { tipsBlock } from './exercise';
import { openPicker } from './picker';

interface Opts { date?: string; day?: number; name?: string; items?: PlanItem[] }

/** Sets per group in a planned session: direct = 1, helper = 0.5. */
function coverage(items: PlanItem[]): Record<Group, number> {
  const c = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  for (const it of items) {
    const ex = exById(it.ex);
    if (ex.kind === 'cardio') continue;
    c[ex.primary] += it.sets;
    for (const g of ex.secondary || []) c[g] += it.sets * 0.5;
  }
  return c;
}

export function openBuilder(opts: Opts = {}): void {
  const items: PlanItem[] = structuredClone(opts.items || []);
  const focus = new Set<Group>(items.map((i) => exById(i.ex)).filter((e) => e.kind !== 'cardio').map((e) => e.primary));
  let name = opts.name || '';
  let saveDay = opts.day ?? weekday(opts.date || today());
  const weekly = muscleSets(weekSets(mondayOf(today())));

  const add = (id: string) => {
    if (items.some((i) => i.ex === id)) return;
    const ex = exById(id);
    items.push({ ex: id, sets: ex.kind === 'cardio' ? 1 : 3, reps: ex.reps });
    if (ex.kind !== 'cardio') focus.add(ex.primary);
    refreshSheet();
  };

  openSheet('Build a session', () => {
    const cov = coverage(items);
    const groups = [...focus];
    const short = groups.filter((g) => cov[g] < SESSION_GOAL[g]);
    const good = groups.length > 0 && short.length === 0;
    const totalSets = items.reduce((a, i) => a + (exById(i.ex).kind === 'cardio' ? 0 : i.sets), 0);
    const cardioMin = items.filter((i) => exById(i.ex).kind === 'cardio').reduce((a, i) => a + (parseInt(i.reps, 10) || 20), 0);
    const minutes = Math.round(totalSets * 2.6 + cardioMin);
    const levels: Partial<Record<Group, number>> = {};
    for (const g of GROUPS) if (cov[g] > 0) levels[g] = cov[g] / SESSION_GOAL[g];

    return [
      h('div', { class: 'card-title' }, '1 · What do you want to train?'),
      h('div', { class: 'chips wrap' }, GROUPS.map((g) => h('button', {
        class: 'chip' + (focus.has(g) ? ' solid' : ''),
        onclick: () => { if (focus.has(g)) focus.delete(g); else focus.add(g); refreshSheet(); }
      }, g))),

      groups.length > 0 && h('section', { class: 'card coverage' },
        h('div', { class: 'banner' + (good ? ' ok' : '') },
          good ? icon('check', 18) : icon('flame', 18),
          good ? 'Good enough. Every muscle you picked has enough sets.'
            : !items.length ? 'Add exercises below until each bar is full.'
              : 'Keep going: ' + short.map((g) => `${g} +${num(SESSION_GOAL[g] - cov[g])}`).join(', ')),
        h('div', { class: 'cov-grid' },
          h('div', { class: 'cov-map' }, bodyMap(levelPaints(levels), { compact: true })),
          h('div', { class: 'cov-bars' }, groups.map((g) => {
            const v = cov[g], goal = SESSION_GOAL[g];
            return h('div', { class: 'meter' },
              h('div', { class: 'meter-top' }, h('span', {}, g), h('span', { class: 'muted' }, `${num(v)}/${goal}`)),
              h('div', { class: 'meter-track' }, h('div', { class: 'meter-fill' + (v >= goal ? ' ok' : ''), style: `width:${Math.min(100, (v / goal) * 100)}%` })),
              h('div', { class: 'tiny muted' }, `${num(weekly[g])} this week · aim ${WEEKLY_MIN}+`));
          }))),
        h('p', { class: 'tiny muted' }, `${items.length} exercises · ${totalSets} sets · about ${minutes} min. Direct sets count 1, helper sets 0.5.`)),

      items.length > 0 && h('div', { class: 'card-title' }, '2 · Your session'),
      items.length > 0 && h('section', { class: 'card list' }, items.map((it, i) => {
        const ex = exById(it.ex);
        return h('div', { class: 'b-row' },
          h('div', { class: 'ex-main' },
            h('div', { class: 'ex-name' }, ex.name),
            h('div', { class: 'ex-sub' }, ex.primary + (ex.secondary?.length ? ' + ' + ex.secondary.join(', ') : '')),
            h('input', { class: 'reps-in', type: 'text', value: it.reps, 'aria-label': 'Reps', onchange: (e: Event) => { it.reps = (e.target as HTMLInputElement).value.trim() || ex.reps; } })),
          ex.kind !== 'cardio' && h('div', { class: 'mini-stepper' },
            h('button', { 'aria-label': 'Fewer sets', onclick: () => { it.sets = Math.max(1, it.sets - 1); refreshSheet(); } }, icon('minus', 16)),
            h('span', {}, `${it.sets}`),
            h('button', { 'aria-label': 'More sets', onclick: () => { it.sets = Math.min(10, it.sets + 1); refreshSheet(); } }, icon('plus', 16))),
          h('div', { class: 'b-tools' },
            h('button', { class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0, onclick: () => { [items[i - 1], items[i]] = [items[i], items[i - 1]]; refreshSheet(); } }, icon('up', 16)),
            h('button', { class: 'icon-btn danger', 'aria-label': 'Remove', onclick: () => { items.splice(i, 1); refreshSheet(); } }, icon('trash', 16))));
      })),

      groups.length > 0 && h('div', { class: 'card-title' }, items.length ? '3 · Add more' : '2 · Pick exercises'),
      groups.map((g) => {
        const options = allExercises().filter((e) => e.primary === g && !items.some((i) => i.ex === e.id));
        if (!options.length) return null;
        return h('details', { class: 'card suggest', open: cov[g] < SESSION_GOAL[g] },
          h('summary', {}, h('span', {}, g), h('span', { class: 'muted small' }, cov[g] >= SESSION_GOAL[g] ? 'enough ✓' : `${num(cov[g])}/${SESSION_GOAL[g]} sets`)),
          options.map((e) => h('div', { class: 'sg-row' },
            h('div', { class: 'ex-main' }, h('div', { class: 'ex-name' }, e.name),
              e.secondary?.length && h('div', { class: 'ex-sub' }, 'Also: ' + e.secondary.join(', ')),
              tipsBlock(e)),
            h('button', { class: 'btn small primary', onclick: () => add(e.id) }, icon('plus', 16), 'Add'))));
      }),
      h('button', { class: 'btn ghost', onclick: () => openPicker('Add any exercise', (id) => { openBuilder({ ...opts, name, day: saveDay, items: [...items, { ex: id, sets: exById(id).kind === 'cardio' ? 1 : 3, reps: exById(id).reps }] }); }) }, icon('search', 18), 'Search all exercises'),

      items.length > 0 && h('section', { class: 'card save' },
        h('label', { class: 'field' }, h('span', {}, 'Name'),
          h('input', { type: 'text', value: name, placeholder: 'e.g. Back & Abs', onchange: (e: Event) => { name = (e.target as HTMLInputElement).value.trim(); } })),
        opts.date && h('button', { class: 'btn primary', onclick: () => {
          state.sessions[opts.date!] = { name: name || 'Custom session', items: structuredClone(items) };
          closeSheet(); commit(); toast('Session set for ' + relDay(opts.date!, today()).toLowerCase());
        } }, `Use for ${relDay(opts.date, today()).toLowerCase()}`),
        h('label', { class: 'field' }, h('span', {}, 'Save to weekly plan'),
          h('select', { onchange: (e: Event) => { saveDay = Number((e.target as HTMLSelectElement).value); } },
            DAY_NAMES.map((d, i) => h('option', { value: i, selected: i === saveDay }, d)))),
        h('button', { class: 'btn ' + (opts.date ? 'ghost' : 'primary'), onclick: () => {
          const day = state.plan[saveDay];
          if (day.items.length && !confirm(`Replace ${DAY_NAMES[saveDay]} (${day.name})?`)) return;
          state.plan[saveDay] = { name: name || day.name || 'Custom session', items: structuredClone(items) };
          closeSheet(); commit(); toast('Saved to ' + DAY_NAMES[saveDay]);
        } }, 'Save to plan'))
    ];
  });
}
