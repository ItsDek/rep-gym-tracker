// Muscle groups used for goals and stats, and how they map onto the drawing's regions.

export const GROUPS = [
  'Back', 'Chest', 'Shoulders', 'Biceps', 'Triceps', 'Forearms',
  'Abs', 'Quads', 'Hamstrings', 'Glutes', 'Adductors', 'Calves'
] as const;
export type Group = (typeof GROUPS)[number];

/** Regions (slugs) in the body drawing. */
export type Slug =
  | 'chest' | 'deltoids' | 'biceps' | 'triceps' | 'forearm' | 'abs' | 'obliques'
  | 'quadriceps' | 'hamstring' | 'gluteal' | 'adductors' | 'calves' | 'tibialis'
  | 'trapezius' | 'upper-back' | 'lower-back';

export const GROUP_SLUGS: Record<Group, Slug[]> = {
  Back: ['upper-back', 'lower-back', 'trapezius'],
  Chest: ['chest'],
  Shoulders: ['deltoids'],
  Biceps: ['biceps'],
  Triceps: ['triceps'],
  Forearms: ['forearm'],
  Abs: ['abs', 'obliques'],
  Quads: ['quadriceps'],
  Hamstrings: ['hamstring'],
  Glutes: ['gluteal'],
  Adductors: ['adductors'],
  Calves: ['calves', 'tibialis']
};

/** Bigger muscles need more sets per session to count as "enough". */
export const SESSION_GOAL: Record<Group, number> = {
  Back: 8, Chest: 8, Quads: 8, Hamstrings: 6, Glutes: 6,
  Shoulders: 6, Biceps: 4, Triceps: 4, Forearms: 4, Abs: 5, Adductors: 3, Calves: 4
};

/** Weekly sets range that works for most people building muscle. */
export const WEEKLY_MIN = 10;
export const WEEKLY_MAX = 20;
