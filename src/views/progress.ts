import { fmtMed, relDay } from '../lib/date';
import { fmtSet, load, num, sessionMetric, type Metric } from '../lib/stats';
import { commit, exById, setsOf, state, today } from '../store';
import { bodyMap, exercisePaints } from '../ui/bodymap';
import { lineChart } from '../ui/charts';
import { h, type Child } from '../ui/dom';
import { icon } from '../ui/icons';
import { openExercise } from './exercise';

let exId: string | null = null;
let metric: Metric = 'top';

export function renderProgress(): Child[] {
  const header = h('header', { class: 'top' }, h('div', {}, h('div', { class: 'eyebrow' }, 'Progress'), h('h1', {}, 'Getting stronger')));
  const counts = new Map<string, number>();
  const lastDate = new Map<string, string>();
  for (const s of state.sets) {
    counts.set(s.ex, (counts.get(s.ex) || 0) + 1);
    if (!lastDate.has(s.ex) || s.date > lastDate.get(s.ex)!) lastDate.set(s.ex, s.date);
  }
  const used = [...counts.keys()].sort((a, b) => lastDate.get(b)!.localeCompare(lastDate.get(a)!));
  if (!used.length) return [header, h('section', { class: 'card empty-card' }, icon('progress', 32), h('p', {}, 'Your progress charts appear after you log an exercise.'))];
  if (!exId || !counts.has(exId)) exId = used[0];

  const ex = exById(exId);
  const list = setsOf(exId);
  const dates = [...new Set(list.map((s) => s.date))];
  const metrics: [Metric, string][] = ex.kind === 'cardio' ? [['top', 'Speed'], ['volume', 'Minutes']]
    : ex.kind === 'time' ? [['top', 'Best hold'], ['volume', 'Total time']]
      : [['top', ex.assisted ? 'Load moved' : 'Top weight'], ['e1rm', 'Est. 1RM'], ['volume', 'Volume'], ['reps', 'Total reps']];
  if (!metrics.some(([m]) => m === metric)) metric = metrics[0][0];
  const unit = ex.kind === 'cardio' ? (metric === 'volume' ? 'min' : 'km/h') : ex.kind === 'time' ? 's' : metric === 'reps' ? 'reps' : 'kg';
  const pts = dates.map((d) => ({ d, v: sessionMetric(ex, list.filter((s) => s.date === d), metric) }));
  const latest = pts.at(-1)!.v, best = Math.max(...pts.map((p) => p.v)), change = latest - pts[0].v;
  const fmt = (v: number) => (unit === 'kg' && v >= 1000 ? num(v / 1000) + ' t' : num(v) + ' ' + unit);

  return [
    header,
    h('div', { class: 'chip-scroll' }, used.map((id) => h('button', { class: 'chip' + (id === exId ? ' solid' : ''), onclick: () => { exId = id; commit(); } }, exById(id).name))),
    h('section', { class: 'card' },
      h('div', { class: 'prog-head' },
        h('div', {}, h('h2', {}, ex.name), h('div', { class: 'small muted' }, `${dates.length} sessions · ${list.length} ${ex.kind === 'cardio' ? 'entries' : 'sets'}`)),
        h('div', { class: 'prog-map' }, bodyMap(exercisePaints(ex), { compact: true }))),
      h('div', { class: 'seg small' }, metrics.map(([m, l]) => h('button', { class: metric === m ? 'on' : '', onclick: () => { metric = m; commit(); } }, l))),
      lineChart(pts, (v) => num(v, v >= 100 ? 0 : 1)),
      h('div', { class: 'kpis three' },
        h('div', { class: 'kpi' }, h('b', {}, fmt(latest)), h('span', {}, 'latest')),
        h('div', { class: 'kpi accent' }, h('b', {}, fmt(best)), h('span', {}, 'best')),
        h('div', { class: 'kpi' }, h('b', {}, (change > 0 ? '+' : '') + fmt(change)), h('span', {}, 'since first'))),
      pts.length < 2 && h('p', { class: 'small muted' }, 'Log this exercise on another day to see a trend.'),
      ex.assisted && h('p', { class: 'tiny muted' }, `Load moved = your body weight (${num(load(ex, { ...list[0], w: 0 }))} kg) minus assistance.`)),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'Sessions'),
      [...dates].reverse().slice(0, 12).map((d) => h('div', { class: 'line' },
        h('span', { class: 'small' }, d === today() ? 'Today' : fmtMed(d)),
        h('span', { class: 'small muted right' }, list.filter((s) => s.date === d).map((s) => fmtSet(ex, s, true)).join(' · '))))),
    h('button', { class: 'btn primary', onclick: () => openExercise(ex.id) }, icon('plus', 18), `Log ${ex.name} ${relDay(today(), today()).toLowerCase()}`)
  ];
}
