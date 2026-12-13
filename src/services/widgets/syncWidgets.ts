import { Platform } from 'react-native';
import { ThemeMode } from '../../theme/tokens';
import { StudyWidget } from '../../widgets/StudyWidget';
import {
  buildWidgetProps,
  WidgetCompanionSummary,
  WidgetSourceTask,
} from '../../widgets/widgetTypes';

export function syncWidgetSnapshot(
  tasks: WidgetSourceTask[],
  themeMode: ThemeMode,
  streakCount: number,
  freezeDaysRemaining: number,
  companion?: WidgetCompanionSummary
): void {
  if (Platform.OS === 'web') return;
  try {
    const props = buildWidgetProps(
      tasks,
      themeMode,
      streakCount,
      freezeDaysRemaining,
      companion
    );
    StudyWidget.updateSnapshot(props);
  } catch {
    // Gracefully ignore when running inside Expo Go before native prebuild.
  }
}
