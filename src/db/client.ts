import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

const sqlite = openDatabaseSync('moonleaf.db', { enableChangeListener: true });

export const db = drizzle(sqlite, { schema });

let initialized = false;

function ensureColumn(tableName: string, columnName: string, definitionSql: string): void {
  const columns = sqlite.getAllSync<{ name: string }>(`PRAGMA table_info(${tableName});`);
  if (!columns.some((c) => c.name === columnName)) {
    sqlite.execSync(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql};`);
  }
}

/**
 * Ensures relational tables and sanctuary columns exist offline on boot.
 */
export function initializeDatabase(): void {
  if (initialized) return;

  sqlite.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      subject_tag TEXT,
      start_at INTEGER NOT NULL,
      deadline_at INTEGER NOT NULL,
      active_days INTEGER NOT NULL DEFAULT 1,
      reminders_per_day INTEGER NOT NULL DEFAULT 2,
      progress INTEGER NOT NULL DEFAULT 0,
      awarded_milestone_mask INTEGER NOT NULL DEFAULT 0,
      auto_rollup INTEGER NOT NULL DEFAULT 1,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(deadline_at);

    CREATE TABLE IF NOT EXISTS subtasks (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      start_at INTEGER NOT NULL,
      deadline_at INTEGER NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      awarded_milestone_mask INTEGER NOT NULL DEFAULT 0,
      weight REAL NOT NULL DEFAULT 1.0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_subtasks_task_id ON subtasks(task_id);
    CREATE INDEX IF NOT EXISTS idx_subtasks_deadline ON subtasks(deadline_at);

    CREATE TABLE IF NOT EXISTS reminder_schedules (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      subtask_id TEXT REFERENCES subtasks(id) ON DELETE CASCADE,
      mode TEXT NOT NULL DEFAULT 'evenly_spaced',
      window_start_minutes INTEGER NOT NULL DEFAULT 540,
      window_end_minutes INTEGER NOT NULL DEFAULT 1260,
      custom_times_json TEXT,
      notification_ids_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_schedules_task_id ON reminder_schedules(task_id);

    CREATE TABLE IF NOT EXISTS progress_logs (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      subtask_id TEXT REFERENCES subtasks(id) ON DELETE CASCADE,
      previous_progress INTEGER NOT NULL,
      new_progress INTEGER NOT NULL,
      delta INTEGER NOT NULL,
      source TEXT NOT NULL,
      logged_date TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_progress_logs_date ON progress_logs(logged_date);
    CREATE INDEX IF NOT EXISTS idx_progress_logs_task ON progress_logs(task_id);

    CREATE TABLE IF NOT EXISTS wellness_settings (
      id TEXT PRIMARY KEY NOT NULL,
      theme_mode TEXT NOT NULL DEFAULT 'dark-dreamy',
      wellness_enabled INTEGER NOT NULL DEFAULT 1,
      wellness_interval_minutes INTEGER NOT NULL DEFAULT 45,
      study_window_start_minutes INTEGER NOT NULL DEFAULT 540,
      study_window_end_minutes INTEGER NOT NULL DEFAULT 1260,
      pomodoro_focus_minutes INTEGER NOT NULL DEFAULT 25,
      pomodoro_break_minutes INTEGER NOT NULL DEFAULT 5,
      streak_count INTEGER NOT NULL DEFAULT 0,
      last_study_date TEXT,
      freeze_days_remaining INTEGER NOT NULL DEFAULT 1,
      last_freeze_reset_week TEXT,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS companion_state (
      id TEXT PRIMARY KEY NOT NULL,
      species TEXT NOT NULL DEFAULT 'moon-fox',
      name TEXT NOT NULL DEFAULT 'Lumi',
      mood TEXT NOT NULL DEFAULT 'idle',
      currency_balance INTEGER NOT NULL DEFAULT 45,
      lifetime_currency_earned INTEGER NOT NULL DEFAULT 45,
      equipped_accessory TEXT NOT NULL DEFAULT 'none',
      equipped_tree_style TEXT NOT NULL DEFAULT 'starlight-banyan',
      equipped_backdrop TEXT NOT NULL DEFAULT 'aurora-glade',
      last_speech TEXT NOT NULL DEFAULT 'Ready whenever you are—let us grow one gentle branch today.',
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sanctuary_unlocks (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT NOT NULL,
      item_key TEXT NOT NULL,
      display_name TEXT NOT NULL,
      cost INTEGER NOT NULL,
      unlocked_at INTEGER NOT NULL
    );
  `);

  ensureColumn('tasks', 'awarded_milestone_mask', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('subtasks', 'awarded_milestone_mask', 'INTEGER NOT NULL DEFAULT 0');

  initialized = true;
}
