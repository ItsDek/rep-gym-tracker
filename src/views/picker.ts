import type { Exercise } from '../data/exercises';
import { GROUPS, type Group } from '../data/muscles';
import { addCustom, allExercises, state } from '../store';
import { h } from '../ui/dom';
import { icon } from '../ui/icons';
import { closeSheet, openSheet } from '../ui/sheet';

let lastGroup: Group | 'All' = 'All';

/** Searchable exercise list. Calls onPick with the chosen exercise id. */
export function openPicker(title: string, onPick: (id: string) => void, initialGroup?: Group): void {
  let query = '';
  let group: Group | 'All' = initialGroup || lastGroup;
  const list = h('div', { class: 'pick-list' });
  const chips = h('div', { class: 'chip-scroll' });

  const usage = new Map<string, number>();
  for (const s of state.sets) usage.set(s.ex, (usage.get(s.ex) || 0) + 1);

  const drawChips = () => chips.replaceChildren(...(['All', ...GROUPS] as const).map((g) =>
    h('button', { class: 'chip' + (g === group ? ' solid' : ''), onclick: () => { group = g; lastGroup = g; drawChips(); drawList(); } }, g)));

  const choose = (ex: Exercise) => { closeSheet(true); onPick(ex.id); };

  function drawList(): void {
    const q = query.trim().toLowerCase();
    const items = allExercises()
      .filter((e) => (group === 'All' || e.primary === group || (q && e.secondary?.includes(group as Group))) && (!q || e.name.toLowerCase().includes(q) || e.aka?.some((x) => x.toLowerCase().includes(q))))
      .sort((a, b) => (usage.get(b.id) || 0) - (usage.get(a.id) || 0) || a.name.localeCompare(b.name));
    const kids: Node[] = items.map((e) => h('button', { class: 'pick-row', onclick: () => choose(e) },
      h('div', {},
        h('div', { class: 'pick-name' }, e.name),
        h('div', { class: 'small muted' }, [e.primary, ...(e.secondary || [])].join(' · ') + (e.kind === 'cardio' ? ' · cardio' : e.kind === 'time' ? ' · timed' : ''))),
      usage.get(e.id) ? h('span', { class: 'badge' }, usage.get(e.id) + ' sets') : icon('plus', 18)));
    if (q && !items.some((e) => e.name.toLowerCase() === q)) {
      const g = h('select', { 'aria-label': 'Main muscle' }, GROUPS.map((x) => h('option', { value: x, selected: x === (group === 'All' ? 'Back' : group) }, x)));
      const k = h('select', { 'aria-label': 'Type' },
        h('option', { value: 'weight' }, 'Weight × reps'), h('option', { value: 'time' }, 'Timed (seconds)'), h('option', { value: 'cardio' }, 'Cardio (minutes)'));
      kids.push(h('div', { class: 'card create' },
        h('div', { class: 'card-title' }, `Create “${query.trim()}”`),
        h('div', { class: 'row2' }, g, k),
        h('button', { class: 'btn primary', onclick: () => choose(addCustom(query, g.value as Group, k.value as Exercise['kind'])) }, 'Create exercise')));
    }
    if (!kids.length) kids.push(h('p', { class: 'muted center' }, 'No exercises here.'));
    list.replaceChildren(...kids);
  }

  const search = h('div', { class: 'search' }, icon('search', 18),
    h('input', { type: 'search', placeholder: 'Search or create an exercise', autocomplete: 'off', oninput: (e: Event) => { query = (e.target as HTMLInputElement).value; drawList(); } }));

  // The sheet renders once; list and chips update in place so the keyboard stays open.
  drawChips(); drawList();
  openSheet(title, () => [search, chips, list]);
}
