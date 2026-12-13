import React, { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Check, Lock, X } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StudyCompanion } from '../../components/StudyCompanion';
import { useStudyStore } from '../../store/useStudyStore';
import { useTheme } from '../../theme/ThemeProvider';
import {
  COMPANION_SPECIES_INFO,
  CompanionSpecies,
  COZY_NOOK_CATALOG,
  getCurrencyGlyph,
  getCurrencyName,
  ShopCatalogItem,
} from '../../utils/rewards';

export default function NookShopModal() {
  const { theme } = useTheme();
  const companion = useStudyStore((s) => s.companion);
  const unlockedItemKeys = useStudyStore((s) => s.unlockedItemKeys);
  const setCompanionSpecies = useStudyStore((s) => s.setCompanionSpecies);
  const purchaseOrEquipUnlock = useStudyStore((s) => s.purchaseOrEquipUnlock);

  const [feedback, setFeedback] = useState<string | null>(null);

  const currencyGlyph = getCurrencyGlyph(theme.mode);
  const currencyName = getCurrencyName(theme.mode);

  const isEquipped = (item: ShopCatalogItem): boolean => {
    if (item.category === 'accessory') return companion.equippedAccessory === item.itemKey;
    if (item.category === 'tree_style') return companion.equippedTreeStyle === item.itemKey;
    return companion.equippedBackdrop === item.itemKey;
  };

  const handleItemPress = async (item: ShopCatalogItem) => {
    const res = await purchaseOrEquipUnlock(item);
    if (res.ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFeedback(`Equipped ${item.displayName}!`);
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setFeedback(res.reason ?? 'Keep studying to unlock this item.');
    }
  };

  return (
    <LinearGradient colors={theme.colors.backgroundGradient} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View className="flex-row items-center justify-between px-5 py-3">
          <View>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontFamily: theme.typography.sansSemiBold,
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: 0.6,
              }}
            >
              Sanctuary Rewards
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.displayFont,
                fontSize: 22,
              }}
            >
              Cozy Nook Shop
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <View
              className="rounded-full px-3.5 py-1.5"
              style={{
                backgroundColor: theme.colors.accentSoft,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text
                style={{
                  color: theme.colors.accentPrimary,
                  fontFamily: theme.typography.sansBold,
                  fontSize: 13,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {currencyGlyph} {companion.currencyBalance} {currencyName}
              </Text>
            </View>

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
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Live Companion Preview */}
          <View
            className="mt-2 rounded-3xl p-4"
            style={{
              backgroundColor: theme.colors.surfaceGlass,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <StudyCompanion companion={companion} />
            {feedback ? (
              <Text
                className="mt-2.5"
                style={{
                  color: theme.colors.accentPrimary,
                  fontFamily: theme.typography.sansSemiBold,
                  fontSize: 12.5,
                }}
              >
                {feedback}
              </Text>
            ) : null}
          </View>

          {/* Choose Companion Species */}
          <Text
            className="mb-2.5 mt-6"
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 18,
            }}
          >
            Choose Your Companion
          </Text>

          <View className="flex-row gap-2.5">
            {(['moon-fox', 'cloud-owl', 'sprout-cat'] as CompanionSpecies[]).map((sp) => {
              const info = COMPANION_SPECIES_INFO[sp];
              const active = companion.species === sp;
              return (
                <Pressable
                  key={sp}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    void setCompanionSpecies(sp);
                  }}
                  className="flex-1 items-center rounded-3xl p-3"
                  style={{
                    backgroundColor: active
                      ? theme.colors.accentSoft
                      : theme.colors.surfaceGlass,
                    borderWidth: 1.5,
                    borderColor: active ? theme.colors.accentPrimary : theme.colors.border,
                  }}
                >
                  <Text style={{ fontSize: 22 }}>{info.emoji}</Text>
                  <Text
                    className="mt-1 text-center"
                    style={{
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.sansSemiBold,
                      fontSize: 12.5,
                    }}
                  >
                    {info.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Catalog Sections */}
          {(
            [
              { key: 'accessory', title: 'Companion Accessories' },
              { key: 'tree_style', title: 'Living Tree Styles' },
              { key: 'backdrop', title: 'Sanctuary Backdrops' },
            ] as const
          ).map((section) => {
            const items = COZY_NOOK_CATALOG.filter((i) => i.category === section.key);
            return (
              <View key={section.key} className="mt-6">
                <Text
                  className="mb-2.5"
                  style={{
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.displayFont,
                    fontSize: 18,
                  }}
                >
                  {section.title}
                </Text>

                <View className="gap-2.5">
                  {items.map((item) => {
                    const unlocked =
                      item.cost === 0 || unlockedItemKeys.includes(item.itemKey);
                    const equipped = isEquipped(item);

                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => void handleItemPress(item)}
                        className="flex-row items-center justify-between rounded-3xl p-4"
                        style={{
                          backgroundColor: equipped
                            ? theme.colors.accentSoft
                            : theme.colors.surfaceGlass,
                          borderWidth: 1,
                          borderColor: equipped
                            ? theme.colors.accentPrimary
                            : theme.colors.border,
                        }}
                      >
                        <View className="flex-1 flex-row items-center gap-3 pr-3">
                          <Text style={{ fontSize: 22 }}>{item.icon}</Text>
                          <View className="flex-1">
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontFamily: theme.typography.sansSemiBold,
                                fontSize: 14,
                              }}
                            >
                              {item.displayName}
                            </Text>
                            <Text
                              className="mt-0.5"
                              style={{
                                color: theme.colors.textSecondary,
                                fontFamily: theme.typography.sansRegular,
                                fontSize: 12,
                              }}
                            >
                              {item.description}
                            </Text>
                          </View>
                        </View>

                        <View
                          className="flex-row items-center gap-1 rounded-full px-3 py-1.5"
                          style={{
                            backgroundColor: equipped
                              ? theme.colors.accentPrimary
                              : theme.colors.surfaceNested,
                          }}
                        >
                          {equipped ? (
                            <>
                              <Check
                                size={13}
                                color={theme.isDark ? '#0B0D1E' : '#FFFDF9'}
                              />
                              <Text
                                style={{
                                  color: theme.isDark ? '#0B0D1E' : '#FFFDF9',
                                  fontFamily: theme.typography.sansBold,
                                  fontSize: 11.5,
                                }}
                              >
                                Equipped
                              </Text>
                            </>
                          ) : unlocked ? (
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontFamily: theme.typography.sansSemiBold,
                                fontSize: 11.5,
                              }}
                            >
                              Equip
                            </Text>
                          ) : (
                            <>
                              <Lock size={12} color={theme.colors.accentPrimary} />
                              <Text
                                style={{
                                  color: theme.colors.accentPrimary,
                                  fontFamily: theme.typography.sansBold,
                                  fontSize: 11.5,
                                  fontVariant: ['tabular-nums'],
                                }}
                              >
                                {item.cost} {currencyGlyph}
                              </Text>
                            </>
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
