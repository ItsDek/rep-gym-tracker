import { GROUPS, WEEKLY_MAX, WEEKLY_MIN } from '../data/muscles';
import { addDays, daysBetween, DAY_SHORT, fmtMed, fmtShort, mondayOf, weekday } from '../lib/date';
import { fmtSet, fmtVol, muscleSets, num, personalRecords, volume, weekSets, weekStreak, workoutDays } from '../lib/stats';
import { commit, exById, sessionFor, setsOn, state, today } from '../store';
import { bodyMap, zonePaints } from '../ui/bodymap';
import { barChart, lineChart } from '../ui/charts';
import { h, toast, type Child } from '../ui/dom';
import { icon } from '../ui/icons';
import { showDate } from './today';
import { reviewCard } from './review';

type Range = '7' | '30' | '90' | 'all';
let range: Range = '30';

const kpi = (value: string, label: string, accent = false) =>
  h('div', { class: 'kpi' + (accent ? ' accent' : '') }, h('b', {}, value), h('span', {}, label));

export function renderStats(goToday: () => void): Child[] {
  const t = today();
  const all = state.sets;
  const first = all.length ? all.reduce((m, s) => (s.date < m ? s.date : m), all[0].date) : t;
  const span = range === 'all' ? Math.max(7, daysBetween(first, t) + 1) : Number(range);
  const from = addDays(t, -(span - 1));
  const sets = all.filter((s) => s.date >= from && s.date <= t);
  const days = workoutDays(sets);
  const weeks = span / 7;
  const strength = sets.filter((s) => exById(s.ex).kind !== 'cardio');
  const reps = strength.filter((s) => exById(s.ex).kind === 'weight').reduce((a, s) => a + s.r, 0);
  const cardioMin = sets.filter((s) => exById(s.ex).kind === 'cardio').reduce((a, s) => a + s.r, 0);
  const vol = volume(sets);

  const header = h('header', { class: 'top' }, h('div', {}, h('div', { class: 'eyebrow' }, 'Stats'), h('h1', {}, 'How you train')));
  const seg = h('div', { class: 'seg' }, ([['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['all', 'All']] as [Range, string][]).map(([v, l]) =>
    h('button', { class: range === v ? 'on' : '', onclick: () => { range = v; commit(); } }, l)));

  if (!all.length) {
    return [header, h('section', { class: 'card empty-card' }, icon('stats', 32), h('p', {}, 'Log your first sets and your stats show up here.')), bodyweightCard(t)];
  }

  // This week vs plan
  const monday = mondayOf(t);
  let wkPlanned = 0, wkDone = 0, sessions = 0, sessionsDone = 0;
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const sess = sessionFor(date);
    let p = 0, d = 0;
    for (const it of sess.items) { const tg = exById(it.ex).kind === 'cardio' ? 1 : it.sets; p += tg; d += Math.min(setsOn(date, it.ex).length, tg); }
    wkPlanned += p; wkDone += d;
    if (p) { sessions++; if (d >= p) sessionsDone++; }
  }

  // Weekly sets per muscle in the range
  const per = muscleSets(sets);
  const perWeek = Object.fromEntries(GROUPS.map((g) => [g, per[g] / weeks])) as Record<(typeof GROUPS)[number], number>;
  const rows = [...GROUPS].sort((a, b) => perWeek[b] - perWeek[a]);
  const maxW = Math.max(WEEKLY_MAX + 4, ...rows.map((g) => perWeek[g]));

  // Last 8 weeks
  const wk = Array.from({ length: 8 }, (_, i) => {
    const m = addDays(monday, -7 * (7 - i));
    const ws = weekSets(m);
    return { label: fmtShort(m), sets: ws.filter((s) => exById(s.ex).kind !== 'cardio').length, vol: volume(ws), days: workoutDays(ws).length };
  });

  // Weekday distribution
  const wd = [0, 0, 0, 0, 0, 0, 0];
  days.forEach((d) => wd[weekday(d)]++);
  const wdMax = Math.max(1, ...wd);

  const prs = personalRecords();
  const recent = workoutDays(all).reverse().slice(0, 8);

  return [
    header, reviewCard(), seg,
    h('section', { class: 'kpis' },
      kpi(String(days.length), 'workouts', true),
      kpi(num(days.length / weeks), 'per week'),
      kpi(weekStreak(t) + ' wk', 'streak'),
      kpi(String(strength.length), 'sets'),
      kpi(String(reps), 'reps'),
      kpi(fmtVol(vol), 'volume'),
      kpi(days.length ? num(strength.length / days.length) : '0', 'sets / workout'),
      kpi(days.length ? fmtVol(vol / days.length) : '0', 'vol / workout'),
      kpi(cardioMin + ' min', 'cardio')),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'This week vs plan'),
      h('div', { class: 'meter-track big' }, h('div', { class: 'meter-fill ok', style: `width:${wkPlanned ? Math.min(100, (wkDone / wkPlanned) * 100) : 0}%` })),
      h('div', { class: 'split small muted' }, h('span', {}, `${wkDone}/${wkPlanned} planned sets`), h('span', {}, `${sessionsDone}/${sessions} sessions complete`))),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'Muscle balance'),
      h('p', { class: 'small muted' }, `Sets per week. Aim for ${WEEKLY_MIN}-${WEEKLY_MAX}. Helper muscles count half a set.`),
      h('div', { class: 'map-wrap' }, bodyMap(zonePaints(perWeek, WEEKLY_MIN, WEEKLY_MAX), { label: 'Weekly sets per muscle' })),
      h('div', { class: 'legend' },
        h('span', {}, h('i', { class: 'under' }), 'Under ' + WEEKLY_MIN),
        h('span', {}, h('i', { class: 'in' }), `${WEEKLY_MIN}-${WEEKLY_MAX}`),
        h('span', {}, h('i', { class: 'over' }), 'Over ' + WEEKLY_MAX)),
      rows.map((g) => {
        const v = perWeek[g];
        return h('div', { class: 'mrow' },
          h('span', { class: 'mname' }, g),
          h('div', { class: 'mtrack' },
            h('div', { class: 'mzone', style: `left:${(WEEKLY_MIN / maxW) * 100}%;width:${((WEEKLY_MAX - WEEKLY_MIN) / maxW) * 100}%` }),
            h('div', { class: 'mfill ' + (v < WEEKLY_MIN ? 'under' : v <= WEEKLY_MAX ? 'in' : 'over'), style: `width:${(v / maxW) * 100}%` })),
          h('span', { class: 'mval' }, num(v)));
      })),

    h('section', { class: 'card' }, h('div', { class: 'card-title' }, 'Weekly volume'), barChart(wk.map((w) => ({ label: w.label, v: w.vol })), (v) => (v >= 1000 ? num(v / 1000) + 't' : String(Math.round(v))))),
    h('section', { class: 'card' }, h('div', { class: 'card-title' }, 'Sets per week'), barChart(wk.map((w) => ({ label: w.label, v: w.sets })), (v) => String(v))),
    h('section', { class: 'card' }, h('div', { class: 'card-title' }, 'Workouts per week'), barChart(wk.map((w) => ({ label: w.label, v: w.days })), (v) => String(v))),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'When you train'),
      h('div', { class: 'wd' }, wd.map((n, i) => h('div', { class: 'wd-col' },
        h('div', { class: 'wd-bar' }, h('div', { style: `height:${(n / wdMax) * 100}%` })),
        h('b', {}, String(n)), h('span', {}, DAY_SHORT[i]))))),

    prs.length > 0 && h('section', { class: 'card' },
      h('div', { class: 'card-title' }, icon('trophy', 18), 'Personal records'),
      prs.map((p) => h('div', { class: 'line' },
        h('div', {}, h('div', { class: 'ex-name' }, p.ex.name), h('div', { class: 'tiny muted' }, 'set on ' + fmtMed(p.date))),
        h('div', { class: 'right' }, h('div', { class: 'pr' }, fmtSet(p.ex, p.best)), p.e1 > 0 && h('div', { class: 'tiny muted' }, `≈ ${num(p.e1)} kg 1RM`))))),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'Recent workouts'),
      recent.map((d) => {
        const ds = setsOn(d);
        const names = [...new Set(ds.map((s) => exById(s.ex).name))];
        return h('button', { class: 'line link', onclick: () => { showDate(d); goToday(); } },
          h('div', {}, h('div', { class: 'ex-name' }, fmtMed(d)), h('div', { class: 'tiny muted' }, names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : ''))),
          h('div', { class: 'right small muted' }, (() => { const st = ds.filter((s) => exById(s.ex).kind !== 'cardio').length; const cm = ds.filter((s) => exById(s.ex).kind === 'cardio').reduce((a, s) => a + s.r, 0); return [st && `${st} set${st > 1 ? 's' : ''} · ${fmtVol(volume(ds))}`, cm && `${cm} min cardio`].filter(Boolean).join(' · '); })()));
      })),

    bodyweightCard(t)
  ];
}

function bodyweightCard(t: string): HTMLElement {
  const bw = [...state.body].sort((a, b) => a.date.localeCompare(b.date));
  const input = h('input', { type: 'text', inputmode: 'decimal', placeholder: bw.length ? num(bw.at(-1)!.kg) : 'kg', 'aria-label': 'Body weight in kg' });
  const save = () => {
    const kg = parseFloat(input.value.replace(',', '.'));
    if (!(kg > 25 && kg < 350)) return toast('Enter a weight in kg');
    state.body = state.body.filter((b) => b.date !== t);
    state.body.push({ date: t, kg });
    commit(); toast('Body weight saved');
  };
  return h('section', { class: 'card' },
    h('div', { class: 'card-title' }, 'Body weight'),
    bw.length > 1 && lineChart(bw.map((b) => ({ d: b.date, v: b.kg }))),
    bw.length > 1 && h('div', { class: 'kpis three' },
      kpi(num(bw.at(-1)!.kg) + ' kg', 'latest'),
      kpi(num(Math.min(...bw.map((b) => b.kg))) + ' kg', 'lowest'),
      kpi((bw.at(-1)!.kg - bw[0].kg > 0 ? '+' : '') + num(bw.at(-1)!.kg - bw[0].kg) + ' kg', 'change')),
    bw.length === 1 && h('p', { class: 'small muted' }, `${num(bw[0].kg)} kg on ${fmtMed(bw[0].date)}. Log again to see a trend.`),
    h('div', { class: 'inline-form' }, input, h('button', { class: 'btn primary small', onclick: save }, 'Save today')));
}
