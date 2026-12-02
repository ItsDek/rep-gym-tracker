import { GROUPS, WEEKLY_MAX, WEEKLY_MIN } from '../data/muscles';
import { addDays, fmtShort, mondayOf } from '../lib/date';
import { headline, weekReview, type Note } from '../lib/review';
import { fmtVol, num } from '../lib/stats';
import { today } from '../store';
import { bodyMap, zonePaints } from '../ui/bodymap';
import { h } from '../ui/dom';
import { icon, type IconName } from '../ui/icons';
import { openSheet, refreshSheet } from '../ui/sheet';

const TONE_ICON: Record<Note['tone'], IconName> = { todo: 'flame', warn: 'info', win: 'trophy', info: 'check' };

const noteEl = (n: Note) => h('div', { class: 'note ' + n.tone },
  icon(TONE_ICON[n.tone], 18),
  h('div', {}, h('div', { class: 'note-title' }, n.title), h('div', { class: 'note-text' }, n.text)));

export function openReview(start = mondayOf(today())): void {
  let monday = start;
  openSheet(() => (monday === mondayOf(today()) ? 'This week' : `Week of ${fmtShort(monday)}`), () => {
    const t = today();
    const r = weekReview(monday, t);
    const isCurrent = monday === mondayOf(t);
    const order = { todo: 0, warn: 1, win: 2, info: 3 } as const;
    const notes = [...r.notes].sort((a, b) => order[a.tone] - order[b.tone]);
    const rows = [...GROUPS].sort((a, b) => r.perGroup[b] - r.perGroup[a]);
    const max = Math.max(WEEKLY_MAX + 4, ...rows.map((g) => r.perGroup[g] + (isCurrent ? r.plannedLeft[g] : 0)));

    return [
      h('div', { class: 'weeknav' },
        h('button', { class: 'icon-btn', 'aria-label': 'Previous week', onclick: () => { monday = addDays(monday, -7); refreshSheet(); } }, icon('chevL', 18)),
        h('span', { class: 'small muted' }, `${fmtShort(monday)} – ${fmtShort(addDays(monday, 6))}`),
        h('button', { class: 'icon-btn', 'aria-label': 'Next week', disabled: isCurrent, onclick: () => { monday = addDays(monday, 7); refreshSheet(); } }, icon('chevR', 18))),

      h('section', { class: 'kpis' },
        h('div', { class: 'kpi accent' }, h('b', {}, `${r.sessionsDone}/${r.sessionsPlanned}`), h('span', {}, 'sessions')),
        h('div', { class: 'kpi' }, h('b', {}, String(r.sets)), h('span', {}, 'sets')),
        h('div', { class: 'kpi' }, h('b', {}, fmtVol(r.volume)), h('span', {}, r.volumeChange === null ? 'volume' : `${r.volumeChange >= 0 ? '+' : ''}${Math.round(r.volumeChange * 100)}% volume`))),

      h('div', { class: 'card-title' }, isCurrent && !r.finished ? 'What to do' : 'How it went'),
      h('div', { class: 'notes' }, notes.map(noteEl)),

      h('section', { class: 'card' },
        h('div', { class: 'card-title' }, 'Sets per muscle'),
        h('div', { class: 'map-wrap' }, bodyMap(zonePaints(r.perGroup, WEEKLY_MIN, WEEKLY_MAX), { compact: true })),
        rows.map((g) => {
          const v = r.perGroup[g], left = isCurrent ? r.plannedLeft[g] : 0;
          return h('div', { class: 'mrow' },
            h('span', { class: 'mname' }, g),
            h('div', { class: 'mtrack' },
              h('div', { class: 'mzone', style: `left:${(WEEKLY_MIN / max) * 100}%;width:${((WEEKLY_MAX - WEEKLY_MIN) / max) * 100}%` }),
              h('div', { class: 'mfill ' + (v < WEEKLY_MIN ? 'under' : v <= WEEKLY_MAX ? 'in' : 'over'), style: `width:${(v / max) * 100}%` }),
              left > 0 && h('div', { class: 'mplan', style: `left:${(v / max) * 100}%;width:${(left / max) * 100}%` })),
            h('span', { class: 'mval' }, num(v)));
        }),
        h('p', { class: 'tiny muted' }, `Aim for ${WEEKLY_MIN}-${WEEKLY_MAX} sets per muscle per week (shaded zone).` + (isCurrent ? ' Striped = still planned this week.' : '')))
    ];
  });
}

/** Compact card for Today / Stats. */
export function reviewCard(): HTMLElement {
  const t = today();
  const r = weekReview(mondayOf(t), t);
  const n = headline(r);
  return h('button', { class: 'card review-card', onclick: () => openReview() },
    h('div', { class: 'review-top' },
      h('span', { class: 'card-title' }, 'Week review'),
      h('span', { class: 'small muted' }, `${r.sessionsDone}/${r.sessionsPlanned} sessions · ${r.sets} sets`)),
    n && noteEl(n),
    h('span', { class: 'link-btn' }, 'See full review ›'));
}
