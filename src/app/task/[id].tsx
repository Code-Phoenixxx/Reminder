import React, { useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Plus, Sparkles, Timer, Trash2 } from 'lucide-react-native';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EncouragementBanner } from '../../components/EncouragementBanner';
import { WhimsicalSlider } from '../../components/WhimsicalSlider';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';
import { evaluateVividProgress } from '../../utils/vividProgress';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();

  const tasks = useStudyStore((s) => s.tasks);
  const updateSubtaskProgress = useStudyStore((s) => s.updateSubtaskProgress);
  const updateTaskProgress = useStudyStore((s) => s.updateTaskProgress);
  const rebalanceTask = useStudyStore((s) => s.rebalanceTask);
  const addSubtask = useStudyStore((s) => s.addSubtask);
  const deleteTask = useStudyStore((s) => s.deleteTask);
  const activeToast = useStudyStore((s) => s.activeToast);
  const dismissToast = useStudyStore((s) => s.dismissToast);

  const [newStepTitle, setNewStepTitle] = useState('');

  const task = useMemo(() => tasks.find((t) => t.id === id) ?? null, [tasks, id]);

  if (!task) {
    return (
      <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
        <SafeAreaView className="flex-1 items-center justify-center px-6">
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 20,
            }}
          >
            Chapter not found
          </Text>
          <Pressable
            onPress={() => router.replace('/(tabs)')}
            className="mt-4 rounded-full px-5 py-2.5"
            style={{ backgroundColor: theme.colors.accentSoft }}
          >
            <Text
              style={{
                color: theme.colors.accentPrimary,
                fontFamily: theme.typography.sansSemiBold,
                fontSize: 14,
              }}
            >
              Return to Study Desk
            </Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const vivid = evaluateVividProgress(
    { progress: task.progress, startAt: task.startAt, deadlineAt: task.deadlineAt },
    theme.mode
  );

  const needsRebalance = task.subtasks.some((s) => {
    if (s.progress >= 100) return false;
    const subEval = evaluateVividProgress(
      { progress: s.progress, startAt: s.startAt, deadlineAt: s.deadlineAt },
      theme.mode
    );
    return subEval.isOverdue || subEval.tier === 'critical';
  });

  const handleAddStep = async () => {
    const trimmed = newStepTitle.trim();
    if (!trimmed) return;
    void Haptics.selectionAsync();
    const defaultDeadline = Math.max(Date.now() + 6 * 60 * 60 * 1000, task.deadlineAt);
    await addSubtask(task.id, trimmed, defaultDeadline);
    setNewStepTitle('');
  };

  const confirmDelete = () => {
    Alert.alert('Remove Chapter?', `Delete "${task.title}" and its steps?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteTask(task.id).then(() => router.back());
        },
      },
    ]);
  };

  return (
    <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
      <EncouragementBanner toast={activeToast} onDismiss={dismissToast} />

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Top Bar */}
          <View className="flex-row items-center justify-between px-5 py-3">
            <Pressable
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <ArrowLeft size={18} color={theme.colors.textPrimary} />
            </Pressable>

            <Pressable
              onPress={confirmDelete}
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Trash2 size={17} color={theme.urgency.critical.fill} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Header Card */}
            <View
              className="rounded-3xl p-5"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <View className="flex-row items-center justify-between">
                <View
                  className="rounded-full px-3 py-1"
                  style={{ backgroundColor: theme.colors.accentSoft }}
                >
                  <Text
                    style={{
                      color: theme.colors.accentPrimary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 11.5,
                    }}
                  >
                    {task.subjectTag ?? 'Study Chapter'} • {task.remindersPerDay}/day
                  </Text>
                </View>

                <View
                  className="rounded-full px-3 py-1"
                  style={{
                    backgroundColor: vivid.tokens.badgeBg,
                    borderWidth: 1,
                    borderColor: vivid.tokens.badgeBorder,
                  }}
                >
                  <Text
                    style={{
                      color: vivid.tokens.text,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 11.5,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {vivid.dueLabel}
                  </Text>
                </View>
              </View>

              <Text
                className="mt-3"
                style={{
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.displayFont,
                  fontSize: 23,
                  lineHeight: 29,
                }}
              >
                {task.title}
              </Text>

              {task.description ? (
                <Text
                  className="mt-1.5"
                  style={{
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.sansRegular,
                    fontSize: 13.5,
                    lineHeight: 19,
                  }}
                >
                  {task.description}
                </Text>
              ) : null}

              <View className="mt-4">
                <View className="mb-1.5 flex-row items-center justify-between">
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontFamily: theme.typography.sansMedium,
                      fontSize: 12.5,
                    }}
                  >
                    Chapter Completion
                  </Text>
                  <Text
                    style={{
                      color: vivid.tokens.fill,
                      fontFamily: theme.typography.sansBold,
                      fontSize: 18,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {task.progress}%
                  </Text>
                </View>

                {task.subtasks.length === 0 || !task.autoRollup ? (
                  <WhimsicalSlider
                    value={task.progress}
                    urgencyTokens={vivid.tokens}
                    onChange={(v) => void updateTaskProgress(task.id, v, false)}
                    onCommit={(v) => void updateTaskProgress(task.id, v, true, 'slider')}
                  />
                ) : (
                  <View
                    className="h-3 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: theme.colors.trackBg }}
                  >
                    <LinearGradient
                      colors={vivid.tokens.gradient}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={{
                        width: `${task.progress}%`,
                        height: '100%',
                        borderRadius: 999,
                      }}
                    />
                  </View>
                )}
              </View>

              {/* One-Tap Rebalance Action */}
              {task.subtasks.some((s) => s.progress < 100) ? (
                <Pressable
                  onPress={() => {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    void rebalanceTask(task.id);
                  }}
                  className="mt-4 flex-row items-center justify-center gap-2 rounded-2xl py-3"
                  style={{
                    backgroundColor: needsRebalance
                      ? theme.urgency.attention.badgeBg
                      : theme.colors.surfaceNested,
                    borderWidth: 1,
                    borderColor: needsRebalance
                      ? theme.urgency.attention.badgeBorder
                      : theme.colors.borderSubtle,
                  }}
                >
                  <Sparkles
                    size={15}
                    color={
                      needsRebalance
                        ? theme.urgency.attention.fill
                        : theme.colors.accentPrimary
                    }
                  />
                  <Text
                    style={{
                      color: needsRebalance
                        ? theme.urgency.attention.text
                        : theme.colors.textPrimary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 13,
                    }}
                  >
                    One-Tap Rebalance Remaining Steps
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Subtasks Section */}
            <Text
              className="mb-3 mt-6"
              style={{
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.displayFont,
                fontSize: 19,
              }}
            >
              Study Steps ({task.subtasks.length})
            </Text>

            <View className="gap-3">
              {task.subtasks.map((sub) => {
                const subVivid = evaluateVividProgress(
                  {
                    progress: sub.progress,
                    startAt: sub.startAt,
                    deadlineAt: sub.deadlineAt,
                  },
                  theme.mode
                );
                return (
                  <View
                    key={sub.id}
                    className="rounded-3xl p-4"
                    style={{
                      backgroundColor: theme.colors.surfaceGlass,
                      borderWidth: 1,
                      borderColor: theme.colors.border,
                    }}
                  >
                    <View className="flex-row items-start justify-between gap-2">
                      <Text
                        className="flex-1"
                        style={{
                          color: theme.colors.textPrimary,
                          fontFamily: theme.typography.sansSemiBold,
                          fontSize: 14.5,
                        }}
                      >
                        {sub.title}
                      </Text>
                      <Text
                        style={{
                          color: subVivid.tokens.fill,
                          fontFamily: theme.typography.sansBold,
                          fontSize: 15,
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {sub.progress}%
                      </Text>
                    </View>

                    <Text
                      className="mt-1"
                      style={{
                        color: subVivid.tokens.text,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 11.5,
                      }}
                    >
                      {subVivid.dueLabel} • {subVivid.tokens.label}
                    </Text>

                    <View className="mt-1">
                      <WhimsicalSlider
                        value={sub.progress}
                        urgencyTokens={subVivid.tokens}
                        onChange={(v) =>
                          void updateSubtaskProgress(task.id, sub.id, v, false)
                        }
                        onCommit={(v) =>
                          void updateSubtaskProgress(task.id, sub.id, v, true, 'slider')
                        }
                      />
                    </View>

                    <View className="mt-1 flex-row items-center justify-between">
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/(tabs)/focus',
                            params: { taskId: task.id, subtaskId: sub.id },
                          })
                        }
                        className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
                        style={{ backgroundColor: theme.colors.accentSoft }}
                      >
                        <Timer size={13} color={theme.colors.accentPrimary} />
                        <Text
                          style={{
                            color: theme.colors.accentPrimary,
                            fontFamily: theme.typography.sansSemiBold,
                            fontSize: 12,
                          }}
                        >
                          Focus on this step
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          void updateSubtaskProgress(
                            task.id,
                            sub.id,
                            100,
                            true,
                            'quick_button'
                          )
                        }
                        className="rounded-full px-3 py-1.5"
                        style={{ backgroundColor: theme.colors.surfaceNested }}
                      >
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontFamily: theme.typography.sansSemiBold,
                            fontSize: 12,
                          }}
                        >
                          Mark 100%
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Add Subtask Input */}
            <View
              className="mt-4 flex-row items-center gap-2 rounded-3xl p-2 pl-4"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <TextInput
                value={newStepTitle}
                onChangeText={setNewStepTitle}
                placeholder="Add another gentle study step..."
                placeholderTextColor={theme.colors.textMuted}
                returnKeyType="done"
                onSubmitEditing={() => void handleAddStep()}
                style={{
                  flex: 1,
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.sansRegular,
                  fontSize: 14,
                  paddingVertical: 8,
                }}
              />
              <Pressable
                onPress={() => void handleAddStep()}
                className="h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.colors.accentPrimary }}
              >
                <Plus size={18} color={theme.isDark ? '#0B0D1E' : '#FFFDF9'} />
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}
