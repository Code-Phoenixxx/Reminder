import React, { useCallback, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { LayoutChangeEvent, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { UrgencyColorTokens } from '../theme/tokens';

interface WhimsicalSliderProps {
  value: number;
  urgencyTokens: UrgencyColorTokens;
  onChange?: (value: number) => void;
  onCommit: (value: number) => void;
  height?: number;
}

const THUMB_SIZE = 22;

export const WhimsicalSlider: React.FC<WhimsicalSliderProps> = ({
  value,
  urgencyTokens,
  onChange,
  onCommit,
  height = 10,
}) => {
  const { theme } = useTheme();
  const trackWidthSV = useSharedValue(240);
  const progressSV = useSharedValue(value);
  const isDraggingSV = useSharedValue(false);
  const lastMilestoneSV = useSharedValue(Math.floor(value / 25));

  useEffect(() => {
    if (!isDraggingSV.value) {
      progressSV.value = withSpring(value, { damping: 18, stiffness: 220 });
      lastMilestoneSV.value = Math.floor(value / 25);
    }
  }, [value, progressSV, isDraggingSV, lastMilestoneSV]);

  const triggerMilestoneHaptic = useCallback((pct: number) => {
    if (pct >= 100) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) trackWidthSV.value = w;
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .onBegin((event) => {
      isDraggingSV.value = true;
      const w = trackWidthSV.value || 1;
      const pct = Math.round(Math.min(100, Math.max(0, (event.x / w) * 100)));
      progressSV.value = pct;
      if (onChange) runOnJS(onChange)(pct);
    })
    .onUpdate((event) => {
      const w = trackWidthSV.value || 1;
      const pct = Math.round(Math.min(100, Math.max(0, (event.x / w) * 100)));
      progressSV.value = pct;

      const bucket = Math.floor(pct / 25);
      if (bucket !== lastMilestoneSV.value && pct > 0) {
        lastMilestoneSV.value = bucket;
        runOnJS(triggerMilestoneHaptic)(pct);
      }

      if (onChange) runOnJS(onChange)(pct);
    })
    .onEnd(() => {
      isDraggingSV.value = false;
      const finalPct = Math.round(progressSV.value);
      runOnJS(onCommit)(finalPct);
    });

  const tapGesture = Gesture.Tap().onEnd((event) => {
    const w = trackWidthSV.value || 1;
    const pct = Math.round(Math.min(100, Math.max(0, (event.x / w) * 100)));
    progressSV.value = withSpring(pct, { damping: 16, stiffness: 240 });
    runOnJS(triggerMilestoneHaptic)(pct);
    runOnJS(onCommit)(pct);
  });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const fillAnimatedStyle = useAnimatedStyle(() => ({
    width: `${Math.min(100, Math.max(0, progressSV.value))}%`,
  }));

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    const clamped = Math.min(100, Math.max(0, progressSV.value));
    const usableWidth = Math.max(0, trackWidthSV.value - THUMB_SIZE);
    return {
      transform: [
        { translateX: (clamped / 100) * usableWidth },
        { scale: withSpring(isDraggingSV.value ? 1.18 : 1, { damping: 14, stiffness: 260 }) },
      ],
    };
  });

  return (
    <GestureDetector gesture={composedGesture}>
      <View
        onLayout={handleLayout}
        className="justify-center py-2.5"
        accessibilityRole="adjustable"
        accessibilityValue={{ min: 0, max: 100, now: value }}
      >
        {/* Track Background */}
        <View
          style={{
            height,
            borderRadius: 999,
            backgroundColor: theme.colors.trackBg,
            overflow: 'hidden',
          }}
        >
          <Animated.View style={[{ height: '100%', borderRadius: 999 }, fillAnimatedStyle]}>
            <LinearGradient
              colors={urgencyTokens.gradient}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ flex: 1, borderRadius: 999 }}
            />
          </Animated.View>
        </View>

        {/* Glowing Thumb */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              borderRadius: THUMB_SIZE / 2,
              backgroundColor: theme.colors.thumbBg,
              borderWidth: 2.5,
              borderColor: urgencyTokens.fill,
              shadowColor: urgencyTokens.fill,
              shadowOpacity: theme.isDark ? 0.65 : 0.3,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
              elevation: 4,
            },
            thumbAnimatedStyle,
          ]}
        />
      </View>
    </GestureDetector>
  );
};
