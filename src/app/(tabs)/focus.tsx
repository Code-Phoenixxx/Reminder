import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { EncouragementBanner } from '../../components/EncouragementBanner';
import { StudyCompanion } from '../../components/StudyCompanion';
import { WELLNESS_PROMPTS } from '../../services/notifications/scheduler';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';
import { getCurrencyGlyph, WELLNESS_CURRENCY_REWARD } from '../../utils/rewards';

export default function FocusScreen() {
  const { theme } = useTheme();
  const params = useLocalSearchParams<{ taskId?: string; subtaskId?: string }>();

  const tasks = useStudyStore((s) => s.tasks);
  const wellness = useStudyStore((s) => s.wellness);
  const companion = useStudyStore((s) => s.companion);
  const setCompanionMood = useStudyStore((s) => s.setCompanionMood);
  const logPomodoroSession = useStudyStore((s) => s.logPomodoroSession);
  const claimWellnessBreak = useStudyStore((s) => s.claimWellnessBreak);
  const activeToast = useStudyStore((s) => s.activeToast);
  const dismissToast = useStudyStore((s) => s.dismissToast);

  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    params.taskId ?? tasks[0]?.id ?? null
  );
  const [selectedSubtaskId, setSelectedSubtaskId] = useState<string | null>(
    params.subtaskId ?? null
  );

  const totalSeconds =
    mode === 'focus'
      ? wellness.pomodoroFocusMinutes * 60
      : wellness.pomodoroBreakMinutes * 60;

  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(false);

  // Sync incoming deep-link params if user taps Focus from a subtask
  useEffect(() => {
    if (params.taskId) setSelectedTaskId(params.taskId);
    if (params.subtaskId) setSelectedSubtaskId(params.subtaskId);
  }, [params.taskId, params.subtaskId]);

  useEffect(() => {
    setSecondsLeft(totalSeconds);
    setIsRunning(false);
  }, [totalSeconds, mode]);

  // Ambient breathing animation + companion Study Mode while running
  const breathScale = useSharedValue(1);
  useEffect(() => {
    if (isRunning) {
      setCompanionMood(
        'studying',
        mode === 'focus'
          ? 'Reading beside your lantern—stay gently focused!'
          : 'Sipping warm tea during your soft break.'
      );
      breathScale.value = withRepeat(
        withSequence(
          withTiming(1.06, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.96, { duration: 4000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    } else {
      breathScale.value = withTiming(1, { duration: 400 });
    }
  }, [isRunning, mode, breathScale, setCompanionMood]);

  const breathStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
  }));

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          if (mode === 'focus') {
            void logPomodoroSession(selectedTaskId, selectedSubtaskId);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, mode, logPomodoroSession, selectedTaskId, selectedSubtaskId]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const selectedSubtask = useMemo(
    () => selectedTask?.subtasks.find((s) => s.id === selectedSubtaskId) ?? null,
    [selectedTask, selectedSubtaskId]
  );

  const minutesStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secondsStr = String(secondsLeft % 60).padStart(2, '0');
  const fraction = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0;

  const ringSize = 232;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - fraction);

  const wellnessTip = useMemo(() => {
    const idx = new Date().getMinutes() % WELLNESS_PROMPTS.length;
    return WELLNESS_PROMPTS[idx];
  }, []);

  return (
    <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
      <EncouragementBanner toast={activeToast} onDismiss={dismissToast} />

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
            Sanctuary Timer
          </Text>
          <Text
            className="mt-1"
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 28,
            }}
          >
            Calm Focus Session
          </Text>

          {/* Mode Toggle */}
          <View
            className="mt-4 flex-row rounded-full p-1"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            {(['focus', 'break'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setMode(tab);
                  }}
                  className="flex-1 items-center rounded-full py-2.5"
                  style={{
                    backgroundColor: active ? theme.colors.accentSoft : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      color: active ? theme.colors.accentPrimary : theme.colors.textSecondary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 13,
                    }}
                  >
                    {tab === 'focus'
                      ? `Focus (${wellness.pomodoroFocusMinutes}m)`
                      : `Soft Break (${wellness.pomodoroBreakMinutes}m)`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Breathing Timer Ring */}
          <View className="my-7 items-center justify-center">
            <Animated.View
              style={[
                {
                  width: ringSize + 20,
                  height: ringSize + 20,
                  borderRadius: (ringSize + 20) / 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.colors.surfaceGlass,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                },
                breathStyle,
              ]}
            >
              <Svg width={ringSize} height={ringSize}>
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={theme.colors.trackBg}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={
                    mode === 'focus'
                      ? theme.colors.accentPrimary
                      : theme.urgency.onTrack.fill
                  }
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  rotation="-90"
                  origin={`${ringSize / 2}, ${ringSize / 2}`}
                  fill="none"
                />
              </Svg>

              <View className="absolute items-center">
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.sansBold,
                    fontSize: 44,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {minutesStr}:{secondsStr}
                </Text>
                <Text
                  className="mt-1 px-6 text-center"
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.displayItalicFont,
                    fontSize: 13.5,
                  }}
                >
                  {selectedSubtask?.title ?? selectedTask?.title ?? 'Free-flow study'}
                </Text>
              </View>
            </Animated.View>
          </View>

          {/* Controls */}
          <View className="flex-row items-center justify-center gap-4">
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setIsRunning(false);
                setSecondsLeft(totalSeconds);
              }}
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <RotateCcw size={18} color={theme.colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setIsRunning((prev) => !prev);
              }}
              className="flex-row items-center gap-2.5 rounded-full px-8 py-4"
              style={{
                backgroundColor: theme.colors.accentPrimary,
                shadowColor: theme.colors.accentPrimary,
                shadowOpacity: theme.isDark ? 0.45 : 0.25,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 6 },
                elevation: 6,
              }}
            >
              {isRunning ? (
                <Pause size={18} color={theme.isDark ? '#0B0D1E' : '#FFFDF9'} />
              ) : (
                <Play size={18} color={theme.isDark ? '#0B0D1E' : '#FFFDF9'} />
              )}
              <Text
                style={{
                  color: theme.isDark ? '#0B0D1E' : '#FFFDF9',
                  fontFamily: theme.typography.sansBold,
                  fontSize: 15,
                }}
              >
                {isRunning ? 'Pause' : 'Begin Gently'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setIsRunning(false);
                setSecondsLeft(totalSeconds);
                if (mode === 'focus') {
                  void logPomodoroSession(selectedTaskId, selectedSubtaskId);
                }
              }}
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
              accessibilityLabel="Complete focus session early"
            >
              <Sparkles size={18} color={theme.colors.accentPrimary} />
            </Pressable>
          </View>

          {/* Task / Subtask Target Selector */}
          <View
            className="mt-7 rounded-3xl p-4"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.displayFont,
                fontSize: 16,
              }}
            >
              Focus Target (+15% on completion)
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-3"
              contentContainerStyle={{ gap: 8 }}
            >
              {tasks.map((task) => {
                const active = task.id === selectedTaskId;
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => {
                      setSelectedTaskId(task.id);
                      setSelectedSubtaskId(task.subtasks[0]?.id ?? null);
                    }}
                    className="rounded-full px-3.5 py-2"
                    style={{
                      backgroundColor: active
                        ? theme.colors.accentSoft
                        : theme.colors.surfaceNested,
                      borderWidth: 1,
                      borderColor: active ? theme.colors.accentPrimary : theme.colors.borderSubtle,
                    }}
                  >
                    <Text
                      style={{
                        color: active ? theme.colors.accentPrimary : theme.colors.textSecondary,
                        fontFamily: theme.typography.sansSemiBold,
                        fontSize: 12,
                      }}
                    >
                      {task.subjectTag ?? task.title.slice(0, 18)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {selectedTask && selectedTask.subtasks.length > 0 ? (
              <View className="mt-3 gap-2">
                {selectedTask.subtasks.map((sub) => {
                  const active = sub.id === selectedSubtaskId;
                  return (
                    <Pressable
                      key={sub.id}
                      onPress={() => setSelectedSubtaskId(sub.id)}
                      className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5"
                      style={{
                        backgroundColor: active
                          ? theme.colors.accentSoft
                          : theme.colors.surfaceNested,
                        borderWidth: 1,
                        borderColor: active
                          ? theme.colors.accentPrimary
                          : theme.colors.borderSubtle,
                      }}
                    >
                      <Text
                        className="flex-1 pr-2"
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textPrimary,
                          fontFamily: theme.typography.sansMedium,
                          fontSize: 12.5,
                        }}
                      >
                        {sub.title}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.accentPrimary,
                          fontFamily: theme.typography.sansBold,
                          fontSize: 12,
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {sub.progress}%
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* Cozy Companion Studying Alongside */}
          <View
            className="mt-6 rounded-3xl px-4 py-3"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <StudyCompanion companion={companion} compact />
          </View>

          {/* Cozy Wellness Micro-Prompt with Reward Action */}
          <View
            className="mt-4 rounded-3xl p-4"
            style={{
              backgroundColor: theme.colors.surfaceNested,
              borderWidth: 1,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1">
                <Text
                  style={{
                    color: theme.colors.accentSecondary,
                    fontFamily: theme.typography.sansSemiBold,
                    fontSize: 11.5,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {wellnessTip.title}
                </Text>
                <Text
                  className="mt-1"
                  style={{
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.displayItalicFont,
                    fontSize: 14,
                  }}
                >
                  {wellnessTip.body}
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  void claimWellnessBreak(wellnessTip.title);
                }}
                className="rounded-full px-3.5 py-2"
                style={{ backgroundColor: theme.colors.accentSoft }}
              >
                <Text
                  style={{
                    color: theme.colors.accentPrimary,
                    fontFamily: theme.typography.sansBold,
                    fontSize: 12,
                  }}
                >
                  Done +{WELLNESS_CURRENCY_REWARD} {getCurrencyGlyph(theme.mode)}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
