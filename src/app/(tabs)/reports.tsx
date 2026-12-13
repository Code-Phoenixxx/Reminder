import React, { useMemo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StudyHeatmap } from '../../components/StudyHeatmap';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';
import { localDateKey } from '../../utils/streak';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ReportsScreen() {
  const { theme } = useTheme();
  const tasks = useStudyStore((s) => s.tasks);
  const recentLogs = useStudyStore((s) => s.recentLogs);
  const streakCount = useStudyStore((s) => s.streakCount);
  const freezeDaysRemaining = useStudyStore((s) => s.freezeDaysRemaining);

  const weeklyBars = useMemo(() => {
    const gainsByDate = new Map<string, number>();
    for (const log of recentLogs) {
      if (log.delta > 0) {
        gainsByDate.set(log.loggedDate, (gainsByDate.get(log.loggedDate) ?? 0) + log.delta);
      }
    }

    const now = Date.now();
    const bars: Array<{ label: string; value: number; dateKey: string }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const ts = now - i * DAY_MS;
      const d = new Date(ts);
      const key = localDateKey(ts);
      bars.push({
        label: WEEKDAYS[d.getDay()],
        value: gainsByDate.get(key) ?? 0,
        dateKey: key,
      });
    }

    const maxVal = Math.max(40, ...bars.map((b) => b.value));
    return { bars, maxVal };
  }, [recentLogs]);

  const completedChapters = tasks.filter((t) => t.progress >= 100).length;
  const completedSteps = tasks.reduce(
    (acc, t) => acc + t.subtasks.filter((s) => s.progress >= 100).length,
    0
  );

  return (
    <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 124, paddingTop: 12 }}
          showsVerticalScrollIndicator={false}
        >
          <Text
            style={{
              color: theme.colors.textMuted,
              fontFamily: theme.typography.sansMedium,
              fontSize: 12,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            Study Almanac
          </Text>
          <Text
            className="mt-1"
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 28,
            }}
          >
            Progress & Rhythm
          </Text>

          {/* Summary Metrics */}
          <View className="mt-5 flex-row gap-3">
            <View
              className="flex-1 rounded-3xl p-4"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 12,
                }}
              >
                Current Streak
              </Text>
              <Text
                className="mt-1"
                style={{
                  color: theme.colors.accentPrimary,
                  fontFamily: theme.typography.sansBold,
                  fontSize: 26,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {streakCount}d 🔥
              </Text>
              <Text
                className="mt-1"
                style={{
                  color: theme.colors.textMuted,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 11.5,
                }}
              >
                ☁️ {freezeDaysRemaining} Rest Cloud this week
              </Text>
            </View>

            <View
              className="flex-1 rounded-3xl p-4"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 12,
                }}
              >
                Milestones Reached
              </Text>
              <Text
                className="mt-1"
                style={{
                  color: theme.urgency.onTrack.fill,
                  fontFamily: theme.typography.sansBold,
                  fontSize: 26,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {completedSteps}
              </Text>
              <Text
                className="mt-1"
                style={{
                  color: theme.colors.textMuted,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 11.5,
                }}
              >
                {completedChapters} full chapter{completedChapters === 1 ? '' : 's'} done
              </Text>
            </View>
          </View>

          {/* Weekly Momentum Chart */}
          <View
            className="mt-4 rounded-3xl p-5"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.displayFont,
                  fontSize: 17,
                }}
              >
                7-Day Momentum
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 11.5,
                }}
              >
                Progress gained
              </Text>
            </View>

            <View className="h-36 flex-row items-end justify-between gap-2">
              {weeklyBars.bars.map((bar) => {
                const heightPct = Math.max(8, Math.round((bar.value / weeklyBars.maxVal) * 100));
                return (
                  <View key={bar.dateKey} className="flex-1 items-center gap-1.5">
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 10,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {bar.value > 0 ? `+${bar.value}` : ''}
                    </Text>
                    <View
                      className="w-full overflow-hidden rounded-full"
                      style={{
                        height: 92,
                        justifyContent: 'flex-end',
                        backgroundColor: theme.colors.trackBg,
                      }}
                    >
                      <LinearGradient
                        colors={
                          bar.value > 0
                            ? theme.urgency.onTrack.gradient
                            : [theme.colors.trackBg, theme.colors.trackBg]
                        }
                        style={{
                          height: `${heightPct}%`,
                          borderRadius: 999,
                        }}
                      />
                    </View>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 11,
                      }}
                    >
                      {bar.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Monthly Consistency Heatmap */}
          <View
            className="mt-4 rounded-3xl p-5"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <StudyHeatmap logs={recentLogs} days={35} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
