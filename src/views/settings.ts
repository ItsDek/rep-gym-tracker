import { trainingDay } from '../lib/date';
import { exById, replaceState, state, commit, type State } from '../store';
import { h, toast, type Child } from '../ui/dom';

async function share(name: string, type: string, text: string): Promise<void> {
  const file = new File([text], name, { type });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
  } catch (e) { if ((e as Error).name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(file), download: name });
  document.body.append(a); a.click(); a.remove();
}

function exportJson(): void {
  void share(`rep-backup-${trainingDay()}.json`, 'application/json', JSON.stringify(state, null, 1));
}

function exportCsv(): void {
  const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = ['date,exercise,muscle,kind,weight_or_speed,reps_seconds_or_minutes'];
  for (const s of [...state.sets].sort((a, b) => a.date.localeCompare(b.date) || a.t - b.t)) {
    const ex = exById(s.ex);
    rows.push([s.date, q(ex.name), ex.primary, ex.kind + (ex.assisted ? '-assisted' : ''), s.w, s.r].join(','));
  }
  void share(`rep-${trainingDay()}.csv`, 'text/csv', rows.join('\n'));
}

function importJson(file: File): void {
  file.text().then((txt) => {
    const data = JSON.parse(txt) as State;
    if (data?.v !== 2 || !Array.isArray(data.sets)) throw new Error('format');
    const mode = confirm(`Backup has ${data.sets.length} sets.\n\nOK = merge into your data\nCancel = replace everything`);
    if (mode) {
      const ids = new Set(state.sets.map((s) => s.id));
      const added = data.sets.filter((s) => !ids.has(s.id));
      state.sets.push(...added);
      const cids = new Set(state.custom.map((c) => c.id));
      state.custom.push(...(data.custom || []).filter((c) => !cids.has(c.id)));
      const bdates = new Set(state.body.map((b) => b.date));
      state.body.push(...(data.body || []).filter((b) => !bdates.has(b.date)));
      commit(); toast(`Merged ${added.length} sets`);
    } else if (confirm('Replace ALL current data with the backup?')) {
      replaceState(data); toast('Backup restored');
    }
  }).catch(() => toast('That file is not a Rep backup'));
}

export function renderSettings(): Child[] {
  const st = state.settings;
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: (e: Event) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) importJson(f); (e.target as HTMLInputElement).value = ''; } });
  const persisted = h('p', { class: 'tiny muted' }, '');
  navigator.storage?.persist?.().then((ok) => { persisted.textContent = ok ? 'Storage is persistent on this device.' : 'Safari may clear data for apps you stop using. Keep a backup.'; }).catch(() => {});

  return [
    h('header', { class: 'top' }, h('div', {}, h('div', { class: 'eyebrow' }, 'Settings'), h('h1', {}, 'Preferences'))),
    h('section', { class: 'card form' },
      h('div', { class: 'card-title' }, 'Rest timer'),
      h('label', { class: 'switch-row' }, h('span', {}, 'Start after each set'),
        h('input', { type: 'checkbox', class: 'switch', checked: st.autoRest, onchange: (e: Event) => { st.autoRest = (e.target as HTMLInputElement).checked; commit(); } })),
      h('div', { class: 'seg' }, [60, 90, 120, 180].map((sec) => h('button', { class: st.restSecs === sec ? 'on' : '', onclick: () => { st.restSecs = sec; commit(); } }, sec < 120 ? sec + 's' : sec / 60 + ' min')))),
    h('section', { class: 'card form' },
      h('div', { class: 'card-title' }, 'You'),
      h('label', { class: 'field' }, h('span', {}, 'Body weight (kg), used for assisted machines'),
        h('input', { type: 'text', inputmode: 'decimal', value: String(st.bodyweight), onchange: (e: Event) => { const v = parseFloat((e.target as HTMLInputElement).value.replace(',', '.')); if (v > 25 && v < 350) { st.bodyweight = v; commit(); toast('Saved'); } } })),
      h('p', { class: 'tiny muted' }, 'If you log body weight in Stats, the latest entry is used instead.')),
    h('section', { class: 'card form' },
      h('div', { class: 'card-title' }, 'Backup'),
      h('p', { class: 'small muted' }, `${state.sets.length} sets stored only on this phone.`),
      h('button', { class: 'btn primary', onclick: exportJson }, 'Export backup'),
      h('button', { class: 'btn ghost', onclick: () => file.click() }, 'Import backup'),
      h('button', { class: 'btn ghost', onclick: exportCsv }, 'Export CSV (spreadsheet)'),
      file, persisted),
    h('section', { class: 'card form' },
      h('div', { class: 'card-title' }, 'Danger zone'),
      h('button', { class: 'btn danger', onclick: () => {
        if (confirm('Delete ALL sets, body weight and custom exercises? Your plan is kept.') && confirm('Really? This cannot be undone.')) {
          state.sets = []; state.body = []; state.custom = []; state.sessions = {}; commit(); toast('All data deleted');
        }
      } }, 'Delete all data')),
    h('section', { class: 'card credits' },
      h('div', { class: 'card-title' }, 'Credits'),
      h('p', { class: 'small muted' }, 'Muscle drawings from ', h('a', { href: 'https://github.com/HichamELBSI/react-native-body-highlighter', target: '_blank', rel: 'noopener' }, 'react-native-body-highlighter'), ' by ELABBASSI Hicham, MIT License.'),
      h('p', { class: 'tiny muted' }, 'Sets logged before 4:00 count toward the previous day, so late sessions stay together.'))
  ];
}
