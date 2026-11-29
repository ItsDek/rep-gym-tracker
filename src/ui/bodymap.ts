// Front/back anatomy map. Drawing data: react-native-body-highlighter (MIT), see CREDITS.md.
import paths from '../data/body-paths.json';
import type { Exercise } from '../data/exercises';
import { GROUP_SLUGS, type Group, type Slug } from '../data/muscles';
import { s } from './dom';

interface Part { slug: string; d: string[] }
const FRONT = (paths as { front: Part[]; back: Part[] }).front;
const BACK = (paths as { front: Part[]; back: Part[] }).back;

const MUSCLE_SLUGS = new Set<string>(Object.values(GROUP_SLUGS).flat());

export interface Paint { color: string; opacity?: number; pulse?: boolean }
export type Paints = Partial<Record<Slug, Paint>>;

/**
 * Renders the front and back figures side by side.
 * Regions without paint are drawn in the neutral body color.
 */
export function bodyMap(paints: Paints, opts: { label?: string; compact?: boolean } = {}): SVGSVGElement {
  // The source canvas is 1448 × 1448 (front on the left half, back on the right).
  const svg = s('svg', {
    viewBox: '20 40 1408 1400',
    class: 'bodymap' + (opts.compact ? ' compact' : ''),
    role: 'img',
    'aria-label': opts.label || 'Muscle map, front and back'
  });
  for (const part of [...FRONT, ...BACK]) {
    const isMuscle = MUSCLE_SLUGS.has(part.slug);
    const p = paints[part.slug as Slug];
    for (const d of part.d) {
      const attrs: Record<string, string | number> = { d, class: isMuscle ? 'm' : 'nm' };
      if (p) {
        // style (not attributes) so CSS variables like var(--accent) resolve
        attrs.style = `fill:${p.color};fill-opacity:${p.opacity ?? 1}`;
        if (p.pulse) attrs.class += ' pulse';
      }
      svg.append(s('path', attrs));
    }
  }
  return svg;
}

export const ACCENT = 'var(--accent)';

export function exercisePaints(ex: Exercise): Paints {
  const paints: Paints = {};
  for (const g of ex.secondary || []) for (const sl of GROUP_SLUGS[g]) paints[sl] = { color: ACCENT, opacity: 0.38 };
  for (const sl of ex.focus || GROUP_SLUGS[ex.primary]) paints[sl] = { color: ACCENT, opacity: 1, pulse: true };
  return paints;
}

/** Paint whole groups by a 0..1 level (e.g. coverage toward a goal). */
export function levelPaints(levels: Partial<Record<Group, number>>, color = ACCENT): Paints {
  const paints: Paints = {};
  for (const [g, lv] of Object.entries(levels) as [Group, number][]) {
    if (!lv || lv <= 0) continue;
    for (const sl of GROUP_SLUGS[g]) paints[sl] = { color, opacity: 0.25 + 0.75 * Math.min(1, lv) };
  }
  return paints;
}

/** Weekly volume zones: under / in range / above. */
export function zonePaints(perWeek: Partial<Record<Group, number>>, min: number, max: number): Paints {
  const paints: Paints = {};
  for (const [g, n] of Object.entries(perWeek) as [Group, number][]) {
    if (!n || n <= 0) continue;
    const color = n < min ? 'var(--warn)' : n <= max ? ACCENT : 'var(--cool)';
    const opacity = n < min ? 0.35 + 0.65 * (n / min) : 1;
    for (const sl of GROUP_SLUGS[g]) paints[sl] = { color, opacity };
  }
  return paints;
}
