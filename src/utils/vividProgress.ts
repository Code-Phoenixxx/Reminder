import { THEMES, ThemeMode, UrgencyColorTokens, UrgencyTier } from '../theme/tokens';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface VividProgressInput {
  progress: number;
  startAt: number;
  deadlineAt: number;
  now?: number;
}

export interface VividProgressResult {
  progress: number;
  tier: UrgencyTier;
  tokens: UrgencyColorTokens;
  remainingMs: number;
  timeRemainingRatio: number;
  expectedProgress: number;
  paceDelta: number;
  dueLabel: string;
  isOverdue: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Formats remaining milliseconds into calm, scannable countdown copy
 * (e.g., "Due in 4h", "Due in 2d", "15m overdue").
 */
export function formatDueLabel(remainingMs: number, isCompleted: boolean): string {
  if (isCompleted) return 'Completed';
  if (remainingMs <= 0) {
    const overdueMins = Math.max(1, Math.round(Math.abs(remainingMs) / 60_000));
    if (overdueMins < 60) return `${overdueMins}m past due`;
    const overdueHours = Math.round(overdueMins / 60);
    if (overdueHours < 24) return `${overdueHours}h past due`;
    const overdueDays = Math.round(overdueHours / 24);
    return `${overdueDays}d past due`;
  }

  const mins = Math.ceil(remainingMs / 60_000);
  if (mins < 60) return `Due in ${mins}m`;
  const hours = Math.round(remainingMs / HOUR_MS);
  if (hours < 24) return `Due in ${hours}h`;
  const days = Math.ceil(remainingMs / DAY_MS);
  return `Due in ${days}d`;
}

/**
 * Pure algorithm mapping (completion % + time remaining) -> urgency tier
 * and theme-aware color tokens.
 */
export function evaluateVividProgress(
  input: VividProgressInput,
  themeMode: ThemeMode
): VividProgressResult {
  const now = input.now ?? Date.now();
  const progress = clamp(Math.round(input.progress), 0, 100);
  const remainingMs = input.deadlineAt - now;
  const totalDurationMs = Math.max(input.deadlineAt - input.startAt, HOUR_MS);

  const timeRemainingRatio = clamp(remainingMs / totalDurationMs, 0, 1);
  const timeElapsedRatio = 1 - timeRemainingRatio;
  const expectedProgress = Math.round(timeElapsedRatio * 100);
  const paceDelta = progress - expectedProgress;
  const isOverdue = progress < 100 && remainingMs <= 0;

  let tier: UrgencyTier;

  if (progress >= 100) {
    tier = 'completed';
  } else if (isOverdue) {
    tier = 'critical';
  } else if (remainingMs <= 6 * HOUR_MS || timeRemainingRatio <= 0.15) {
    // Imminent deadline: urgent if substantial work remains, gentle amber if almost done.
    tier = progress < 75 ? 'critical' : 'attention';
  } else if (remainingMs <= 24 * HOUR_MS || timeRemainingRatio <= 0.3) {
    // Within 24h window: compare actual progress against deadline proximity & pace.
    if (progress < 40 || paceDelta < -30) {
      tier = 'critical';
    } else if (progress < 80 || paceDelta < -10) {
      tier = 'attention';
    } else {
      tier = 'onTrack';
    }
  } else {
    // Multi-day runway: evaluate against expected linear pace without causing early anxiety.
    if (paceDelta < -35) {
      tier = 'critical';
    } else if (paceDelta < -12) {
      tier = 'attention';
    } else {
      tier = 'onTrack';
    }
  }

  return {
    progress,
    tier,
    tokens: THEMES[themeMode].urgency[tier],
    remainingMs,
    timeRemainingRatio,
    expectedProgress,
    paceDelta,
    dueLabel: formatDueLabel(remainingMs, tier === 'completed'),
    isOverdue,
  };
}

/**
 * Computes weighted average progress for a parent task from its subtasks.
 */
export function computeRollupProgress(
  subtasks: ReadonlyArray<{ progress: number; weight?: number }>
): number {
  if (subtasks.length === 0) return 0;
  let totalWeight = 0;
  let weightedSum = 0;

  for (const item of subtasks) {
    const w = item.weight && item.weight > 0 ? item.weight : 1;
    totalWeight += w;
    weightedSum += clamp(item.progress, 0, 100) * w;
  }

  if (totalWeight <= 0) return 0;
  return clamp(Math.round(weightedSum / totalWeight), 0, 100);
}

export interface EncouragementMessage {
  headline: string;
  body: string;
  isMilestone: boolean;
}

/**
 * Returns warm, positive reinforcement micro-copy aligned with progress milestones.
 */
export function getEncouragementForProgress(
  progress: number,
  subjectTitle?: string,
  themeMode: ThemeMode = 'dark-dreamy'
): EncouragementMessage {
  const p = clamp(Math.round(progress), 0, 100);
  const label = subjectTitle ? ` on "${subjectTitle}"` : '';

  if (p >= 100) {
    return {
      headline: themeMode === 'dark-dreamy' ? 'Star-Lantern Lit' : 'Full Sunlit Bloom',
      body:
        themeMode === 'dark-dreamy'
          ? 'Excellent! Well done—another lantern lights up your tree.'
          : 'Excellent! Well done—another blossom opens on your tree.',
      isMilestone: true,
    };
  }
  if (p >= 75) {
    return {
      headline: 'Golden Horizon',
      body: 'Almost in full bloom—wonderful focus!',
      isMilestone: true,
    };
  }
  if (p >= 50) {
    return {
      headline: 'Halfway Glow',
      body: `Over halfway${label}—your rhythm is blossoming.`,
      isMilestone: true,
    };
  }
  if (p >= 25) {
    return {
      headline: 'Steady Spark',
      body: 'A steady spark of progress—your branch is sprouting!',
      isMilestone: true,
    };
  }
  return {
    headline: 'Gentle Start',
    body: 'Every small step counts—take a calm breath and continue.',
    isMilestone: false,
  };
}
