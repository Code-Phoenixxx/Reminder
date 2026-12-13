import React, { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Plus, X } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';

const SUBJECT_PRESETS = [
  'Mathematics',
  'Chemistry',
  'Biology',
  'Literature',
  'Computer Science',
  'History',
];

const DAY_PRESETS = [1, 3, 5, 7, 14];
const REMINDER_COUNTS = [1, 2, 3, 4, 5];

export default function NewTaskModal() {
  const { theme } = useTheme();
  const createTask = useStudyStore((s) => s.createTask);
  const wellness = useStudyStore((s) => s.wellness);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectTag, setSubjectTag] = useState('Mathematics');
  const [activeDays, setActiveDays] = useState(4);
  const [remindersPerDay, setRemindersPerDay] = useState(2);
  const [scheduleMode, setScheduleMode] = useState<'evenly_spaced' | 'custom_times'>(
    'evenly_spaced'
  );
  const [customTimesInput, setCustomTimesInput] = useState('09:30, 14:30, 19:30');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtaskTitles, setSubtaskTitles] = useState<string[]>([
    'Skim core concepts & key terms',
    'Practice core problem set',
  ]);
  const [submitting, setSubmitting] = useState(false);

  const handleAddSubtaskDraft = () => {
    const clean = subtaskDraft.trim();
    if (!clean) return;
    void Haptics.selectionAsync();
    setSubtaskTitles((prev) => [...prev, clean]);
    setSubtaskDraft('');
  };

  const handleSave = async () => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const parsedCustomTimes = customTimesInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{1,2}:\d{2}$/.test(s));

    await createTask({
      title,
      description,
      subjectTag,
      activeDays,
      remindersPerDay:
        scheduleMode === 'custom_times' && parsedCustomTimes.length > 0
          ? parsedCustomTimes.length
          : remindersPerDay,
      scheduleMode,
      customTimes: parsedCustomTimes,
      windowStartMinutes: wellness.studyWindowStartMinutes,
      windowEndMinutes: wellness.studyWindowEndMinutes,
      autoRollup: true,
      subtaskTitles,
    });

    router.back();
  };

  return (
    <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Modal Header */}
          <View className="flex-row items-center justify-between px-5 py-3">
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.displayFont,
                fontSize: 22,
              }}
            >
              Plant a Study Plan
            </Text>
            <Pressable
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <X size={18} color={theme.colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Title & Notes */}
            <View
              className="mt-2 rounded-3xl p-4"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 12,
                }}
              >
                Chapter or Goal Title
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Cell Respiration & Krebs Cycle"
                placeholderTextColor={theme.colors.textMuted}
                className="mt-1.5 rounded-2xl px-3.5 py-3"
                style={{
                  backgroundColor: theme.colors.surfaceNested,
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 15,
                }}
              />

              <Text
                className="mt-3"
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 12,
                }}
              >
                Cozy Note (optional)
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="One calm focus intention..."
                placeholderTextColor={theme.colors.textMuted}
                className="mt-1.5 rounded-2xl px-3.5 py-2.5"
                style={{
                  backgroundColor: theme.colors.surfaceNested,
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.sansRegular,
                  fontSize: 13.5,
                }}
              />

              <Text
                className="mt-3"
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 12,
                }}
              >
                Subject
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {SUBJECT_PRESETS.map((subj) => {
                  const active = subjectTag === subj;
                  return (
                    <Pressable
                      key={subj}
                      onPress={() => setSubjectTag(subj)}
                      className="rounded-full px-3 py-1.5"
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
                        style={{
                          color: active
                            ? theme.colors.accentPrimary
                            : theme.colors.textSecondary,
                          fontFamily: theme.typography.sansSemiBold,
                          fontSize: 12,
                        }}
                      >
                        {subj}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Multi-Day Cadence & Reminders/Day */}
            <View
              className="mt-4 rounded-3xl p-4"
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
                  fontSize: 17,
                }}
              >
                Multi-Day Cadence
              </Text>

              <Text
                className="mt-2.5"
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 12.5,
                }}
              >
                Active Study Days: {activeDays} day{activeDays === 1 ? '' : 's'}
              </Text>
              <View className="mt-2 flex-row gap-2">
                {DAY_PRESETS.map((d) => {
                  const active = activeDays === d;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => setActiveDays(d)}
                      className="flex-1 items-center rounded-full py-2"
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
                        style={{
                          color: active
                            ? theme.colors.accentPrimary
                            : theme.colors.textSecondary,
                          fontFamily: theme.typography.sansSemiBold,
                          fontSize: 12.5,
                        }}
                      >
                        {d}d
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text
                className="mt-4"
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 12.5,
                }}
              >
                Reminders per Day
              </Text>
              <View className="mt-2 flex-row gap-2">
                {REMINDER_COUNTS.map((c) => {
                  const active = remindersPerDay === c && scheduleMode === 'evenly_spaced';
                  return (
                    <Pressable
                      key={c}
                      onPress={() => {
                        setScheduleMode('evenly_spaced');
                        setRemindersPerDay(c);
                      }}
                      className="flex-1 items-center rounded-full py-2"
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
                        style={{
                          color: active
                            ? theme.colors.accentPrimary
                            : theme.colors.textSecondary,
                          fontFamily: theme.typography.sansSemiBold,
                          fontSize: 12.5,
                        }}
                      >
                        {c}/day
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Schedule Mode Toggle */}
              <View className="mt-4 flex-row gap-2">
                {(
                  [
                    { id: 'evenly_spaced', label: 'Evenly Spaced' },
                    { id: 'custom_times', label: 'Custom Times' },
                  ] as const
                ).map((m) => {
                  const active = scheduleMode === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => setScheduleMode(m.id)}
                      className="flex-1 items-center rounded-2xl py-2.5"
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
                        style={{
                          color: active
                            ? theme.colors.accentPrimary
                            : theme.colors.textSecondary,
                          fontFamily: theme.typography.sansSemiBold,
                          fontSize: 12.5,
                        }}
                      >
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {scheduleMode === 'custom_times' ? (
                <TextInput
                  value={customTimesInput}
                  onChangeText={setCustomTimesInput}
                  placeholder="09:30, 14:30, 19:30"
                  placeholderTextColor={theme.colors.textMuted}
                  className="mt-2.5 rounded-2xl px-3.5 py-2.5"
                  style={{
                    backgroundColor: theme.colors.surfaceNested,
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.sansMedium,
                    fontSize: 13.5,
                  }}
                />
              ) : null}
            </View>

            {/* Subtasks Builder */}
            <View
              className="mt-4 rounded-3xl p-4"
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
                  fontSize: 17,
                }}
              >
                Study Steps (auto-rollup)
              </Text>

              <View className="mt-3 gap-2">
                {subtaskTitles.map((item, idx) => (
                  <View
                    key={`${item}_${idx}`}
                    className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5"
                    style={{ backgroundColor: theme.colors.surfaceNested }}
                  >
                    <Text
                      className="flex-1 pr-2"
                      style={{
                        color: theme.colors.textPrimary,
                        fontFamily: theme.typography.sansMedium,
                        fontSize: 13,
                      }}
                    >
                      {idx + 1}. {item}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setSubtaskTitles((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X size={15} color={theme.colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </View>

              <View className="mt-3 flex-row items-center gap-2">
                <TextInput
                  value={subtaskDraft}
                  onChangeText={setSubtaskDraft}
                  placeholder="Add a step..."
                  placeholderTextColor={theme.colors.textMuted}
                  returnKeyType="done"
                  onSubmitEditing={handleAddSubtaskDraft}
                  className="flex-1 rounded-2xl px-3.5 py-2.5"
                  style={{
                    backgroundColor: theme.colors.surfaceNested,
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.sansRegular,
                    fontSize: 13.5,
                  }}
                />
                <Pressable
                  onPress={handleAddSubtaskDraft}
                  className="h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.colors.accentSoft }}
                >
                  <Plus size={18} color={theme.colors.accentPrimary} />
                </Pressable>
              </View>
            </View>

            {/* Save Button */}
            <Pressable
              onPress={() => void handleSave()}
              disabled={!title.trim() || submitting}
              className="mt-6 items-center rounded-full py-4"
              style={{
                opacity: !title.trim() || submitting ? 0.5 : 1,
                backgroundColor: theme.colors.accentPrimary,
                shadowColor: theme.colors.accentPrimary,
                shadowOpacity: theme.isDark ? 0.45 : 0.25,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
                elevation: 6,
              }}
            >
              <Text
                style={{
                  color: theme.isDark ? '#0B0D1E' : '#FFFDF9',
                  fontFamily: theme.typography.sansBold,
                  fontSize: 15,
                }}
              >
                {submitting ? 'Planting...' : 'Create Multi-Day Study Plan'}
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}
