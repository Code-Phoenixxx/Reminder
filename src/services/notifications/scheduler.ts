import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ROLLING_WINDOW_MS = 48 * HOUR_MS;
const MAX_TOTAL_NOTIFICATIONS = 56; // Safely below iOS 64 pending local notification limit

export const WELLNESS_PROMPTS: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: 'Hydration Pause',
    body: 'Stay hydrated—take a gentle sip of water.',
  },
  {
    title: 'Soft Eye Reset',
    body: 'Rest your eyes on something far away for 20 seconds.',
  },
  {
    title: 'Shoulder Drop',
    body: 'Unclench your jaw, drop your shoulders, and take one slow breath.',
  },
  {
    title: 'Posture Check',
    body: 'Roll your wrists and stretch your spine—your mind works best at ease.',
  },
];

export interface SchedulableTask {
  id: string;
  title: string;
  startAt: number;
  deadlineAt: number;
  activeDays: number;
  remindersPerDay: number;
  progress: number;
  isCompleted: boolean;
}

export interface SchedulableRule {
  taskId: string;
  mode: 'evenly_spaced' | 'custom_times';
  windowStartMinutes: number;
  windowEndMinutes: number;
  customTimesJson: string | null;
  isActive: boolean;
}

export interface WellnessConfig {
  wellnessEnabled: boolean;
  wellnessIntervalMinutes: number;
  studyWindowStartMinutes: number;
  studyWindowEndMinutes: number;
}

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  handlerConfigured = true;
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('study-reminders', {
      name: 'Study Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
    await Notifications.setNotificationChannelAsync('wellness-nudges', {
      name: 'Cozy Wellness Nudges',
      importance: Notifications.AndroidImportance.LOW,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

function parseCustomTimes(customTimesJson: string | null): number[] {
  if (!customTimesJson) return [];
  try {
    const parsed = JSON.parse(customTimesJson) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (typeof item !== 'string') return null;
        const [hh, mm] = item.split(':').map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
        return Math.min(1439, Math.max(0, hh * 60 + mm));
      })
      .filter((v): v is number => v !== null);
  } catch {
    return [];
  }
}

/**
 * Pure calculator producing future trigger timestamps (epoch ms) within the
 * rolling 48-hour horizon for a single multi-day task.
 */
export function computeUpcomingTriggerTimestamps(
  task: SchedulableTask,
  rule: SchedulableRule | undefined,
  now = Date.now()
): number[] {
  if (task.isCompleted || task.progress >= 100) return [];
  if (rule && !rule.isActive) return [];

  const horizonEnd = Math.min(task.deadlineAt, now + ROLLING_WINDOW_MS);
  if (horizonEnd <= now + 60_000) return [];

  const winStart = rule?.windowStartMinutes ?? 540; // 09:00
  const winEnd = Math.max(winStart + 60, rule?.windowEndMinutes ?? 1260); // 21:00
  const countPerDay = Math.max(1, Math.min(8, task.remindersPerDay));
  const customMinutes =
    rule?.mode === 'custom_times' ? parseCustomTimes(rule.customTimesJson) : [];

  const dailyMinuteSlots: number[] =
    customMinutes.length > 0
      ? customMinutes
      : Array.from({ length: countPerDay }, (_, idx) => {
          if (countPerDay === 1) return Math.round((winStart + winEnd) / 2);
          const span = winEnd - winStart;
          return Math.round(winStart + (span * idx) / (countPerDay - 1));
        });

  const timestamps: number[] = [];
  const startDay = new Date(Math.max(now, task.startAt));
  startDay.setHours(0, 0, 0, 0);

  for (let dayOffset = 0; dayOffset < 3; dayOffset += 1) {
    const dayBase = new Date(startDay.getTime() + dayOffset * DAY_MS);
    for (const mins of dailyMinuteSlots) {
      const triggerDate = new Date(dayBase.getTime());
      triggerDate.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
      const ts = triggerDate.getTime();
      if (ts > now + 60_000 && ts <= horizonEnd) {
        timestamps.push(ts);
      }
    }
  }

  return timestamps.sort((a, b) => a - b);
}

/**
 * Rebuilds the rolling 48-hour offline notification queue for active study
 * reminders and interleaved wellness nudges.
 */
export async function rescheduleAllNotifications(
  activeTasks: SchedulableTask[],
  rulesByTaskId: Map<string, SchedulableRule>,
  wellness: WellnessConfig,
  now = Date.now()
): Promise<number> {
  if (Platform.OS === 'web') return 0;

  configureNotificationHandler();
  const perms = await Notifications.getPermissionsAsync();
  if (perms.status !== 'granted') return 0;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const scheduledStudyTimestamps: number[] = [];
  let scheduledCount = 0;

  const taskTriggers: Array<{ task: SchedulableTask; ts: number }> = [];
  for (const task of activeTasks) {
    const times = computeUpcomingTriggerTimestamps(task, rulesByTaskId.get(task.id), now);
    for (const ts of times) {
      taskTriggers.push({ task, ts });
    }
  }
  taskTriggers.sort((a, b) => a.ts - b.ts);

  // Reserve up to 44 slots for study reminders so wellness nudges still fit cleanly.
  for (const entry of taskTriggers.slice(0, 44)) {
    const remainingHours = Math.max(1, Math.round((entry.task.deadlineAt - entry.ts) / HOUR_MS));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: entry.task.title,
        body:
          entry.task.progress > 0
            ? `You're at ${entry.task.progress}% (${remainingHours}h left)—ready for a calm step?`
            : `Gentle study nudge (${remainingHours}h remaining). Let's begin softly.`,
        data: { url: `/task/${entry.task.id}` },
        ...(Platform.OS === 'android' ? { channelId: 'study-reminders' } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(entry.ts),
      },
    });
    scheduledStudyTimestamps.push(entry.ts);
    scheduledCount += 1;
  }

  if (wellness.wellnessEnabled && scheduledCount < MAX_TOTAL_NOTIFICATIONS) {
    const intervalMs = Math.max(25, wellness.wellnessIntervalMinutes) * 60_000;
    const collisionBufferMs = 20 * 60_000;
    const winStart = wellness.studyWindowStartMinutes;
    const winEnd = Math.max(winStart + 60, wellness.studyWindowEndMinutes);

    let promptIdx = 0;
    const todayBase = new Date(now);
    todayBase.setHours(0, 0, 0, 0);

    for (let dayOffset = 0; dayOffset < 2 && scheduledCount < MAX_TOTAL_NOTIFICATIONS; dayOffset += 1) {
      const dayTs = todayBase.getTime() + dayOffset * DAY_MS;
      const startTs = dayTs + winStart * 60_000;
      const endTs = dayTs + winEnd * 60_000;

      for (let cursor = startTs + intervalMs; cursor <= endTs; cursor += intervalMs) {
        if (scheduledCount >= MAX_TOTAL_NOTIFICATIONS) break;
        if (cursor <= now + 120_000) continue;

        const collides = scheduledStudyTimestamps.some(
          (t) => Math.abs(t - cursor) < collisionBufferMs
        );
        if (collides) continue;

        const prompt = WELLNESS_PROMPTS[promptIdx % WELLNESS_PROMPTS.length];
        promptIdx += 1;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: prompt.title,
            body: prompt.body,
            data: { url: '/(tabs)/focus' },
            ...(Platform.OS === 'android' ? { channelId: 'wellness-nudges' } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(cursor),
          },
        });
        scheduledCount += 1;
      }
    }
  }

  return scheduledCount;
}
