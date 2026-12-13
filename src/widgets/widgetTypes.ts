import { THEMES, ThemeMode, UrgencyTier } from '../theme/tokens';
import {
  COMPANION_SPECIES_INFO,
  CompanionMood,
  CompanionSpecies,
} from '../utils/rewards';
import { evaluateVividProgress } from '../utils/vividProgress';

export interface StudyWidgetItem {
  id: string;
  taskId: string;
  title: string;
  dueLabel: string;
  progress: number;
  tier: UrgencyTier;
  fillColor: string;
  badgeTextColor: string;
  deepLinkUrl: string;
  isSubtask: boolean;
}

export interface StudyWidgetProps {
  themeMode: ThemeMode;
  themeName: string;
  backgroundColor: string;
  surfaceColor: string;
  textPrimary: string;
  textSecondary: string;
  accentColor: string;
  trackColor: string;
  streakCount: number;
  freezeDaysRemaining: number;
  companionEmoji: string;
  companionName: string;
  companionStatus: string;
  items: StudyWidgetItem[];
  updatedAt: number;
}

export interface WidgetSourceTask {
  id: string;
  title: string;
  startAt: number;
  deadlineAt: number;
  progress: number;
  isCompleted: boolean;
  subtasks: Array<{
    id: string;
    taskId: string;
    title: string;
    startAt: number;
    deadlineAt: number;
    progress: number;
    isCompleted: boolean;
  }>;
}

export interface WidgetCompanionSummary {
  species: CompanionSpecies;
  name: string;
  mood: CompanionMood;
  lastSpeech: string;
}

export function buildWidgetProps(
  tasks: WidgetSourceTask[],
  themeMode: ThemeMode,
  streakCount: number,
  freezeDaysRemaining: number,
  companion?: WidgetCompanionSummary,
  now = Date.now()
): StudyWidgetProps {
  const theme = THEMES[themeMode];
  const candidates: Array<{ item: StudyWidgetItem; deadlineAt: number }> = [];

  for (const task of tasks) {
    if (task.isCompleted || task.progress >= 100) continue;

    if (task.subtasks.length > 0) {
      for (const sub of task.subtasks) {
        if (sub.isCompleted || sub.progress >= 100) continue;
        const vivid = evaluateVividProgress(
          { progress: sub.progress, startAt: sub.startAt, deadlineAt: sub.deadlineAt, now },
          themeMode
        );
        candidates.push({
          deadlineAt: sub.deadlineAt,
          item: {
            id: sub.id,
            taskId: task.id,
            title: sub.title,
            dueLabel: vivid.dueLabel,
            progress: vivid.progress,
            tier: vivid.tier,
            fillColor: vivid.tokens.fill,
            badgeTextColor: vivid.tokens.text,
            deepLinkUrl: `moonleaf://task/${task.id}`,
            isSubtask: true,
          },
        });
      }
    } else {
      const vivid = evaluateVividProgress(
        { progress: task.progress, startAt: task.startAt, deadlineAt: task.deadlineAt, now },
        themeMode
      );
      candidates.push({
        deadlineAt: task.deadlineAt,
        item: {
          id: task.id,
          taskId: task.id,
          title: task.title,
          dueLabel: vivid.dueLabel,
          progress: vivid.progress,
          tier: vivid.tier,
          fillColor: vivid.tokens.fill,
          badgeTextColor: vivid.tokens.text,
          deepLinkUrl: `moonleaf://task/${task.id}`,
          isSubtask: false,
        },
      });
    }
  }

  candidates.sort((a, b) => a.deadlineAt - b.deadlineAt);

  const speciesInfo = COMPANION_SPECIES_INFO[companion?.species ?? 'moon-fox'];

  return {
    themeMode,
    themeName: theme.name,
    backgroundColor: theme.colors.background,
    surfaceColor: theme.colors.surface,
    textPrimary: theme.colors.textPrimary,
    textSecondary: theme.colors.textSecondary,
    accentColor: theme.colors.accentPrimary,
    trackColor: theme.colors.trackBg,
    streakCount,
    freezeDaysRemaining,
    companionEmoji: speciesInfo.emoji,
    companionName: companion?.name ?? 'Lumi',
    companionStatus:
      companion?.lastSpeech ?? 'One gentle step lights up your tree.',
    items: candidates.slice(0, 5).map((entry) => entry.item),
    updatedAt: now,
  };
}
