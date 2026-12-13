import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ToastNotice } from '../store/useStudyStore';
import { useTheme } from '../theme/ThemeProvider';
import { getCurrencyGlyph, getCurrencyName } from '../utils/rewards';

interface EncouragementBannerProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

export const EncouragementBanner: React.FC<EncouragementBannerProps> = ({
  toast,
  onDismiss,
}) => {
  const { theme } = useTheme();
  const sparkleScale = useSharedValue(1);

  useEffect(() => {
    if (!toast) return;

    sparkleScale.value = withRepeat(
      withSequence(
        withTiming(1.22, { duration: 700 }),
        withTiming(0.95, { duration: 700 })
      ),
      -1,
      true
    );

    const timer = setTimeout(onDismiss, 3600);
    return () => clearTimeout(timer);
  }, [toast, onDismiss, sparkleScale]);

  const sparkleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sparkleScale.value }],
  }));

  if (!toast) return null;

  const isComplete = toast.progress >= 100;

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(16)}
      exiting={FadeOutUp.duration(220)}
      className="absolute left-5 right-5 top-14 z-50"
    >
      <Pressable
        onPress={onDismiss}
        className="flex-row items-center gap-3 rounded-3xl px-4 py-3.5"
        style={{
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1,
          borderColor: isComplete ? theme.urgency.completed.badgeBorder : theme.colors.border,
          shadowColor: theme.elevation.cardShadowColor,
          shadowOpacity: theme.isDark ? 0.4 : 0.16,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 8,
        }}
      >
        <Animated.View
          style={[
            {
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.accentSoft,
            },
            sparkleStyle,
          ]}
        >
          <Text style={{ fontSize: 18 }}>
            {isComplete ? (theme.isDark ? '✨' : '🌸') : theme.isDark ? '🌙' : '🌿'}
          </Text>
        </Animated.View>

        <View className="flex-1">
          <View className="flex-row items-center justify-between">
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.displayFont,
                fontSize: 15,
              }}
            >
              {toast.headline}
            </Text>
            <Text
              style={{
                color: theme.colors.accentPrimary,
                fontFamily: theme.typography.sansSemiBold,
                fontSize: 12,
                fontVariant: ['tabular-nums'],
              }}
            >
              {toast.currencyEarned
                ? `+${toast.currencyEarned} ${getCurrencyGlyph(theme.mode)} ${getCurrencyName(theme.mode)}`
                : `${toast.progress}%`}
            </Text>
          </View>
          <Text
            className="mt-0.5"
            style={{
              color: theme.colors.textSecondary,
              fontFamily: theme.typography.displayItalicFont,
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            {toast.body}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};
