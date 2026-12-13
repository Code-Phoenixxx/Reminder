import React, { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { CompanionData } from '../store/useStudyStore';
import { useTheme } from '../theme/ThemeProvider';
import { COMPANION_SPECIES_INFO } from '../utils/rewards';

interface StudyCompanionProps {
  companion: CompanionData;
  onPress?: () => void;
  compact?: boolean;
}

export const StudyCompanion: React.FC<StudyCompanionProps> = ({
  companion,
  onPress,
  compact = false,
}) => {
  const { theme } = useTheme();
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (companion.mood === 'cheering') {
      translateY.value = withSequence(
        withSpring(-8, { damping: 8, stiffness: 260 }),
        withSpring(0, { damping: 12, stiffness: 200 })
      );
      scale.value = withSequence(
        withSpring(1.1, { damping: 8, stiffness: 260 }),
        withSpring(1, { damping: 14, stiffness: 200 })
      );
    } else if (companion.mood === 'studying') {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-2.5, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.5, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    } else if (companion.mood === 'resting') {
      translateY.value = withRepeat(
        withSequence(
          withTiming(1.5, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    } else {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }
  }, [companion.mood, translateY, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const bodyColor =
    companion.species === 'moon-fox'
      ? theme.isDark
        ? '#F4A261'
        : '#E07A5F'
      : companion.species === 'cloud-owl'
        ? theme.isDark
          ? '#CBD5E1'
          : '#A8B5C8'
        : theme.isDark
          ? '#FDE68A'
          : '#F2CC8F';

  const bellyColor = theme.isDark ? '#F5F3FF' : '#FFFDF9';
  const showSpecs =
    companion.equippedAccessory === 'study-spectacles' || companion.mood === 'studying';

  const svgSize = compact ? 54 : 66;
  const speciesMeta = COMPANION_SPECIES_INFO[companion.species];

  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress?.();
      }}
      className="flex-row items-center gap-3"
    >
      <Animated.View style={animStyle}>
        <Svg width={svgSize} height={svgSize} viewBox="0 0 64 64">
          {/* Soft shadow base */}
          <Ellipse
            cx="32"
            cy="57"
            rx="18"
            ry="4"
            fill={theme.isDark ? 'rgba(167,139,250,0.22)' : 'rgba(120,108,94,0.16)'}
          />

          {/* Ears / Tufts */}
          {companion.species === 'cloud-owl' ? (
            <>
              <Path d="M18 22 L14 12 L25 18 Z" fill={bodyColor} />
              <Path d="M46 22 L50 12 L39 18 Z" fill={bodyColor} />
            </>
          ) : (
            <>
              <Path d="M17 24 L15 10 L27 18 Z" fill={bodyColor} />
              <Path d="M47 24 L49 10 L37 18 Z" fill={bodyColor} />
              <Path d="M18 21 L17 13 L24 18 Z" fill="#F9C5D1" opacity={0.75} />
              <Path d="M46 21 L47 13 L40 18 Z" fill="#F9C5D1" opacity={0.75} />
            </>
          )}

          {/* Sprout leaf on Sprout-Cat */}
          {companion.species === 'sprout-cat' ? (
            <Path
              d="M32 16 C32 9, 40 7, 42 12 C38 14, 34 15, 32 16 Z"
              fill="#5EEAD4"
            />
          ) : null}

          {/* Main Body & Head */}
          <Circle cx="32" cy="34" r="19" fill={bodyColor} />
          <Ellipse cx="32" cy="40" rx="12" ry="10" fill={bellyColor} />

          {/* Leaf Beret */}
          {companion.equippedAccessory === 'leaf-beret' ? (
            <Path
              d="M21 18 C24 11, 40 11, 43 18 C37 19, 27 19, 21 18 Z"
              fill={theme.isDark ? '#5EEAD4' : '#5E8C6A'}
            />
          ) : null}

          {/* Eyes */}
          {companion.mood === 'resting' ? (
            <>
              <Path
                d="M22 31 Q25 34 28 31"
                stroke="#2D2A32"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M36 31 Q39 34 42 31"
                stroke="#2D2A32"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              <Circle cx="25" cy="30" r="2.6" fill="#231F2B" />
              <Circle cx="39" cy="30" r="2.6" fill="#231F2B" />
              <Circle cx="25.8" cy="29.2" r="0.9" fill="#FFFFFF" />
              <Circle cx="39.8" cy="29.2" r="0.9" fill="#FFFFFF" />
            </>
          )}

          {/* Nose / Beak */}
          {companion.species === 'cloud-owl' ? (
            <Path d="M30 33 L34 33 L32 37 Z" fill="#F59E0B" />
          ) : (
            <Ellipse cx="32" cy="34" rx="2.2" ry="1.5" fill="#2D2A32" />
          )}

          {/* Study Spectacles */}
          {showSpecs ? (
            <>
              <Circle
                cx="25"
                cy="30"
                r="5.2"
                stroke={theme.isDark ? '#FDE68A' : '#6B5B4B'}
                strokeWidth="1.5"
                fill="none"
              />
              <Circle
                cx="39"
                cy="30"
                r="5.2"
                stroke={theme.isDark ? '#FDE68A' : '#6B5B4B'}
                strokeWidth="1.5"
                fill="none"
              />
              <Path
                d="M30.2 30 L33.8 30"
                stroke={theme.isDark ? '#FDE68A' : '#6B5B4B'}
                strokeWidth="1.5"
              />
            </>
          ) : null}

          {/* Starlight Scarf */}
          {companion.equippedAccessory === 'starlight-scarf' ? (
            <>
              <Path
                d="M17 42 Q32 47 47 42 L45 47 Q32 51 19 47 Z"
                fill={theme.isDark ? '#A78BFA' : '#D65A6D'}
              />
              <Rect
                x="35"
                y="45"
                width="6"
                height="9"
                rx="2.5"
                fill={theme.isDark ? '#8B5CF6' : '#C44D60'}
              />
            </>
          ) : null}

          {/* Tiny open book when studying */}
          {companion.mood === 'studying' ? (
            <Path
              d="M22 48 L32 51 L42 48 L42 55 L32 58 L22 55 Z"
              fill={theme.isDark ? '#DDD6FE' : '#FFFDF9'}
              stroke={theme.colors.accentPrimary}
              strokeWidth="1.3"
            />
          ) : null}
        </Svg>
      </Animated.View>

      <View className="flex-1">
        <View className="flex-row items-center gap-1.5">
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 15,
            }}
          >
            {companion.name}
          </Text>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontFamily: theme.typography.sansMedium,
              fontSize: 11,
            }}
          >
            • {speciesMeta.label}
          </Text>
        </View>
        <Text
          className="mt-0.5"
          numberOfLines={2}
          style={{
            color: theme.colors.textSecondary,
            fontFamily: theme.typography.displayItalicFont,
            fontSize: 12.5,
            lineHeight: 17,
          }}
        >
          &ldquo;{companion.lastSpeech}&rdquo;
        </Text>
      </View>
    </Pressable>
  );
};
