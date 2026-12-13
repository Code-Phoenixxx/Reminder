import React, { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, RefreshCw, Sparkles } from 'lucide-react-native';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { requestNotificationPermissions } from '../../services/notifications/scheduler';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';

function formatMinuteOfDay(mins: number): string {
  const h = Math.floor(mins / 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${suffix}`;
}

export default function SettingsScreen() {
  const { theme, mode, setThemeMode } = useTheme();
  const wellness = useStudyStore((s) => s.wellness);
  const updateWellnessPreferences = useStudyStore((s) => s.updateWellnessPreferences);
  const syncSchedulesAndWidgets = useStudyStore((s) => s.syncSchedulesAndWidgets);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleEnableNotifications = async () => {
    void Haptics.selectionAsync();
    const granted = await requestNotificationPermissions();
    if (granted) {
      await syncSchedulesAndWidgets();
      setStatusMessage('Offline study & wellness reminders scheduled.');
    } else {
      setStatusMessage('Permission not granted—enable notifications in system settings.');
    }
  };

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
            Sanctuary Preferences
          </Text>
          <Text
            className="mt-1"
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 28,
            }}
          >
            Atmosphere & Care
          </Text>

          {/* Theme Switcher */}
          <View
            className="mt-5 rounded-3xl p-5"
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
              Visual Theme
            </Text>
            <View className="mt-3 flex-row gap-3">
              {(
                [
                  { id: 'dark-dreamy', title: 'Starlight Study', icon: '🌙' },
                  { id: 'calm-light', title: 'Sunlit Meadow', icon: '☀️' },
                ] as const
              ).map((option) => {
                const active = mode === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setThemeMode(option.id);
                    }}
                    className="flex-1 rounded-2xl p-3.5"
                    style={{
                      backgroundColor: active
                        ? theme.colors.accentSoft
                        : theme.colors.surfaceNested,
                      borderWidth: 1.5,
                      borderColor: active
                        ? theme.colors.accentPrimary
                        : theme.colors.borderSubtle,
                    }}
                  >
                    <Text style={{ fontSize: 18 }}>{option.icon}</Text>
                    <Text
                      className="mt-1.5"
                      style={{
                        color: theme.colors.textPrimary,
                        fontFamily: theme.typography.sansSemiBold,
                        fontSize: 13.5,
                      }}
                    >
                      {option.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Wellness Nudges & Study Window */}
          <View
            className="mt-4 rounded-3xl p-5"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.displayFont,
                    fontSize: 17,
                  }}
                >
                  Cozy Wellness Nudges
                </Text>
                <Text
                  className="mt-0.5"
                  style={{
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.sansRegular,
                    fontSize: 12.5,
                  }}
                >
                  Hydration, eye-rest & posture reminders during study hours
                </Text>
              </View>
              <Switch
                value={wellness.wellnessEnabled}
                onValueChange={(val) =>
                  void updateWellnessPreferences({ wellnessEnabled: val })
                }
                trackColor={{
                  false: theme.colors.trackBg,
                  true: theme.colors.accentPrimary,
                }}
              />
            </View>

            <View className="mt-4 flex-row items-center justify-between">
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 13,
                }}
              >
                Nudge Cadence
              </Text>
              <View className="flex-row gap-2">
                {[30, 45, 60].map((mins) => {
                  const active = wellness.wellnessIntervalMinutes === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() =>
                        void updateWellnessPreferences({ wellnessIntervalMinutes: mins })
                      }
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
                        {mins}m
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Study Window */}
            <View
              className="mt-4 rounded-2xl p-3.5"
              style={{ backgroundColor: theme.colors.surfaceNested }}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 12,
                }}
              >
                Active Study Window
              </Text>
              <View className="mt-2 flex-row items-center justify-between">
                <Pressable
                  onPress={() =>
                    void updateWellnessPreferences({
                      studyWindowStartMinutes:
                        ((wellness.studyWindowStartMinutes - 540 + 180) % 360) + 420,
                    })
                  }
                  className="rounded-full px-3 py-1.5"
                  style={{ backgroundColor: theme.colors.surfaceGlass }}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 12.5,
                    }}
                  >
                    Starts {formatMinuteOfDay(wellness.studyWindowStartMinutes)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    void updateWellnessPreferences({
                      studyWindowEndMinutes:
                        wellness.studyWindowEndMinutes >= 1380
                          ? 1140
                          : wellness.studyWindowEndMinutes + 60,
                    })
                  }
                  className="rounded-full px-3 py-1.5"
                  style={{ backgroundColor: theme.colors.surfaceGlass }}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 12.5,
                    }}
                  >
                    Ends {formatMinuteOfDay(wellness.studyWindowEndMinutes)}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Pomodoro Durations */}
          <View
            className="mt-4 rounded-3xl p-5"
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
              Pomodoro Rhythm
            </Text>

            <View className="mt-3 flex-row items-center justify-between">
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.sansMedium,
                  fontSize: 13,
                }}
              >
                Focus Length
              </Text>
              <View className="flex-row gap-2">
                {[20, 25, 40, 50].map((m) => {
                  const active = wellness.pomodoroFocusMinutes === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() =>
                        void updateWellnessPreferences({ pomodoroFocusMinutes: m })
                      }
                      className="rounded-full px-3 py-1.5"
                      style={{
                        backgroundColor: active
                          ? theme.colors.accentSoft
                          : theme.colors.surfaceNested,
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
                        {m}m
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Notifications & Widget Sync */}
          <View className="mt-4 gap-3">
            <Pressable
              onPress={() => void handleEnableNotifications()}
              className="flex-row items-center justify-center gap-2 rounded-3xl py-4"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Bell size={17} color={theme.colors.accentPrimary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 14,
                }}
              >
                Enable & Refresh Offline Reminders
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                void syncSchedulesAndWidgets();
                setStatusMessage('Home screen widget snapshot synced.');
              }}
              className="flex-row items-center justify-center gap-2 rounded-3xl py-4"
              style={{
                backgroundColor: theme.colors.surfaceGlass,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <RefreshCw size={17} color={theme.colors.accentSecondary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 14,
                }}
              >
                Sync Home Screen Widgets Now
              </Text>
            </Pressable>

            {statusMessage ? (
              <View className="flex-row items-center justify-center gap-1.5 pt-1">
                <Sparkles size={14} color={theme.colors.accentPrimary} />
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.sansMedium,
                    fontSize: 12.5,
                  }}
                >
                  {statusMessage}
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
