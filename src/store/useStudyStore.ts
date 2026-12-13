import { asc, desc, eq, gte } from 'drizzle-orm';
import { create } from 'zustand';
import { db, initializeDatabase } from '../db/client';
import {
  companionState,
  progressLogs,
  ProgressLogRow,
  reminderSchedules,
  sanctuaryUnlocks,
  subtasks,
  tasks,
  wellnessSettings,
} from '../db/schema';
import {
  rescheduleAllNotifications,
  SchedulableRule,
} from '../services/notifications/scheduler';
import { syncWidgetSnapshot } from '../services/widgets/syncWidgets';
import { ThemeMode } from '../theme/tokens';
import {
  CompanionAccessory,
  CompanionMood,
  CompanionSpecies,
  evaluateMilestoneRewards,
  getCurrencyName,
  POMODORO_CURRENCY_REWARD,
  SanctuaryBackdrop,
  ShopCatalogItem,
  TreeStyle,
  WELLNESS_CURRENCY_REWARD,
} from '../utils/rewards';
import {
  evaluateStreakOnBoot,
  isoWeekKey,
  localDateKey,
  recordStudyActivity,
} from '../utils/streak';
import {
  computeRollupProgress,
  EncouragementMessage,
  getEncouragementForProgress,
} from '../utils/vividProgress';

export interface SubtaskItem {
  id: string;
  taskId: string;
  title: string;
  startAt: number;
  deadlineAt: number;
  progress: number;
  awardedMilestoneMask: number;
  weight: number;
  sortOrder: number;
  isCompleted: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  subjectTag: string | null;
  startAt: number;
  deadlineAt: number;
  activeDays: number;
  remindersPerDay: number;
  progress: number;
  awardedMilestoneMask: number;
  autoRollup: boolean;
  isCompleted: boolean;
  subtasks: SubtaskItem[];
}

export interface ToastNotice extends EncouragementMessage {
  id: string;
  progress: number;
  currencyEarned?: number;
}

export interface WellnessPreferences {
  wellnessEnabled: boolean;
  wellnessIntervalMinutes: number;
  studyWindowStartMinutes: number;
  studyWindowEndMinutes: number;
  pomodoroFocusMinutes: number;
  pomodoroBreakMinutes: number;
}

export interface CompanionData {
  species: CompanionSpecies;
  name: string;
  mood: CompanionMood;
  currencyBalance: number;
  lifetimeCurrencyEarned: number;
  equippedAccessory: CompanionAccessory;
  equippedTreeStyle: TreeStyle;
  equippedBackdrop: SanctuaryBackdrop;
  lastSpeech: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  subjectTag?: string;
  activeDays: number;
  remindersPerDay: number;
  scheduleMode: 'evenly_spaced' | 'custom_times';
  customTimes?: string[];
  windowStartMinutes: number;
  windowEndMinutes: number;
  autoRollup?: boolean;
  subtaskTitles: string[];
}

interface StudyState {
  isHydrated: boolean;
  themeMode: ThemeMode;
  tasks: TaskItem[];
  recentLogs: ProgressLogRow[];
  streakCount: number;
  lastStudyDate: string | null;
  freezeDaysRemaining: number;
  lastFreezeResetWeek: string | null;
  wellness: WellnessPreferences;
  companion: CompanionData;
  unlockedItemKeys: string[];
  activeToast: ToastNotice | null;

  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  createTask: (input: CreateTaskInput) => Promise<string>;
  deleteTask: (taskId: string) => Promise<void>;
  addSubtask: (taskId: string, title: string, deadlineAt: number) => Promise<void>;
  rebalanceTask: (taskId: string) => Promise<number>;
  updateSubtaskProgress: (
    taskId: string,
    subtaskId: string,
    newProgress: number,
    commitToDb?: boolean,
    source?: 'slider' | 'quick_button' | 'pomodoro'
  ) => Promise<void>;
  updateTaskProgress: (
    taskId: string,
    newProgress: number,
    commitToDb?: boolean,
    source?: 'slider' | 'quick_button' | 'pomodoro'
  ) => Promise<void>;
  logPomodoroSession: (taskId: string | null, subtaskId: string | null) => Promise<void>;
  claimWellnessBreak: (promptTitle: string) => Promise<void>;
  setCompanionMood: (mood: CompanionMood, speech?: string) => void;
  setCompanionSpecies: (species: CompanionSpecies, name?: string) => Promise<void>;
  purchaseOrEquipUnlock: (item: ShopCatalogItem) => Promise<{ ok: boolean; reason?: string }>;
  updateWellnessPreferences: (patch: Partial<WellnessPreferences>) => Promise<void>;
  syncSchedulesAndWidgets: () => Promise<void>;
  dismissToast: () => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_UNLOCKED_KEYS = [
  'none',
  'starlight-banyan',
  'aurora-glade',
];

async function seedDemoDataIfEmpty(): Promise<void> {
  const existing = await db.select().from(tasks).limit(1);
  if (existing.length > 0) return;

  const now = Date.now();
  const demoTasks = [
    {
      id: 'task_organic_chem',
      title: 'Organic Chemistry: Carbonyl Mechanisms',
      description: 'Read chapter 14 notes and finish synthesis practice sets.',
      subjectTag: 'Chemistry',
      startAt: now - 2 * DAY_MS,
      deadlineAt: now + 2 * DAY_MS,
      activeDays: 4,
      remindersPerDay: 3,
      progress: 63,
      awardedMilestoneMask: 3,
      autoRollup: true,
      isCompleted: false,
      completedAt: null,
      createdAt: now - 2 * DAY_MS,
      updatedAt: now,
    },
    {
      id: 'task_linear_algebra',
      title: 'Linear Algebra: Eigenvalues & Diagonalization',
      description: 'Review lecture proofs and solve 12 problem set exercises.',
      subjectTag: 'Mathematics',
      startAt: now - 1.5 * DAY_MS,
      deadlineAt: now + 5 * HOUR_MS,
      activeDays: 2,
      remindersPerDay: 2,
      progress: 40,
      awardedMilestoneMask: 1,
      autoRollup: true,
      isCompleted: false,
      completedAt: null,
      createdAt: now - 1.5 * DAY_MS,
      updatedAt: now,
    },
    {
      id: 'task_literature_essay',
      title: 'Modern Poetry Seminar Reflection',
      description: 'Outline three stanzas and polish closing thesis.',
      subjectTag: 'Literature',
      startAt: now - 6 * HOUR_MS,
      deadlineAt: now + 3 * DAY_MS,
      activeDays: 3,
      remindersPerDay: 1,
      progress: 80,
      awardedMilestoneMask: 7,
      autoRollup: true,
      isCompleted: false,
      completedAt: null,
      createdAt: now - 6 * HOUR_MS,
      updatedAt: now,
    },
  ];

  const demoSubtasks = [
    {
      id: 'sub_chem_1',
      taskId: 'task_organic_chem',
      title: 'Annotate nucleophilic addition flashcards',
      startAt: now - 2 * DAY_MS,
      deadlineAt: now + 18 * HOUR_MS,
      progress: 100,
      awardedMilestoneMask: 15,
      weight: 1,
      sortOrder: 0,
      isCompleted: true,
      completedAt: now - 4 * HOUR_MS,
      createdAt: now - 2 * DAY_MS,
      updatedAt: now - 4 * HOUR_MS,
    },
    {
      id: 'sub_chem_2',
      taskId: 'task_organic_chem',
      title: 'Solve Grignard synthesis problems (1-10)',
      startAt: now - DAY_MS,
      deadlineAt: now + DAY_MS,
      progress: 60,
      awardedMilestoneMask: 3,
      weight: 1,
      sortOrder: 1,
      isCompleted: false,
      completedAt: null,
      createdAt: now - DAY_MS,
      updatedAt: now,
    },
    {
      id: 'sub_chem_3',
      taskId: 'task_organic_chem',
      title: 'Summarize Wittig & Aldol condensation edge cases',
      startAt: now - DAY_MS,
      deadlineAt: now + 2 * DAY_MS,
      progress: 30,
      awardedMilestoneMask: 1,
      weight: 1,
      sortOrder: 2,
      isCompleted: false,
      completedAt: null,
      createdAt: now - DAY_MS,
      updatedAt: now,
    },
    {
      id: 'sub_la_1',
      taskId: 'task_linear_algebra',
      title: 'Prove characteristic polynomial properties',
      startAt: now - 1.5 * DAY_MS,
      deadlineAt: now + 3 * HOUR_MS,
      progress: 55,
      awardedMilestoneMask: 3,
      weight: 1,
      sortOrder: 0,
      isCompleted: false,
      completedAt: null,
      createdAt: now - 1.5 * DAY_MS,
      updatedAt: now,
    },
    {
      id: 'sub_la_2',
      taskId: 'task_linear_algebra',
      title: 'Complete diagonalization matrix drills',
      startAt: now - DAY_MS,
      deadlineAt: now + 5 * HOUR_MS,
      progress: 25,
      awardedMilestoneMask: 1,
      weight: 1,
      sortOrder: 1,
      isCompleted: false,
      completedAt: null,
      createdAt: now - DAY_MS,
      updatedAt: now,
    },
    {
      id: 'sub_lit_1',
      taskId: 'task_literature_essay',
      title: 'Draft close-reading notes',
      startAt: now - 6 * HOUR_MS,
      deadlineAt: now + 2 * DAY_MS,
      progress: 80,
      awardedMilestoneMask: 7,
      weight: 1,
      sortOrder: 0,
      isCompleted: false,
      completedAt: null,
      createdAt: now - 6 * HOUR_MS,
      updatedAt: now,
    },
  ];

  await db.insert(tasks).values(demoTasks);
  await db.insert(subtasks).values(demoSubtasks);

  await db.insert(reminderSchedules).values(
    demoTasks.map((t) => ({
      id: `sched_${t.id}`,
      taskId: t.id,
      subtaskId: null,
      mode: 'evenly_spaced' as const,
      windowStartMinutes: 540,
      windowEndMinutes: 1260,
      customTimesJson: null,
      notificationIdsJson: '[]',
      isActive: true,
      updatedAt: now,
    }))
  );

  const sampleOffsets = [0, 1, 2, 4, 5, 7, 9];
  await db.insert(progressLogs).values(
    sampleOffsets.map((offset, idx) => {
      const ts = now - offset * DAY_MS;
      return {
        id: `seed_log_${idx}`,
        taskId: 'task_organic_chem',
        subtaskId: 'sub_chem_1',
        previousProgress: idx * 10,
        newProgress: Math.min(100, idx * 10 + 15),
        delta: 15,
        source: 'slider' as const,
        loggedDate: localDateKey(ts),
        createdAt: ts,
      };
    })
  );
}

async function fetchRecentLogs(): Promise<ProgressLogRow[]> {
  const cutoff = Date.now() - 40 * DAY_MS;
  return db
    .select()
    .from(progressLogs)
    .where(gte(progressLogs.createdAt, cutoff))
    .orderBy(desc(progressLogs.createdAt));
}

export const useStudyStore = create<StudyState>((set, get) => ({
  isHydrated: false,
  themeMode: 'dark-dreamy',
  tasks: [],
  recentLogs: [],
  streakCount: 4,
  lastStudyDate: null,
  freezeDaysRemaining: 1,
  lastFreezeResetWeek: null,
  wellness: {
    wellnessEnabled: true,
    wellnessIntervalMinutes: 45,
    studyWindowStartMinutes: 540,
    studyWindowEndMinutes: 1260,
    pomodoroFocusMinutes: 25,
    pomodoroBreakMinutes: 5,
  },
  companion: {
    species: 'moon-fox',
    name: 'Lumi',
    mood: 'idle',
    currencyBalance: 45,
    lifetimeCurrencyEarned: 45,
    equippedAccessory: 'none',
    equippedTreeStyle: 'starlight-banyan',
    equippedBackdrop: 'aurora-glade',
    lastSpeech: 'Ready whenever you are—let us grow one gentle branch today.',
  },
  unlockedItemKeys: DEFAULT_UNLOCKED_KEYS,
  activeToast: null,

  hydrate: async () => {
    initializeDatabase();

    const now = Date.now();
    const settingsRows = await db
      .select()
      .from(wellnessSettings)
      .where(eq(wellnessSettings.id, 'default'))
      .limit(1);

    let activeSettings = settingsRows[0];
    if (!activeSettings) {
      await db.insert(wellnessSettings).values({
        id: 'default',
        themeMode: 'dark-dreamy',
        wellnessEnabled: true,
        wellnessIntervalMinutes: 45,
        studyWindowStartMinutes: 540,
        studyWindowEndMinutes: 1260,
        pomodoroFocusMinutes: 25,
        pomodoroBreakMinutes: 5,
        streakCount: 4,
        lastStudyDate: localDateKey(now),
        freezeDaysRemaining: 1,
        lastFreezeResetWeek: isoWeekKey(now),
        updatedAt: now,
      });
      const reloaded = await db
        .select()
        .from(wellnessSettings)
        .where(eq(wellnessSettings.id, 'default'))
        .limit(1);
      activeSettings = reloaded[0];
    }

    const companionRows = await db
      .select()
      .from(companionState)
      .where(eq(companionState.id, 'default'))
      .limit(1);

    let activeCompanion = companionRows[0];
    if (!activeCompanion) {
      await db.insert(companionState).values({
        id: 'default',
        species: 'moon-fox',
        name: 'Lumi',
        mood: 'idle',
        currencyBalance: 45,
        lifetimeCurrencyEarned: 45,
        equippedAccessory: 'none',
        equippedTreeStyle: 'starlight-banyan',
        equippedBackdrop: 'aurora-glade',
        lastSpeech: 'Ready whenever you are—let us grow one gentle branch today.',
        updatedAt: now,
      });
      const reloadedComp = await db
        .select()
        .from(companionState)
        .where(eq(companionState.id, 'default'))
        .limit(1);
      activeCompanion = reloadedComp[0];
    }

    await seedDemoDataIfEmpty();

    const evaluatedStreak = evaluateStreakOnBoot(
      {
        streakCount: activeSettings.streakCount,
        lastStudyDate: activeSettings.lastStudyDate,
        freezeDaysRemaining: activeSettings.freezeDaysRemaining,
        lastFreezeResetWeek: activeSettings.lastFreezeResetWeek,
      },
      now
    );

    if (
      evaluatedStreak.streakCount !== activeSettings.streakCount ||
      evaluatedStreak.freezeDaysRemaining !== activeSettings.freezeDaysRemaining ||
      evaluatedStreak.lastStudyDate !== activeSettings.lastStudyDate ||
      evaluatedStreak.lastFreezeResetWeek !== activeSettings.lastFreezeResetWeek
    ) {
      await db
        .update(wellnessSettings)
        .set({
          streakCount: evaluatedStreak.streakCount,
          lastStudyDate: evaluatedStreak.lastStudyDate,
          freezeDaysRemaining: evaluatedStreak.freezeDaysRemaining,
          lastFreezeResetWeek: evaluatedStreak.lastFreezeResetWeek,
          updatedAt: now,
        })
        .where(eq(wellnessSettings.id, 'default'));
    }

    const [taskRows, subtaskRows, logs, unlockRows] = await Promise.all([
      db.select().from(tasks).orderBy(asc(tasks.deadlineAt)),
      db
        .select()
        .from(subtasks)
        .orderBy(asc(subtasks.sortOrder), asc(subtasks.deadlineAt)),
      fetchRecentLogs(),
      db.select().from(sanctuaryUnlocks),
    ]);

    const subtasksByTask = new Map<string, SubtaskItem[]>();
    for (const s of subtaskRows) {
      const list = subtasksByTask.get(s.taskId) ?? [];
      list.push({
        id: s.id,
        taskId: s.taskId,
        title: s.title,
        startAt: s.startAt,
        deadlineAt: s.deadlineAt,
        progress: s.progress,
        awardedMilestoneMask: s.awardedMilestoneMask,
        weight: s.weight,
        sortOrder: s.sortOrder,
        isCompleted: s.isCompleted,
      });
      subtasksByTask.set(s.taskId, list);
    }

    const hydratedTasks: TaskItem[] = taskRows.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      subjectTag: t.subjectTag,
      startAt: t.startAt,
      deadlineAt: t.deadlineAt,
      activeDays: t.activeDays,
      remindersPerDay: t.remindersPerDay,
      progress: t.progress,
      awardedMilestoneMask: t.awardedMilestoneMask,
      autoRollup: t.autoRollup,
      isCompleted: t.isCompleted,
      subtasks: subtasksByTask.get(t.id) ?? [],
    }));

    const hasOverdue = hydratedTasks.some(
      (t) => !t.isCompleted && t.progress < 100 && t.deadlineAt < now
    );

    const unlockedSet = new Set<string>([
      ...DEFAULT_UNLOCKED_KEYS,
      ...unlockRows.map((u) => u.itemKey),
    ]);

    set({
      isHydrated: true,
      themeMode: activeSettings.themeMode,
      tasks: hydratedTasks,
      recentLogs: logs,
      streakCount: evaluatedStreak.streakCount,
      lastStudyDate: evaluatedStreak.lastStudyDate,
      freezeDaysRemaining: evaluatedStreak.freezeDaysRemaining,
      lastFreezeResetWeek: evaluatedStreak.lastFreezeResetWeek,
      wellness: {
        wellnessEnabled: activeSettings.wellnessEnabled,
        wellnessIntervalMinutes: activeSettings.wellnessIntervalMinutes,
        studyWindowStartMinutes: activeSettings.studyWindowStartMinutes,
        studyWindowEndMinutes: activeSettings.studyWindowEndMinutes,
        pomodoroFocusMinutes: activeSettings.pomodoroFocusMinutes,
        pomodoroBreakMinutes: activeSettings.pomodoroBreakMinutes,
      },
      companion: {
        species: activeCompanion.species,
        name: activeCompanion.name,
        mood: hasOverdue ? 'resting' : 'idle',
        currencyBalance: activeCompanion.currencyBalance,
        lifetimeCurrencyEarned: activeCompanion.lifetimeCurrencyEarned,
        equippedAccessory: activeCompanion.equippedAccessory,
        equippedTreeStyle: activeCompanion.equippedTreeStyle,
        equippedBackdrop: activeCompanion.equippedBackdrop,
        lastSpeech: hasOverdue
          ? 'Taking a gentle nap—whenever you are ready, we can rebalance calmly.'
          : activeCompanion.lastSpeech,
      },
      unlockedItemKeys: Array.from(unlockedSet),
      activeToast: evaluatedStreak.usedFreezeCloud
        ? {
            id: makeId('toast'),
            progress: 100,
            headline: 'Rest Cloud Protected Your Streak',
            body: 'We used 1 weekly Rest Cloud for yesterday—welcome back gently.',
            isMilestone: true,
          }
        : null,
    });

    void get().syncSchedulesAndWidgets();
  },

  setThemeMode: (mode) => {
    set({ themeMode: mode });
    void db
      .update(wellnessSettings)
      .set({ themeMode: mode, updatedAt: Date.now() })
      .where(eq(wellnessSettings.id, 'default'));
    const s = get();
    syncWidgetSnapshot(s.tasks, mode, s.streakCount, s.freezeDaysRemaining, s.companion);
  },

  toggleTheme: () => {
    const next: ThemeMode = get().themeMode === 'dark-dreamy' ? 'calm-light' : 'dark-dreamy';
    get().setThemeMode(next);
  },

  createTask: async (input) => {
    const now = Date.now();
    const taskId = makeId('task');
    const activeDays = Math.max(1, Math.round(input.activeDays));
    const deadlineAt = now + activeDays * DAY_MS;

    const cleanSubtasks = input.subtaskTitles
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const newTaskRow = {
      id: taskId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      subjectTag: input.subjectTag?.trim() || null,
      startAt: now,
      deadlineAt,
      activeDays,
      remindersPerDay: Math.max(1, Math.min(8, input.remindersPerDay)),
      progress: 0,
      awardedMilestoneMask: 0,
      autoRollup: input.autoRollup ?? true,
      isCompleted: false,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    const newSubRows = cleanSubtasks.map((title, idx) => {
      const fraction = (idx + 1) / cleanSubtasks.length;
      const subDeadline = Math.round(now + (deadlineAt - now) * fraction);
      return {
        id: makeId('sub'),
        taskId,
        title,
        startAt: now,
        deadlineAt: subDeadline,
        progress: 0,
        awardedMilestoneMask: 0,
        weight: 1,
        sortOrder: idx,
        isCompleted: false,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
    });

    await db.insert(tasks).values(newTaskRow);
    if (newSubRows.length > 0) {
      await db.insert(subtasks).values(newSubRows);
    }

    await db.insert(reminderSchedules).values({
      id: makeId('sched'),
      taskId,
      subtaskId: null,
      mode: input.scheduleMode,
      windowStartMinutes: input.windowStartMinutes,
      windowEndMinutes: input.windowEndMinutes,
      customTimesJson:
        input.scheduleMode === 'custom_times' && input.customTimes
          ? JSON.stringify(input.customTimes)
          : null,
      notificationIdsJson: '[]',
      isActive: true,
      updatedAt: now,
    });

    const createdItem: TaskItem = {
      ...newTaskRow,
      subtasks: newSubRows.map((s) => ({
        id: s.id,
        taskId: s.taskId,
        title: s.title,
        startAt: s.startAt,
        deadlineAt: s.deadlineAt,
        progress: s.progress,
        awardedMilestoneMask: s.awardedMilestoneMask,
        weight: s.weight,
        sortOrder: s.sortOrder,
        isCompleted: s.isCompleted,
      })),
    };

    const speech = `A new branch sprouted for "${newTaskRow.title}"!`;

    set((state) => ({
      tasks: [...state.tasks, createdItem].sort((a, b) => a.deadlineAt - b.deadlineAt),
      companion: {
        ...state.companion,
        mood: 'cheering',
        lastSpeech: speech,
      },
      activeToast: {
        id: makeId('toast'),
        progress: 0,
        headline: 'New Branch Sprouted',
        body: `${activeDays}-day cadence with ${newTaskRow.remindersPerDay} gentle check-ins/day.`,
        isMilestone: false,
      },
    }));

    await get().syncSchedulesAndWidgets();
    return taskId;
  },

  deleteTask: async (taskId) => {
    await db.delete(tasks).where(eq(tasks.id, taskId));
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== taskId),
    }));
    await get().syncSchedulesAndWidgets();
  },

  addSubtask: async (taskId, title, deadlineAt) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;
    const now = Date.now();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const newSub = {
      id: makeId('sub'),
      taskId,
      title: cleanTitle,
      startAt: now,
      deadlineAt,
      progress: 0,
      awardedMilestoneMask: 0,
      weight: 1,
      sortOrder: task.subtasks.length,
      isCompleted: false,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(subtasks).values(newSub);

    const updatedSubtasks = [...task.subtasks, newSub];
    const nextParentProgress = task.autoRollup
      ? computeRollupProgress(updatedSubtasks)
      : task.progress;

    if (task.autoRollup) {
      await db
        .update(tasks)
        .set({
          progress: nextParentProgress,
          isCompleted: nextParentProgress >= 100,
          updatedAt: now,
        })
        .where(eq(tasks.id, taskId));
    }

    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              progress: nextParentProgress,
              isCompleted: nextParentProgress >= 100,
              subtasks: updatedSubtasks,
            }
          : t
      ),
    }));

    await get().syncSchedulesAndWidgets();
  },

  rebalanceTask: async (taskId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return 0;

    const now = Date.now();
    const incomplete = task.subtasks.filter((s) => s.progress < 100);
    if (incomplete.length === 0) return 0;

    const minEnd = now + Math.max(1, incomplete.length) * 12 * HOUR_MS;
    const targetEnd = Math.max(task.deadlineAt, minEnd);

    if (targetEnd > task.deadlineAt) {
      await db
        .update(tasks)
        .set({ deadlineAt: targetEnd, updatedAt: now })
        .where(eq(tasks.id, taskId));
    }

    const updatedSubMap = new Map<string, { startAt: number; deadlineAt: number }>();
    const span = Math.max(4 * HOUR_MS, targetEnd - now);

    for (let i = 0; i < incomplete.length; i += 1) {
      const sub = incomplete[i];
      const fraction = (i + 1) / incomplete.length;
      const newDeadline = Math.round(now + span * fraction);
      updatedSubMap.set(sub.id, { startAt: now, deadlineAt: newDeadline });
      await db
        .update(subtasks)
        .set({ startAt: now, deadlineAt: newDeadline, updatedAt: now })
        .where(eq(subtasks.id, sub.id));
    }

    await db.insert(progressLogs).values({
      id: makeId('log'),
      taskId,
      subtaskId: null,
      previousProgress: task.progress,
      newProgress: task.progress,
      delta: 0,
      source: 'rebalance',
      loggedDate: localDateKey(now),
      createdAt: now,
    });

    const speech = 'All spaced out calmly—zero guilt, fresh energy!';

    set((state) => ({
      tasks: state.tasks
        .map((t) =>
          t.id === taskId
            ? {
                ...t,
                deadlineAt: targetEnd,
                subtasks: t.subtasks.map((s) => {
                  const patch = updatedSubMap.get(s.id);
                  return patch ? { ...s, ...patch } : s;
                }),
              }
            : t
        )
        .sort((a, b) => a.deadlineAt - b.deadlineAt),
      companion: {
        ...state.companion,
        mood: 'idle',
        lastSpeech: speech,
      },
      activeToast: {
        id: makeId('toast'),
        progress: task.progress,
        headline: 'Schedule Rebalanced Gently',
        body: `Spread ${incomplete.length} remaining step${incomplete.length > 1 ? 's' : ''} evenly—zero guilt, fresh pace.`,
        isMilestone: true,
      },
    }));

    await get().syncSchedulesAndWidgets();
    return incomplete.length;
  },

  updateSubtaskProgress: async (
    taskId,
    subtaskId,
    rawProgress,
    commitToDb = true,
    source = 'slider'
  ) => {
    const nextProgress = Math.min(100, Math.max(0, Math.round(rawProgress)));
    const currentTask = get().tasks.find((t) => t.id === taskId);
    const currentSubtask = currentTask?.subtasks.find((s) => s.id === subtaskId);
    if (!currentTask || !currentSubtask) return;

    const previousSubProgress = currentSubtask.progress;
    const rewardEval = commitToDb
      ? evaluateMilestoneRewards(currentSubtask.awardedMilestoneMask, nextProgress)
      : { newlyAwardedPoints: 0, nextMask: currentSubtask.awardedMilestoneMask, crossedMilestones: [] };

    const updatedSubtasks = currentTask.subtasks.map((s) =>
      s.id === subtaskId
        ? {
            ...s,
            progress: nextProgress,
            isCompleted: nextProgress >= 100,
            awardedMilestoneMask: rewardEval.nextMask,
          }
        : s
    );

    const nextParentProgress = currentTask.autoRollup
      ? computeRollupProgress(updatedSubtasks)
      : currentTask.progress;

    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              progress: nextParentProgress,
              isCompleted: nextParentProgress >= 100,
              subtasks: updatedSubtasks,
            }
          : t
      ),
    }));

    if (!commitToDb) return;

    const now = Date.now();
    await db
      .update(subtasks)
      .set({
        progress: nextProgress,
        awardedMilestoneMask: rewardEval.nextMask,
        isCompleted: nextProgress >= 100,
        completedAt: nextProgress >= 100 ? now : null,
        updatedAt: now,
      })
      .where(eq(subtasks.id, subtaskId));

    if (currentTask.autoRollup) {
      await db
        .update(tasks)
        .set({
          progress: nextParentProgress,
          isCompleted: nextParentProgress >= 100,
          completedAt: nextParentProgress >= 100 ? now : null,
          updatedAt: now,
        })
        .where(eq(tasks.id, taskId));
    }

    if (nextProgress !== previousSubProgress) {
      const logEntry: ProgressLogRow = {
        id: makeId('log'),
        taskId,
        subtaskId,
        previousProgress: previousSubProgress,
        newProgress: nextProgress,
        delta: nextProgress - previousSubProgress,
        source,
        loggedDate: localDateKey(now),
        createdAt: now,
      };
      await db.insert(progressLogs).values(logEntry);

      const state = get();
      let updatedStreak = {
        streakCount: state.streakCount,
        lastStudyDate: state.lastStudyDate,
        freezeDaysRemaining: state.freezeDaysRemaining,
        lastFreezeResetWeek: state.lastFreezeResetWeek,
      };

      if (nextProgress > previousSubProgress) {
        updatedStreak = recordStudyActivity(updatedStreak, now);
        await db
          .update(wellnessSettings)
          .set({
            streakCount: updatedStreak.streakCount,
            lastStudyDate: updatedStreak.lastStudyDate,
            freezeDaysRemaining: updatedStreak.freezeDaysRemaining,
            lastFreezeResetWeek: updatedStreak.lastFreezeResetWeek,
            updatedAt: now,
          })
          .where(eq(wellnessSettings.id, 'default'));
      }

      const nextBalance = state.companion.currencyBalance + rewardEval.newlyAwardedPoints;
      const nextLifetime =
        state.companion.lifetimeCurrencyEarned + rewardEval.newlyAwardedPoints;

      const msg =
        nextProgress > previousSubProgress
          ? getEncouragementForProgress(nextProgress, currentSubtask.title, state.themeMode)
          : null;

      const nextMood: CompanionMood =
        nextProgress > previousSubProgress ? 'cheering' : state.companion.mood;
      const nextSpeech = msg ? msg.body : state.companion.lastSpeech;

      if (rewardEval.newlyAwardedPoints > 0 || msg) {
        await db
          .update(companionState)
          .set({
            currencyBalance: nextBalance,
            lifetimeCurrencyEarned: nextLifetime,
            mood: nextMood,
            lastSpeech: nextSpeech,
            updatedAt: now,
          })
          .where(eq(companionState.id, 'default'));
      }

      set((prev) => ({
        ...updatedStreak,
        recentLogs: [logEntry, ...prev.recentLogs],
        companion: {
          ...prev.companion,
          currencyBalance: nextBalance,
          lifetimeCurrencyEarned: nextLifetime,
          mood: nextMood,
          lastSpeech: nextSpeech,
        },
        activeToast: msg
          ? {
              id: makeId('toast'),
              progress: nextProgress,
              currencyEarned: rewardEval.newlyAwardedPoints || undefined,
              ...msg,
            }
          : prev.activeToast,
      }));

      await get().syncSchedulesAndWidgets();
    }
  },

  updateTaskProgress: async (taskId, rawProgress, commitToDb = true, source = 'slider') => {
    const nextProgress = Math.min(100, Math.max(0, Math.round(rawProgress)));
    const currentTask = get().tasks.find((t) => t.id === taskId);
    if (!currentTask) return;

    const previousProgress = currentTask.progress;
    const rewardEval = commitToDb
      ? evaluateMilestoneRewards(currentTask.awardedMilestoneMask, nextProgress)
      : { newlyAwardedPoints: 0, nextMask: currentTask.awardedMilestoneMask, crossedMilestones: [] };

    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              progress: nextProgress,
              awardedMilestoneMask: rewardEval.nextMask,
              isCompleted: nextProgress >= 100,
            }
          : t
      ),
    }));

    if (!commitToDb) return;

    const now = Date.now();
    await db
      .update(tasks)
      .set({
        progress: nextProgress,
        awardedMilestoneMask: rewardEval.nextMask,
        isCompleted: nextProgress >= 100,
        completedAt: nextProgress >= 100 ? now : null,
        updatedAt: now,
      })
      .where(eq(tasks.id, taskId));

    if (nextProgress !== previousProgress) {
      const logEntry: ProgressLogRow = {
        id: makeId('log'),
        taskId,
        subtaskId: null,
        previousProgress,
        newProgress: nextProgress,
        delta: nextProgress - previousProgress,
        source,
        loggedDate: localDateKey(now),
        createdAt: now,
      };
      await db.insert(progressLogs).values(logEntry);

      const state = get();
      let updatedStreak = {
        streakCount: state.streakCount,
        lastStudyDate: state.lastStudyDate,
        freezeDaysRemaining: state.freezeDaysRemaining,
        lastFreezeResetWeek: state.lastFreezeResetWeek,
      };

      if (nextProgress > previousProgress) {
        updatedStreak = recordStudyActivity(updatedStreak, now);
        await db
          .update(wellnessSettings)
          .set({
            streakCount: updatedStreak.streakCount,
            lastStudyDate: updatedStreak.lastStudyDate,
            freezeDaysRemaining: updatedStreak.freezeDaysRemaining,
            lastFreezeResetWeek: updatedStreak.lastFreezeResetWeek,
            updatedAt: now,
          })
          .where(eq(wellnessSettings.id, 'default'));
      }

      const nextBalance = state.companion.currencyBalance + rewardEval.newlyAwardedPoints;
      const nextLifetime =
        state.companion.lifetimeCurrencyEarned + rewardEval.newlyAwardedPoints;

      const msg =
        nextProgress > previousProgress
          ? getEncouragementForProgress(nextProgress, currentTask.title, state.themeMode)
          : null;

      const nextMood: CompanionMood =
        nextProgress > previousProgress ? 'cheering' : state.companion.mood;
      const nextSpeech = msg ? msg.body : state.companion.lastSpeech;

      if (rewardEval.newlyAwardedPoints > 0 || msg) {
        await db
          .update(companionState)
          .set({
            currencyBalance: nextBalance,
            lifetimeCurrencyEarned: nextLifetime,
            mood: nextMood,
            lastSpeech: nextSpeech,
            updatedAt: now,
          })
          .where(eq(companionState.id, 'default'));
      }

      set((prev) => ({
        ...updatedStreak,
        recentLogs: [logEntry, ...prev.recentLogs],
        companion: {
          ...prev.companion,
          currencyBalance: nextBalance,
          lifetimeCurrencyEarned: nextLifetime,
          mood: nextMood,
          lastSpeech: nextSpeech,
        },
        activeToast: msg
          ? {
              id: makeId('toast'),
              progress: nextProgress,
              currencyEarned: rewardEval.newlyAwardedPoints || undefined,
              ...msg,
            }
          : prev.activeToast,
      }));

      await get().syncSchedulesAndWidgets();
    }
  },

  logPomodoroSession: async (taskId, subtaskId) => {
    const now = Date.now();
    const state = get();
    const bonus = POMODORO_CURRENCY_REWARD;

    // Award Pomodoro currency boost directly first
    const boostedBalance = state.companion.currencyBalance + bonus;
    const boostedLifetime = state.companion.lifetimeCurrencyEarned + bonus;

    await db
      .update(companionState)
      .set({
        currencyBalance: boostedBalance,
        lifetimeCurrencyEarned: boostedLifetime,
        mood: 'cheering',
        lastSpeech: 'Lovely focus session! You earned extra light for our sanctuary.',
        updatedAt: now,
      })
      .where(eq(companionState.id, 'default'));

    set((prev) => ({
      companion: {
        ...prev.companion,
        currencyBalance: boostedBalance,
        lifetimeCurrencyEarned: boostedLifetime,
        mood: 'cheering',
        lastSpeech: 'Lovely focus session! You earned extra light for our sanctuary.',
      },
    }));

    if (taskId && subtaskId) {
      const t = get().tasks.find((item) => item.id === taskId);
      const s = t?.subtasks.find((sub) => sub.id === subtaskId);
      if (s) {
        await get().updateSubtaskProgress(
          taskId,
          subtaskId,
          Math.min(100, s.progress + 15),
          true,
          'pomodoro'
        );
        return;
      }
    }

    if (taskId) {
      const t = get().tasks.find((item) => item.id === taskId);
      if (t) {
        await get().updateTaskProgress(
          taskId,
          Math.min(100, t.progress + 15),
          true,
          'pomodoro'
        );
        return;
      }
    }

    const updatedStreak = recordStudyActivity(
      {
        streakCount: get().streakCount,
        lastStudyDate: get().lastStudyDate,
        freezeDaysRemaining: get().freezeDaysRemaining,
        lastFreezeResetWeek: get().lastFreezeResetWeek,
      },
      now
    );

    await db
      .update(wellnessSettings)
      .set({ ...updatedStreak, updatedAt: now })
      .where(eq(wellnessSettings.id, 'default'));

    set({
      ...updatedStreak,
      activeToast: {
        id: makeId('toast'),
        progress: 100,
        currencyEarned: bonus,
        headline: 'Serene Focus Complete',
        body: 'Wonderful calm focus—take a sip of water and stretch your shoulders.',
        isMilestone: true,
      },
    });
  },

  claimWellnessBreak: async (promptTitle) => {
    const now = Date.now();
    const state = get();
    const nextBalance = state.companion.currencyBalance + WELLNESS_CURRENCY_REWARD;
    const nextLifetime =
      state.companion.lifetimeCurrencyEarned + WELLNESS_CURRENCY_REWARD;
    const currencyName = getCurrencyName(state.themeMode);
    const speech = `Thanks for caring for yourself! +${WELLNESS_CURRENCY_REWARD} ${currencyName}.`;

    await db
      .update(companionState)
      .set({
        currencyBalance: nextBalance,
        lifetimeCurrencyEarned: nextLifetime,
        mood: 'cheering',
        lastSpeech: speech,
        updatedAt: now,
      })
      .where(eq(companionState.id, 'default'));

    set((prev) => ({
      companion: {
        ...prev.companion,
        currencyBalance: nextBalance,
        lifetimeCurrencyEarned: nextLifetime,
        mood: 'cheering',
        lastSpeech: speech,
      },
      activeToast: {
        id: makeId('toast'),
        progress: 100,
        currencyEarned: WELLNESS_CURRENCY_REWARD,
        headline: promptTitle,
        body: `Gentle self-care rewarded with +${WELLNESS_CURRENCY_REWARD} ${currencyName}!`,
        isMilestone: true,
      },
    }));
  },

  setCompanionMood: (mood, speech) => {
    set((state) => ({
      companion: {
        ...state.companion,
        mood,
        lastSpeech: speech ?? state.companion.lastSpeech,
      },
    }));
  },

  setCompanionSpecies: async (species, name) => {
    const now = Date.now();
    const nextName = name?.trim() || get().companion.name;
    const speech = `Hi! I'm ${nextName}—let's tend your study tree together.`;

    await db
      .update(companionState)
      .set({
        species,
        name: nextName,
        mood: 'cheering',
        lastSpeech: speech,
        updatedAt: now,
      })
      .where(eq(companionState.id, 'default'));

    set((state) => ({
      companion: {
        ...state.companion,
        species,
        name: nextName,
        mood: 'cheering',
        lastSpeech: speech,
      },
    }));

    const s = get();
    syncWidgetSnapshot(s.tasks, s.themeMode, s.streakCount, s.freezeDaysRemaining, s.companion);
  },

  purchaseOrEquipUnlock: async (item) => {
    const state = get();
    const alreadyUnlocked = state.unlockedItemKeys.includes(item.itemKey) || item.cost === 0;
    const now = Date.now();

    let nextBalance = state.companion.currencyBalance;
    let nextUnlocked = state.unlockedItemKeys;

    if (!alreadyUnlocked) {
      if (state.companion.currencyBalance < item.cost) {
        return { ok: false, reason: 'Not enough currency yet—keep blooming!' };
      }
      nextBalance -= item.cost;
      nextUnlocked = [...state.unlockedItemKeys, item.itemKey];

      await db.insert(sanctuaryUnlocks).values({
        id: item.id,
        category: item.category,
        itemKey: item.itemKey,
        displayName: item.displayName,
        cost: item.cost,
        unlockedAt: now,
      });
    }

    const companionPatch: Partial<CompanionData> = {
      currencyBalance: nextBalance,
      mood: 'cheering',
      lastSpeech: `Ooh, ${item.displayName} feels so cozy!`,
    };

    if (item.category === 'accessory') {
      companionPatch.equippedAccessory = item.itemKey as CompanionAccessory;
    } else if (item.category === 'tree_style') {
      companionPatch.equippedTreeStyle = item.itemKey as TreeStyle;
    } else if (item.category === 'backdrop') {
      companionPatch.equippedBackdrop = item.itemKey as SanctuaryBackdrop;
    }

    await db
      .update(companionState)
      .set({
        currencyBalance: nextBalance,
        equippedAccessory:
          companionPatch.equippedAccessory ?? state.companion.equippedAccessory,
        equippedTreeStyle:
          companionPatch.equippedTreeStyle ?? state.companion.equippedTreeStyle,
        equippedBackdrop:
          companionPatch.equippedBackdrop ?? state.companion.equippedBackdrop,
        mood: 'cheering',
        lastSpeech: companionPatch.lastSpeech,
        updatedAt: now,
      })
      .where(eq(companionState.id, 'default'));

    set((prev) => ({
      unlockedItemKeys: nextUnlocked,
      companion: {
        ...prev.companion,
        ...companionPatch,
      },
    }));

    return { ok: true };
  },

  updateWellnessPreferences: async (patch) => {
    const next = { ...get().wellness, ...patch };
    set({ wellness: next });
    await db
      .update(wellnessSettings)
      .set({
        ...next,
        updatedAt: Date.now(),
      })
      .where(eq(wellnessSettings.id, 'default'));
    await get().syncSchedulesAndWidgets();
  },

  syncSchedulesAndWidgets: async () => {
    const state = get();
    syncWidgetSnapshot(
      state.tasks,
      state.themeMode,
      state.streakCount,
      state.freezeDaysRemaining,
      state.companion
    );

    const scheduleRows = await db.select().from(reminderSchedules);
    const rulesByTaskId = new Map<string, SchedulableRule>();
    for (const row of scheduleRows) {
      rulesByTaskId.set(row.taskId, {
        taskId: row.taskId,
        mode: row.mode,
        windowStartMinutes: row.windowStartMinutes,
        windowEndMinutes: row.windowEndMinutes,
        customTimesJson: row.customTimesJson,
        isActive: row.isActive,
      });
    }

    await rescheduleAllNotifications(state.tasks, rulesByTaskId, state.wellness);
  },

  dismissToast: () => set({ activeToast: null }),
}));
