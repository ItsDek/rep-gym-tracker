import { GROUPS, SESSION_GOAL, type Group } from '../data/muscles';
import { allExercises, exById, state, type PlanItem } from '../store';

/** Exercises for a muscle, the ones you actually use first. */
export function exercisesFor(g: Group): string[] {
  const used = new Map<string, number>();
  for (const s of state.sets) used.set(s.ex, (used.get(s.ex) || 0) + 1);
  return allExercises()
    .filter((e) => e.primary === g && e.kind !== 'cardio')
    .sort((a, b) => (used.get(b.id) || 0) - (used.get(a.id) || 0))
    .map((e) => e.id);
}

export const sessionName = (groups: Group[]) =>
  groups.length <= 1 ? groups[0] || 'Free session'
    : groups.slice(0, -1).join(', ') + ' & ' + groups.at(-1);

/**
 * Build a session that reaches the per-session goal for each chosen muscle.
 * Exercises you keep (already logged or swapped in) count first; the rest is filled in.
 */
export function generateSession(groups: Group[], keep: PlanItem[] = []): PlanItem[] {
  const ordered = GROUPS.filter((g) => groups.includes(g));
  const items: PlanItem[] = [];
  // Keep cardio and any exercise whose main muscle is still wanted.
  for (const it of keep) {
    const ex = exById(it.ex);
    if (ex.kind === 'cardio' || ordered.includes(ex.primary)) items.push({ ...it });
  }
  for (const g of ordered) {
    let have = items.filter((it) => exById(it.ex).primary === g && exById(it.ex).kind !== 'cardio').reduce((a, it) => a + it.sets, 0);
    const goal = SESSION_GOAL[g];
    for (const id of exercisesFor(g)) {
      if (have >= goal) break;
      if (items.some((it) => it.ex === id)) continue;
      const left = goal - have;
      const sets = left > 4 ? Math.min(4, Math.ceil(left / 2)) : Math.max(2, left);
      items.push({ ex: id, sets, reps: exById(id).reps });
      have += sets;
    }
  }
  return items;
}
