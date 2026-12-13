import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const tasks = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    subjectTag: text('subject_tag'),
    startAt: integer('start_at', { mode: 'number' }).notNull(),
    deadlineAt: integer('deadline_at', { mode: 'number' }).notNull(),
    activeDays: integer('active_days', { mode: 'number' }).notNull().default(1),
    remindersPerDay: integer('reminders_per_day', { mode: 'number' }).notNull().default(2),
    progress: integer('progress', { mode: 'number' }).notNull().default(0),
    awardedMilestoneMask: integer('awarded_milestone_mask', { mode: 'number' })
      .notNull()
      .default(0),
    autoRollup: integer('auto_rollup', { mode: 'boolean' }).notNull().default(true),
    isCompleted: integer('is_completed', { mode: 'boolean' }).notNull().default(false),
    completedAt: integer('completed_at', { mode: 'number' }),
    createdAt: integer('created_at', { mode: 'number' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'number' }).notNull(),
  },
  (table) => ({
    deadlineIdx: index('idx_tasks_deadline').on(table.deadlineAt),
  })
);

export const subtasks = sqliteTable(
  'subtasks',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    startAt: integer('start_at', { mode: 'number' }).notNull(),
    deadlineAt: integer('deadline_at', { mode: 'number' }).notNull(),
    progress: integer('progress', { mode: 'number' }).notNull().default(0),
    awardedMilestoneMask: integer('awarded_milestone_mask', { mode: 'number' })
      .notNull()
      .default(0),
    weight: real('weight').notNull().default(1.0),
    sortOrder: integer('sort_order', { mode: 'number' }).notNull().default(0),
    isCompleted: integer('is_completed', { mode: 'boolean' }).notNull().default(false),
    completedAt: integer('completed_at', { mode: 'number' }),
    createdAt: integer('created_at', { mode: 'number' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'number' }).notNull(),
  },
  (table) => ({
    taskIdIdx: index('idx_subtasks_task_id').on(table.taskId),
    deadlineIdx: index('idx_subtasks_deadline').on(table.deadlineAt),
  })
);

export const reminderSchedules = sqliteTable(
  'reminder_schedules',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    subtaskId: text('subtask_id').references(() => subtasks.id, { onDelete: 'cascade' }),
    mode: text('mode', { enum: ['evenly_spaced', 'custom_times'] })
      .notNull()
      .default('evenly_spaced'),
    windowStartMinutes: integer('window_start_minutes', { mode: 'number' })
      .notNull()
      .default(540),
    windowEndMinutes: integer('window_end_minutes', { mode: 'number' })
      .notNull()
      .default(1260),
    customTimesJson: text('custom_times_json'),
    notificationIdsJson: text('notification_ids_json').notNull().default('[]'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    updatedAt: integer('updated_at', { mode: 'number' }).notNull(),
  },
  (table) => ({
    taskIdIdx: index('idx_schedules_task_id').on(table.taskId),
  })
);

export const progressLogs = sqliteTable(
  'progress_logs',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    subtaskId: text('subtask_id').references(() => subtasks.id, { onDelete: 'cascade' }),
    previousProgress: integer('previous_progress', { mode: 'number' }).notNull(),
    newProgress: integer('new_progress', { mode: 'number' }).notNull(),
    delta: integer('delta', { mode: 'number' }).notNull(),
    source: text('source', {
      enum: ['slider', 'quick_button', 'pomodoro', 'rollup', 'rebalance'],
    }).notNull(),
    loggedDate: text('logged_date').notNull(),
    createdAt: integer('created_at', { mode: 'number' }).notNull(),
  },
  (table) => ({
    dateIdx: index('idx_progress_logs_date').on(table.loggedDate),
    taskIdx: index('idx_progress_logs_task').on(table.taskId),
  })
);

export const wellnessSettings = sqliteTable('wellness_settings', {
  id: text('id').primaryKey(),
  themeMode: text('theme_mode', { enum: ['dark-dreamy', 'calm-light'] })
    .notNull()
    .default('dark-dreamy'),
  wellnessEnabled: integer('wellness_enabled', { mode: 'boolean' }).notNull().default(true),
  wellnessIntervalMinutes: integer('wellness_interval_minutes', { mode: 'number' })
    .notNull()
    .default(45),
  studyWindowStartMinutes: integer('study_window_start_minutes', { mode: 'number' })
    .notNull()
    .default(540),
  studyWindowEndMinutes: integer('study_window_end_minutes', { mode: 'number' })
    .notNull()
    .default(1260),
  pomodoroFocusMinutes: integer('pomodoro_focus_minutes', { mode: 'number' })
    .notNull()
    .default(25),
  pomodoroBreakMinutes: integer('pomodoro_break_minutes', { mode: 'number' })
    .notNull()
    .default(5),
  streakCount: integer('streak_count', { mode: 'number' }).notNull().default(0),
  lastStudyDate: text('last_study_date'),
  freezeDaysRemaining: integer('freeze_days_remaining', { mode: 'number' }).notNull().default(1),
  lastFreezeResetWeek: text('last_freeze_reset_week'),
  updatedAt: integer('updated_at', { mode: 'number' }).notNull(),
});

export const companionState = sqliteTable('companion_state', {
  id: text('id').primaryKey(),
  species: text('species', { enum: ['moon-fox', 'cloud-owl', 'sprout-cat'] })
    .notNull()
    .default('moon-fox'),
  name: text('name').notNull().default('Lumi'),
  mood: text('mood', { enum: ['idle', 'studying', 'cheering', 'resting'] })
    .notNull()
    .default('idle'),
  currencyBalance: integer('currency_balance', { mode: 'number' }).notNull().default(45),
  lifetimeCurrencyEarned: integer('lifetime_currency_earned', { mode: 'number' })
    .notNull()
    .default(45),
  equippedAccessory: text('equipped_accessory', {
    enum: ['none', 'study-spectacles', 'starlight-scarf', 'leaf-beret'],
  })
    .notNull()
    .default('none'),
  equippedTreeStyle: text('equipped_tree_style', {
    enum: ['starlight-banyan', 'sakura', 'willow'],
  })
    .notNull()
    .default('starlight-banyan'),
  equippedBackdrop: text('equipped_backdrop', {
    enum: ['aurora-glade', 'sunlit-clover', 'lavender-mist'],
  })
    .notNull()
    .default('aurora-glade'),
  lastSpeech: text('last_speech')
    .notNull()
    .default('Ready whenever you are—let us grow one gentle branch today.'),
  updatedAt: integer('updated_at', { mode: 'number' }).notNull(),
});

export const sanctuaryUnlocks = sqliteTable('sanctuary_unlocks', {
  id: text('id').primaryKey(),
  category: text('category', { enum: ['accessory', 'tree_style', 'backdrop'] }).notNull(),
  itemKey: text('item_key').notNull(),
  displayName: text('display_name').notNull(),
  cost: integer('cost', { mode: 'number' }).notNull(),
  unlockedAt: integer('unlocked_at', { mode: 'number' }).notNull(),
});

export type TaskRow = typeof tasks.$inferSelect;
export type NewTaskRow = typeof tasks.$inferInsert;
export type SubtaskRow = typeof subtasks.$inferSelect;
export type NewSubtaskRow = typeof subtasks.$inferInsert;
export type ReminderScheduleRow = typeof reminderSchedules.$inferSelect;
export type ProgressLogRow = typeof progressLogs.$inferSelect;
export type WellnessSettingsRow = typeof wellnessSettings.$inferSelect;
export type CompanionStateRow = typeof companionState.$inferSelect;
export type SanctuaryUnlockRow = typeof sanctuaryUnlocks.$inferSelect;
