import { fmtShort, parseIso } from '../lib/date';
import { num } from '../lib/stats';
import { s } from './dom';

let gid = 0;

/** Time-scaled line chart with a soft area fill. */
export function lineChart(points: { d: string; v: number }[], fmt: (v: number) => string = (v) => num(v)): SVGSVGElement {
  const W = 340, H = 190, pl = 38, pr = 10, pt = 14, pb = 24;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Line chart' });
  if (!points.length) return svg;
  const id = 'g' + ++gid;
  svg.append(s('defs', {}, s('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 },
    s('stop', { offset: '0%', 'stop-color': 'currentColor', 'stop-opacity': 0.28 }),
    s('stop', { offset: '100%', 'stop-color': 'currentColor', 'stop-opacity': 0 }))));
  let lo = Math.min(...points.map((p) => p.v)), hi = Math.max(...points.map((p) => p.v));
  if (hi === lo) { hi += 1; lo = Math.max(0, lo - 1); }
  const pad = (hi - lo) * 0.12; lo = Math.max(0, lo - pad); hi += pad;
  const ts = points.map((p) => parseIso(p.d).getTime());
  const t0 = Math.min(...ts), t1 = Math.max(...ts);
  const X = (i: number) => (t1 === t0 ? pl + (W - pl - pr) / 2 : pl + ((ts[i] - t0) / (t1 - t0)) * (W - pl - pr));
  const Y = (v: number) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  for (let i = 0; i <= 3; i++) {
    const v = lo + ((hi - lo) * i) / 3, y = Y(v);
    svg.append(s('line', { x1: pl, x2: W - pr, y1: y, y2: y, class: 'grid' }));
    const t = s('text', { x: pl - 6, y: y + 3.5, 'text-anchor': 'end', class: 'axis' }); t.textContent = fmt(v); svg.append(t);
  }
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(' ');
  if (points.length > 1) {
    svg.append(s('path', { d: `${line} L${X(points.length - 1).toFixed(1)} ${H - pb} L${X(0).toFixed(1)} ${H - pb} Z`, fill: `url(#${id})`, class: 'area' }));
  }
  svg.append(s('path', { d: line, class: 'ln' }));
  points.forEach((p, i) => svg.append(s('circle', { cx: X(i).toFixed(1), cy: Y(p.v).toFixed(1), r: i === points.length - 1 ? 4.5 : 3, class: 'pt' + (i === points.length - 1 ? ' last' : '') })));
  const lab = (i: number, anchor: string) => { const t = s('text', { x: X(i), y: H - 6, 'text-anchor': anchor, class: 'axis' }); t.textContent = fmtShort(points[i].d); svg.append(t); };
  if (points.length === 1) lab(0, 'middle'); else { lab(0, 'start'); lab(points.length - 1, 'end'); }
  return svg;
}

/** Vertical bars; the last bar is highlighted as "current". */
export function barChart(items: { label: string; v: number }[], fmt: (v: number) => string): SVGSVGElement {
  const W = 340, H = 150, pl = 4, pr = 4, pt = 18, pb = 20;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Bar chart' });
  const max = Math.max(1, ...items.map((i) => i.v));
  const slot = (W - pl - pr) / items.length, bw = Math.min(26, slot * 0.58);
  items.forEach((it, i) => {
    const x = pl + slot * i + (slot - bw) / 2;
    const bh = (it.v / max) * (H - pt - pb);
    svg.append(s('rect', { x: x.toFixed(1), y: (H - pb - (H - pt - pb)).toFixed(1), width: bw.toFixed(1), height: (H - pt - pb).toFixed(1), rx: 6, class: 'track' }));
    if (it.v > 0) {
      svg.append(s('rect', { x: x.toFixed(1), y: (H - pb - bh).toFixed(1), width: bw.toFixed(1), height: Math.max(bh, 3).toFixed(1), rx: 6, class: 'bar' + (i === items.length - 1 ? ' cur' : '') }));
      const v = s('text', { x: (x + bw / 2).toFixed(1), y: (H - pb - bh - 5).toFixed(1), 'text-anchor': 'middle', class: 'axis val' }); v.textContent = fmt(it.v); svg.append(v);
    }
    const l = s('text', { x: (x + bw / 2).toFixed(1), y: H - 5, 'text-anchor': 'middle', class: 'axis' }); l.textContent = it.label; svg.append(l);
  });
  return svg;
}

/** Circular progress ring with a label inside. */
export function ring(frac: number, label: string, sub?: string, size = 92): HTMLElement {
  const r = 40, c = 2 * Math.PI * r;
  const wrap = document.createElement('div');
  wrap.className = 'ring';
  wrap.style.width = wrap.style.height = size + 'px';
  const svg = s('svg', { viewBox: '0 0 100 100' },
    s('circle', { cx: 50, cy: 50, r, class: 'ring-bg' }),
    s('circle', { cx: 50, cy: 50, r, class: 'ring-fg', 'stroke-dasharray': `${(c * Math.min(1, frac)).toFixed(1)} ${c.toFixed(1)}`, transform: 'rotate(-90 50 50)' }));
  wrap.append(svg);
  const t = document.createElement('div');
  t.className = 'ring-txt';
  t.innerHTML = '';
  const b = document.createElement('b'); b.textContent = label; t.append(b);
  if (sub) { const sp = document.createElement('span'); sp.textContent = sub; t.append(sp); }
  wrap.append(t);
  return wrap;
}
