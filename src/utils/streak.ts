const DAY_MS = 24 * 60 * 60 * 1000;

export function localDateKey(ts = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/**
 * Returns ISO week string e.g. "2026-W50" so 1 weekly Rest Cloud resets every Monday.
 */
export function isoWeekKey(ts = Date.now()): string {
  const date = new Date(ts);
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface StreakStateInput {
  streakCount: number;
  lastStudyDate: string | null;
  freezeDaysRemaining: number;
  lastFreezeResetWeek: string | null;
}

export interface StreakEvaluationResult extends StreakStateInput {
  usedFreezeCloud: boolean;
}

/**
 * Evaluates streak continuity on app launch, resetting the weekly Rest Cloud
 * every Monday and automatically using 1 Rest Cloud if exactly 1 day was missed.
 */
export function evaluateStreakOnBoot(
  input: StreakStateInput,
  now = Date.now()
): StreakEvaluationResult {
  const todayKey = localDateKey(now);
  const currentWeek = isoWeekKey(now);

  let freezeDaysRemaining = input.freezeDaysRemaining;
  let lastFreezeResetWeek = input.lastFreezeResetWeek;
  let streakCount = input.streakCount;
  let lastStudyDate = input.lastStudyDate;
  let usedFreezeCloud = false;

  if (lastFreezeResetWeek !== currentWeek) {
    freezeDaysRemaining = 1;
    lastFreezeResetWeek = currentWeek;
  }

  if (lastStudyDate && lastStudyDate !== todayKey) {
    const todayStart = parseLocalDateKey(todayKey).getTime();
    const lastStart = parseLocalDateKey(lastStudyDate).getTime();
    const diffDays = Math.round((todayStart - lastStart) / DAY_MS);

    if (diffDays === 2) {
      if (freezeDaysRemaining > 0) {
        freezeDaysRemaining -= 1;
        // Bridge yesterday with a Rest Cloud so studying today keeps the streak alive.
        const yesterday = new Date(todayStart - DAY_MS);
        lastStudyDate = localDateKey(yesterday.getTime());
        usedFreezeCloud = true;
      } else {
        streakCount = 0;
      }
    } else if (diffDays > 2) {
      streakCount = 0;
    }
  }

  return {
    streakCount,
    lastStudyDate,
    freezeDaysRemaining,
    lastFreezeResetWeek,
    usedFreezeCloud,
  };
}

/**
 * Records study activity for today, incrementing streak once per calendar day.
 */
export function recordStudyActivity(
  input: StreakStateInput,
  now = Date.now()
): StreakStateInput {
  const evaluated = evaluateStreakOnBoot(input, now);
  const todayKey = localDateKey(now);

  if (evaluated.lastStudyDate === todayKey) {
    return {
      streakCount: Math.max(1, evaluated.streakCount),
      lastStudyDate: todayKey,
      freezeDaysRemaining: evaluated.freezeDaysRemaining,
      lastFreezeResetWeek: evaluated.lastFreezeResetWeek,
    };
  }

  return {
    streakCount: evaluated.streakCount + 1,
    lastStudyDate: todayKey,
    freezeDaysRemaining: evaluated.freezeDaysRemaining,
    lastFreezeResetWeek: evaluated.lastFreezeResetWeek,
  };
}
