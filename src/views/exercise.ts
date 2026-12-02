import type { Exercise } from '../data/exercises';
import { relDay } from '../lib/date';
import { fmtRest, fmtSet, num, parseRange, suggestion, tooHeavy } from '../lib/stats';
import { addSet, deleteSet, exById, lastSession, setsOn, state, today, type PlanItem } from '../store';
import { bodyMap, exercisePaints } from '../ui/bodymap';
import { h, haptic, toast } from '../ui/dom';
import { icon } from '../ui/icons';
import { openSheet, refreshSheet } from '../ui/sheet';
import { startRest, unlockAudio } from '../ui/timer';

/** Entry values survive re-renders while the sheet is open. */
const entry = new Map<string, { w: number; r: number }>();

function defaults(ex: Exercise, date: string, target?: PlanItem): { w: number; r: number } {
  const todays = setsOn(date, ex.id);
  if (todays.length) { const s = todays.at(-1)!; return { w: s.w, r: s.r }; }
  const last = lastSession(ex.id, date);
  if (last) { const s = last.sets[0]; return { w: s.w, r: s.r }; }
  const m = (target?.reps || ex.reps).match(/\d+/g);
  const reps = m ? Number(m.at(-1)) : 10;
  if (ex.kind === 'cardio') return { w: ex.id === 'treadmill' ? 8 : 0, r: reps || 20 };
  return { w: 0, r: reps };
}

interface Field { label: string; unit: string; step: number; min: number; decimals: boolean }
function fields(ex: Exercise): [Field, Field] {
  if (ex.kind === 'cardio') return [
    { label: ex.id === 'treadmill' || ex.id === 'incline-walk' ? 'Speed' : 'Level', unit: ex.id === 'treadmill' || ex.id === 'incline-walk' ? 'km/h' : '', step: 0.5, min: 0, decimals: true },
    { label: 'Duration', unit: 'min', step: 1, min: 1, decimals: false }];
  if (ex.kind === 'time') return [
    { label: 'Added weight', unit: 'kg', step: 2.5, min: 0, decimals: true },
    { label: 'Time', unit: 's', step: 5, min: 1, decimals: false }];
  return [
    { label: ex.assisted ? 'Assistance' : ex.bodyweight ? 'Added weight' : 'Weight', unit: 'kg', step: 2.5, min: 0, decimals: true },
    { label: 'Reps', unit: '', step: 1, min: 1, decimals: false }];
}

function stepper(f: Field, value: number, onChange: (v: number) => void): HTMLElement {
  const input = h('input', {
    type: 'text', inputmode: f.decimals ? 'decimal' : 'numeric', value: num(value), 'aria-label': f.label,
    onchange: (e: Event) => {
      const v = parseFloat((e.target as HTMLInputElement).value.replace(',', '.'));
      onChange(Number.isFinite(v) ? Math.max(f.min, f.decimals ? v : Math.round(v)) : f.min);
    },
    onfocus: (e: Event) => (e.target as HTMLInputElement).select()
  });
  const bump = (d: number) => { haptic(); onChange(Math.max(f.min, Math.round((value + d) * 100) / 100)); };
  return h('div', { class: 'stepper' },
    h('div', { class: 'stepper-label' }, f.label, f.unit && h('span', {}, ' ' + f.unit)),
    h('div', { class: 'stepper-row' },
      h('button', { class: 'step', 'aria-label': 'Decrease ' + f.label, onclick: () => bump(-f.step) }, icon('minus', 20)),
      input,
      h('button', { class: 'step', 'aria-label': 'Increase ' + f.label, onclick: () => bump(f.step) }, icon('plus', 20))));
}

export function tipsBlock(ex: Exercise, open = false): HTMLElement | null {
  if (!ex.tips) return null;
  const [setup, move, avoid] = ex.tips;
  return h('details', { class: 'tips', open },
    h('summary', {}, icon('info', 16), 'How to do it'),
    h('dl', {},
      h('dt', {}, 'Setup'), h('dd', {}, setup),
      h('dt', {}, 'Move'), h('dd', {}, move),
      h('dt', { class: 'avoid' }, 'Avoid'), h('dd', {}, avoid)),
    ex.kind === 'weight' && h('p', { class: 'muted small' }, 'Breathe out on the effort. Take 2-3 seconds on the way back.'));
}

export function muscleChips(ex: Exercise): HTMLElement {
  return h('div', { class: 'chips' },
    h('span', { class: 'chip solid' }, ex.primary),
    (ex.secondary || []).map((g) => h('span', { class: 'chip' }, g)));
}

export function openExercise(exId: string, date = today(), target?: PlanItem, onSwap?: () => void): void {
  const ex = exById(exId);
  if (!entry.has(ex.id)) entry.set(ex.id, defaults(ex, date, target));
  const [fw, fr] = fields(ex);

  openSheet(ex.name, () => {
    const val = entry.get(ex.id)!;
    const done = setsOn(date, ex.id);
    const last = lastSession(ex.id, date);
    const tip = suggestion(ex, last?.sets, target?.reps || ex.reps);
    const neverLogged = !state.sets.some((s) => s.ex === ex.id);
    const rerender = refreshSheet;

    const log = () => {
      unlockAudio();
      if (ex.kind === 'weight' && val.r < 1) return toast('Enter the reps');
      addSet(date, ex.id, val.w, val.r);
      haptic();
      const n = setsOn(date, ex.id).length;
      const lo = parseRange(target?.reps || ex.reps)?.[0] ?? 0;
      if (ex.kind === 'weight' && lo && val.r < lo && val.w > 0) toast(ex.assisted ? `Under ${lo} reps: add a little assistance` : `Under ${lo} reps: drop the weight a bit`);
      else if (target && n === target.sets) toast(`${ex.name} done ✓`);
      else toast(`Set ${n} logged`);
      if (state.settings.autoRest && ex.kind !== 'cardio') startRest(state.settings.restSecs);
    };

    return [
      h('div', { class: 'chip-line' }, muscleChips(ex), onSwap && h('button', { class: 'pill-btn', onclick: onSwap }, 'Swap')),
      h('div', { class: 'map-wrap' }, bodyMap(exercisePaints(ex), { compact: true, label: `Muscles worked by ${ex.name}` })),
      tipsBlock(ex, neverLogged),
      (last || tip) && h('div', { class: 'callout' },
        icon('spark', 18),
        h('div', {},
          last && h('div', { class: 'small muted' }, `Last time · ${relDay(last.date, today())}`),
          last && h('div', { class: 'last-sets' }, last.sets.map((s) => fmtSet(ex, s, true)).join('  ·  ')),
          tip && h('div', { class: 'tip-line' }, tip))),
      (() => { const w = tooHeavy(ex, done, parseRange(target?.reps || ex.reps)?.[0] ?? 0); return w ? h('div', { class: 'warn-line' }, icon('info', 16), w) : null; })(),
      h('div', { class: 'card entry' },
        target && h('div', { class: 'target' },
          h('span', {}, ex.kind === 'cardio' ? `Target ${target.reps}` : `Target ${target.sets} × ${target.reps}${ex.kind === 'time' ? 's' : ''}`),
          h('span', { class: 'dots' }, Array.from({ length: ex.kind === 'cardio' ? 1 : target.sets }, (_, i) => h('i', { class: i < done.length ? 'on' : '' })))),
        h('div', { class: 'steppers' },
          stepper(fw, val.w, (v) => { val.w = v; rerender(); }),
          stepper(fr, val.r, (v) => { val.r = v; rerender(); })),
        ex.assisted && h('p', { class: 'small muted' }, 'More assistance makes it easier. Lower it as you get stronger.'),
        h('button', { class: 'btn primary big', onclick: log }, icon('check', 20), ex.kind === 'cardio' ? 'Log session' : `Log set ${done.length + 1}`)),
      done.length > 0 && h('div', { class: 'card' },
        h('div', { class: 'card-title' }, relDay(date, today())),
        done.map((st, i) => [
          i > 0 && st.t - done[i - 1].t < 15 * 60000 && h('div', { class: 'rest-gap' }, icon('timer', 14), `${fmtRest(st.t - done[i - 1].t)} rest`),
          h('div', { class: 'set-row' },
          h('span', { class: 'set-n' }, String(i + 1)),
          h('button', { class: 'set-txt', onclick: () => { val.w = st.w; val.r = st.r; rerender(); } }, fmtSet(ex, st)),
          h('button', { class: 'icon-btn danger', 'aria-label': 'Delete set', onclick: () => { if (confirm('Delete this set?')) deleteSet(st.id); } }, icon('trash', 18)))])),
      done.length > 1 && (() => {
        const gaps = done.slice(1).map((s, i) => s.t - done[i].t).filter((g) => g < 15 * 60000);
        return gaps.length ? h('p', { class: 'tiny muted center' }, `Average rest ${fmtRest(gaps.reduce((a, b) => a + b, 0) / gaps.length)} · set target ${fmtRest(state.settings.restSecs * 1000)}`) : null;
      })()
    ];
  }, () => entry.delete(ex.id));
}
