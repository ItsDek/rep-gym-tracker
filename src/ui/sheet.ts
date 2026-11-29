import { append, h, type Child } from './dom';
import { icon } from './icons';

/**
 * A bottom sheet whose body is re-rendered on demand (e.g. after data changes),
 * keeping its scroll position.
 */
interface Open { el: HTMLElement; body: HTMLElement; render: () => Child[]; onClose?: () => void }
let current: Open | null = null;

export function openSheet(title: string | (() => string), render: () => Child[], onClose?: () => void): void {
  closeSheet(true);
  const body = h('div', { class: 'sheet-body' });
  const titleEl = h('h2', { class: 'sheet-title' });
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'sheet-head' },
      h('div', { class: 'grabber' }),
      titleEl,
      h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => closeSheet() }, icon('close', 20))),
    body);
  const el = h('div', { class: 'sheet-wrap', onclick: (e: Event) => { if (e.target === el) closeSheet(); } }, panel);
  document.body.append(el);
  document.body.classList.add('noscroll');
  current = { el, body, render: () => { titleEl.textContent = typeof title === 'function' ? title() : title; return render(); }, onClose };
  refreshSheet();
  requestAnimationFrame(() => el.classList.add('in'));
}

export function refreshSheet(): void {
  if (!current) return;
  const top = current.body.scrollTop;
  current.body.replaceChildren();
  append(current.body, current.render());
  current.body.scrollTop = top;
}

export function closeSheet(instant = false): void {
  if (!current) return;
  const { el, onClose } = current;
  current = null;
  document.body.classList.remove('noscroll');
  if (instant) el.remove();
  else { el.classList.remove('in'); setTimeout(() => el.remove(), 260); }
  onClose?.();
}

export const sheetOpen = () => current !== null;
