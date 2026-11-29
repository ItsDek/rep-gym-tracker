import './style.css';
import { subscribe } from './store';
import { append, h, type Child } from './ui/dom';
import { icon, type IconName } from './ui/icons';
import { refreshSheet } from './ui/sheet';
import { restPill } from './ui/timer';
import { renderPlan } from './views/plan';
import { renderProgress } from './views/progress';
import { renderSettings } from './views/settings';
import { renderStats } from './views/stats';
import { renderToday, showDate } from './views/today';

type Tab = 'today' | 'plan' | 'stats' | 'progress' | 'settings';
const TABS: [Tab, string, IconName][] = [
  ['today', 'Today', 'today'], ['plan', 'Plan', 'plan'], ['stats', 'Stats', 'stats'],
  ['progress', 'Progress', 'progress'], ['settings', 'Settings', 'settings']
];

let tab: Tab = (location.hash.slice(1) as Tab) || 'today';
if (!TABS.some(([t]) => t === tab)) tab = 'today';

const main = h('main', { id: 'view' });
const nav = h('nav', { class: 'tabbar' });

function go(t: Tab): void {
  if (t === tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  tab = t;
  history.replaceState(null, '', '#' + t);
  render();
  window.scrollTo(0, 0);
}
const goToday = () => { tab = 'plan'; go('today'); };

function render(): void {
  const views: Record<Tab, () => Child[]> = {
    today: renderToday,
    plan: () => renderPlan(goToday),
    stats: () => renderStats(goToday),
    progress: renderProgress,
    settings: renderSettings
  };
  const y = window.scrollY;
  main.replaceChildren();
  append(main, views[tab]());
  window.scrollTo(0, y);
  nav.replaceChildren(...TABS.map(([t, label, ic]) => h('button', {
    class: 'tab' + (t === tab ? ' on' : ''), 'aria-current': t === tab ? 'page' : null,
    onclick: () => { if (t === 'today' && tab !== 'today') showDate(''); go(t); }
  }, icon(ic, 22), h('span', {}, label))));
}

document.getElementById('app')!.append(main, restPill, nav);
subscribe(() => { render(); refreshSheet(); });
render();

// Re-render when the app comes back (the training day may have changed overnight).
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
