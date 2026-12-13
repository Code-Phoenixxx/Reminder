import React, { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import { SubtaskItem, TaskItem, useStudyStore } from '../store/useStudyStore';
import { useTheme } from '../theme/ThemeProvider';
import { evaluateVividProgress } from '../utils/vividProgress';
import { WhimsicalSlider } from './WhimsicalSlider';

interface TaskCardProps {
  task: TaskItem;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const { theme } = useTheme();
  const updateSubtaskProgress = useStudyStore((s) => s.updateSubtaskProgress);
  const updateTaskProgress = useStudyStore((s) => s.updateTaskProgress);
  const [expanded, setExpanded] = useState(true);

  const taskVivid = evaluateVividProgress(
    {
      progress: task.progress,
      startAt: task.startAt,
      deadlineAt: task.deadlineAt,
    },
    theme.mode
  );

  const hasSubtasks = task.subtasks.length > 0;
  const completedSubCount = task.subtasks.filter((s) => s.progress >= 100).length;

  const handleQuickBump = (subtask: SubtaskItem | null, delta: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (subtask) {
      void updateSubtaskProgress(
        task.id,
        subtask.id,
        Math.min(100, subtask.progress + delta),
        true,
        'quick_button'
      );
    } else {
      void updateTaskProgress(
        task.id,
        Math.min(100, task.progress + delta),
        true,
        'quick_button'
      );
    }
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(350)}
      layout={Layout.springify().damping(18)}
      className="mb-4 rounded-3xl p-5"
      style={{
        backgroundColor: theme.colors.surfaceGlass,
        borderWidth: 1,
        borderColor:
          taskVivid.tier === 'critical'
            ? taskVivid.tokens.badgeBorder
            : theme.colors.border,
        shadowColor:
          taskVivid.tier === 'critical'
            ? taskVivid.tokens.fill
            : theme.elevation.cardShadowColor,
        shadowOpacity: theme.elevation.cardShadowOpacity,
        shadowRadius: theme.elevation.cardShadowRadius,
        shadowOffset: { width: 0, height: theme.elevation.cardShadowOffsetY },
        elevation: theme.elevation.cardElevation,
      }}
    >
      {/* Top Meta Row */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          {task.subjectTag ? (
            <View
              className="rounded-full px-3 py-1"
              style={{ backgroundColor: theme.colors.accentSoft }}
            >
              <Text
                style={{
                  color: theme.colors.accentPrimary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 11,
                }}
              >
                {task.subjectTag}
              </Text>
            </View>
          ) : null}

          <View
            className="rounded-full px-2.5 py-1"
            style={{ backgroundColor: theme.colors.surfaceNested }}
          >
            <Text
              style={{
                color: theme.colors.textMuted,
                fontFamily: theme.typography.sansMedium,
                fontSize: 11,
              }}
            >
              {task.remindersPerDay}/day • {task.activeDays}d plan
            </Text>
          </View>
        </View>

        {/* Vivid Urgency & Countdown Pill */}
        <View
          className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
          style={{
            backgroundColor: taskVivid.tokens.badgeBg,
            borderWidth: 1,
            borderColor: taskVivid.tokens.badgeBorder,
          }}
        >
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: taskVivid.tokens.fill,
            }}
          />
          <Text
            style={{
              color: taskVivid.tokens.text,
              fontFamily: theme.typography.sansSemiBold,
              fontSize: 11,
              fontVariant: ['tabular-nums'],
            }}
          >
            {taskVivid.dueLabel}
          </Text>
        </View>
      </View>

      {/* Title & Parent Progress Header */}
      <Pressable
        onPress={() => router.push(`/task/${task.id}`)}
        className="mt-3 flex-row items-start justify-between gap-3"
      >
        <View className="flex-1">
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 19,
              lineHeight: 25,
            }}
          >
            {task.title}
          </Text>
          {task.description ? (
            <Text
              className="mt-1"
              style={{
                color: theme.colors.textSecondary,
                fontFamily: theme.typography.sansRegular,
                fontSize: 13,
                lineHeight: 18,
              }}
            >
              {task.description}
            </Text>
          ) : null}
        </View>

        <View className="items-end">
          <Text
            style={{
              color: taskVivid.tokens.fill,
              fontFamily: theme.typography.sansBold,
              fontSize: 20,
              fontVariant: ['tabular-nums'],
            }}
          >
            {taskVivid.progress}%
          </Text>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontFamily: theme.typography.sansMedium,
              fontSize: 11,
            }}
          >
            {taskVivid.tokens.label}
          </Text>
        </View>
      </Pressable>

      {/* Parent Progress Bar (or Slider if no subtasks / manual mode) */}
      <View className="mt-3">
        {hasSubtasks && task.autoRollup ? (
          <View>
            <View
              className="h-2.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: theme.colors.trackBg }}
            >
              <LinearGradient
                colors={taskVivid.tokens.gradient}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{
                  width: `${taskVivid.progress}%`,
                  height: '100%',
                  borderRadius: 999,
                }}
              />
            </View>
            <View className="mt-2 flex-row items-center justify-between">
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 12,
                }}
              >
                {completedSubCount}/{task.subtasks.length} steps complete • Auto-rollup
              </Text>
              <Pressable onPress={() => setExpanded((prev) => !prev)}>
                <Text
                  style={{
                    color: theme.colors.accentPrimary,
                    fontFamily: theme.typography.sansSemiBold,
                    fontSize: 12,
                  }}
                >
                  {expanded ? 'Hide steps' : 'Show steps'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View>
            <WhimsicalSlider
              value={task.progress}
              urgencyTokens={taskVivid.tokens}
              onChange={(val) => void updateTaskProgress(task.id, val, false)}
              onCommit={(val) => void updateTaskProgress(task.id, val, true, 'slider')}
            />
            <View className="mt-1 flex-row items-center justify-end gap-2">
              {[10, 25].map((inc) => (
                <Pressable
                  key={inc}
                  onPress={() => handleQuickBump(null, inc)}
                  className="rounded-full px-3 py-1"
                  style={{
                    backgroundColor: theme.colors.surfaceNested,
                    borderWidth: 1,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 11,
                    }}
                  >
                    +{inc}%
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Expandable Subtasks */}
      {hasSubtasks && expanded ? (
        <View className="mt-3.5 gap-2.5">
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
                className="rounded-2xl px-3.5 py-3"
                style={{
                  backgroundColor: theme.colors.surfaceNested,
                  borderWidth: 1,
                  borderColor: theme.colors.borderSubtle,
                }}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text
                    className="flex-1"
                    style={{
                      color:
                        sub.progress >= 100
                          ? theme.colors.textMuted
                          : theme.colors.textPrimary,
                      fontFamily: theme.typography.sansMedium,
                      fontSize: 13.5,
                      textDecorationLine: sub.progress >= 100 ? 'line-through' : 'none',
                    }}
                  >
                    {sub.title}
                  </Text>

                  <View className="flex-row items-center gap-2">
                    <Text
                      style={{
                        color: subVivid.tokens.text,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 11,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {subVivid.dueLabel}
                    </Text>
                    <Text
                      style={{
                        color: subVivid.tokens.fill,
                        fontFamily: theme.typography.sansBold,
                        fontSize: 13,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {sub.progress}%
                    </Text>
                  </View>
                </View>

                <WhimsicalSlider
                  value={sub.progress}
                  urgencyTokens={subVivid.tokens}
                  height={8}
                  onChange={(val) => void updateSubtaskProgress(task.id, sub.id, val, false)}
                  onCommit={(val) =>
                    void updateSubtaskProgress(task.id, sub.id, val, true, 'slider')
                  }
                />

                <View className="flex-row items-center justify-between">
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/focus',
                        params: { taskId: task.id, subtaskId: sub.id },
                      })
                    }
                    className="rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: theme.colors.accentSoft,
                    }}
                  >
                    <Text
                      style={{
                        color: theme.colors.accentPrimary,
                        fontFamily: theme.typography.sansSemiBold,
                        fontSize: 11,
                      }}
                    >
                      Focus
                    </Text>
                  </Pressable>

                  <View className="flex-row items-center gap-2">
                    {[10, 25].map((inc) => (
                      <Pressable
                        key={inc}
                        onPress={() => handleQuickBump(sub, inc)}
                        disabled={sub.progress >= 100}
                        className="rounded-full px-2.5 py-1"
                        style={{
                          opacity: sub.progress >= 100 ? 0.45 : 1,
                          backgroundColor: theme.colors.surfaceGlass,
                          borderWidth: 1,
                          borderColor: theme.colors.borderSubtle,
                        }}
                      >
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontFamily: theme.typography.sansSemiBold,
                            fontSize: 11,
                          }}
                        >
                          +{inc}%
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </Animated.View>
  );
};
