import React, { useMemo } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EncouragementBanner } from '../../components/EncouragementBanner';
import { LivingProgressTree } from '../../components/LivingProgressTree';
import { TaskCard } from '../../components/TaskCard';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';
import { evaluateVividProgress } from '../../utils/vividProgress';

export default function DashboardScreen() {
  const { theme, toggleTheme } = useTheme();
  const tasks = useStudyStore((s) => s.tasks);
  const companion = useStudyStore((s) => s.companion);
  const streakCount = useStudyStore((s) => s.streakCount);
  const freezeDaysRemaining = useStudyStore((s) => s.freezeDaysRemaining);
  const activeToast = useStudyStore((s) => s.activeToast);
  const dismissToast = useStudyStore((s) => s.dismissToast);

  const summary = useMemo(() => {
    if (tasks.length === 0) {
      return { avgProgress: 0, urgentCount: 0, activeCount: 0 };
    }
    let progressSum = 0;
    let urgentCount = 0;

    for (const task of tasks) {
      progressSum += task.progress;
      const evalResult = evaluateVividProgress(
        {
          progress: task.progress,
          startAt: task.startAt,
          deadlineAt: task.deadlineAt,
        },
        theme.mode
      );
      if (evalResult.tier === 'critical') urgentCount += 1;
    }

    return {
      avgProgress: Math.round(progressSum / tasks.length),
      urgentCount,
      activeCount: tasks.filter((t) => !t.isCompleted).length,
    };
  }, [tasks, theme.mode]);

  const handleThemeSwitch = () => {
    void Haptics.selectionAsync();
    toggleTheme();
  };

  return (
    <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
      <EncouragementBanner toast={activeToast} onDismiss={dismissToast} />

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 124, paddingTop: 12 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View className="mb-5">
              {/* Top Greeting & Theme Toggle */}
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontFamily: theme.typography.sansMedium,
                      fontSize: 12,
                      letterSpacing: 0.6,
                      textTransform: 'uppercase',
                    }}
                  >
                    {theme.name}
                  </Text>
                  <Text
                    className="mt-1"
                    style={{
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.displayFont,
                      fontSize: 28,
                      lineHeight: 34,
                    }}
                  >
                    Today&apos;s Study Glow
                  </Text>
                </View>

                <Pressable
                  onPress={handleThemeSwitch}
                  className="flex-row items-center gap-1.5 rounded-full px-3.5 py-2"
                  style={{
                    backgroundColor: theme.colors.surfaceGlass,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                  }}
                >
                  <Text style={{ fontSize: 14 }}>{theme.isDark ? '☀️' : '🌙'}</Text>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 12,
                    }}
                  >
                    {theme.isDark ? 'Meadow' : 'Starlight'}
                  </Text>
                </Pressable>
              </View>

              {/* Streak & Rest Cloud Pill + Overview Card */}
              <View
                className="mb-4 mt-4 rounded-3xl p-4"
                style={{
                  backgroundColor: theme.colors.surfaceGlass,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  shadowColor: theme.elevation.cardShadowColor,
                  shadowOpacity: theme.elevation.cardShadowOpacity,
                  shadowRadius: theme.elevation.cardShadowRadius,
                  shadowOffset: { width: 0, height: theme.elevation.cardShadowOffsetY },
                  elevation: theme.elevation.cardElevation,
                }}
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 12.5,
                      }}
                    >
                      Overall Momentum
                    </Text>
                    <Text
                      className="mt-0.5"
                      style={{
                        color: theme.colors.textPrimary,
                        fontFamily: theme.typography.sansBold,
                        fontSize: 24,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {summary.avgProgress}%
                    </Text>
                  </View>

                  <View className="items-end gap-1.5">
                    <View
                      className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
                      style={{ backgroundColor: theme.colors.accentSoft }}
                    >
                      <Text style={{ fontSize: 12 }}>🔥</Text>
                      <Text
                        style={{
                          color: theme.colors.accentPrimary,
                          fontFamily: theme.typography.sansSemiBold,
                          fontSize: 12,
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {streakCount}d streak
                      </Text>
                    </View>

                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 11.5,
                      }}
                    >
                      ☁️ {freezeDaysRemaining} Rest Cloud ready
                    </Text>
                  </View>
                </View>

                <View
                  className="mt-3 flex-row items-center justify-between rounded-2xl px-3.5 py-2.5"
                  style={{ backgroundColor: theme.colors.surfaceNested }}
                >
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontFamily: theme.typography.sansMedium,
                      fontSize: 12.5,
                    }}
                  >
                    {summary.activeCount} active chapters
                  </Text>
                  <Text
                    style={{
                      color:
                        summary.urgentCount > 0
                          ? theme.urgency.critical.text
                          : theme.urgency.onTrack.text,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 12.5,
                    }}
                  >
                    {summary.urgentCount > 0
                      ? `${summary.urgentCount} needing warm focus`
                      : 'All chapters on a calm pace'}
                  </Text>
                </View>
              </View>

              {/* Living Progress Tree & Study Companion */}
              <LivingProgressTree tasks={tasks} companion={companion} />
            </View>
          }
          ListEmptyComponent={
            <View
              className="items-center rounded-3xl p-8"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text style={{ fontSize: 28 }}>{theme.isDark ? '🌙' : '🌱'}</Text>
              <Text
                className="mt-3 text-center"
                style={{
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.displayFont,
                  fontSize: 19,
                }}
              >
                Your desk is peaceful and clear
              </Text>
              <Text
                className="mt-1.5 text-center"
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansRegular,
                  fontSize: 13.5,
                }}
              >
                Tap &ldquo;New Study Plan&rdquo; below to plant your next multi-day goal.
              </Text>
            </View>
          }
          renderItem={({ item }) => <TaskCard task={item} />}
        />

        {/* Floating Add Plan Button */}
        <Pressable
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/modal/new-task');
          }}
          className="absolute bottom-28 right-5 flex-row items-center gap-2 rounded-full px-5 py-3.5"
          style={{
            backgroundColor: theme.colors.accentPrimary,
            shadowColor: theme.colors.accentPrimary,
            shadowOpacity: theme.isDark ? 0.45 : 0.28,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <Plus size={18} color={theme.isDark ? '#0B0D1E' : '#FFFDF9'} strokeWidth={2.5} />
          <Text
            style={{
              color: theme.isDark ? '#0B0D1E' : '#FFFDF9',
              fontFamily: theme.typography.sansBold,
              fontSize: 13.5,
            }}
          >
            New Study Plan
          </Text>
        </Pressable>
      </SafeAreaView>
    </LinearGradient>
  );
}
