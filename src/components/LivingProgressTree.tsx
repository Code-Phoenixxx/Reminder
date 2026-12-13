import React, { useEffect, useMemo } from 'react';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { CompanionData, TaskItem } from '../store/useStudyStore';
import { useTheme } from '../theme/ThemeProvider';
import { getCurrencyGlyph, getCurrencyName } from '../utils/rewards';
import { generateLivingTreeLayout } from '../utils/treeGrowth';
import { StudyCompanion } from './StudyCompanion';

interface LivingProgressTreeProps {
  tasks: TaskItem[];
  companion: CompanionData;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const LivingProgressTree: React.FC<LivingProgressTreeProps> = ({
  tasks,
  companion,
}) => {
  const { theme } = useTheme();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.35, { duration: 1600 }),
        withTiming(0.85, { duration: 1600 })
      ),
      -1,
      true
    );
  }, [pulse]);

  const layout = useMemo(
    () =>
      generateLivingTreeLayout(
        tasks,
        theme.mode,
        companion.equippedTreeStyle,
        320,
        215
      ),
    [tasks, theme.mode, companion.equippedTreeStyle]
  );

  const backdropGradient: [string, string] = useMemo(() => {
    if (companion.equippedBackdrop === 'sunlit-clover') {
      return theme.isDark
        ? ['#152038', '#1A2D38']
        : ['#F8F2DE', '#E7F1E2'];
    }
    if (companion.equippedBackdrop === 'lavender-mist') {
      return theme.isDark
        ? ['#1A1638', '#291E4A']
        : ['#F3EEF9', '#EAE4F5'];
    }
    return theme.isDark
      ? ['#141836', '#1C1A42']
      : ['#F9F4EA', '#EDF3EA'];
  }, [companion.equippedBackdrop, theme.isDark]);

  const glowProps = useAnimatedProps(() => ({
    r: 12 * pulse.value,
    opacity: 0.22,
  }));

  const currencyGlyph = getCurrencyGlyph(theme.mode);
  const currencyName = getCurrencyName(theme.mode);

  return (
    <LinearGradient
      colors={backdropGradient}
      className="mb-5 overflow-hidden rounded-3xl p-4"
      style={{
        borderWidth: 1,
        borderColor: theme.colors.border,
        shadowColor: theme.elevation.cardShadowColor,
        shadowOpacity: theme.elevation.cardShadowOpacity,
        shadowRadius: theme.elevation.cardShadowRadius,
        shadowOffset: { width: 0, height: theme.elevation.cardShadowOffsetY },
        elevation: theme.elevation.cardElevation,
      }}
    >
      {/* Sanctuary Header Row */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontFamily: theme.typography.sansSemiBold,
              fontSize: 11,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            Living Sanctuary
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 18,
            }}
          >
            Your Study Tree
          </Text>
        </View>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            router.push('/modal/nook-shop');
          }}
          className="flex-row items-center gap-1.5 rounded-full px-3.5 py-1.5"
          style={{
            backgroundColor: theme.colors.surfaceGlass,
            borderWidth: 1,
            borderColor: theme.colors.border,
          }}
        >
          <Text style={{ fontSize: 13 }}>{currencyGlyph}</Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.sansBold,
              fontSize: 12.5,
              fontVariant: ['tabular-nums'],
            }}
          >
            {companion.currencyBalance} {currencyName}
          </Text>
          <ShoppingBag size={13} color={theme.colors.accentPrimary} />
        </Pressable>
      </View>

      {/* Interactive SVG Tree */}
      <View className="items-center">
        <Svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`}>
          {/* Soft Canopy Aura */}
          <Ellipse
            cx={layout.canopyCenter.x}
            cy={layout.canopyCenter.y}
            rx={118}
            ry={68}
            fill={
              theme.isDark
                ? 'rgba(167, 139, 250, 0.10)'
                : 'rgba(94, 140, 106, 0.12)'
            }
          />

          {/* Sanctuary Ground Mound */}
          <Ellipse
            cx={layout.width / 2}
            cy={layout.height - 18}
            rx={92}
            ry={14}
            fill={
              theme.isDark
                ? 'rgba(94, 234, 212, 0.14)'
                : 'rgba(130, 166, 126, 0.28)'
            }
          />

          {/* Ambient Canopy Fireflies / Petals */}
          {layout.particles.map((pt) => (
            <Circle
              key={pt.id}
              cx={pt.x}
              cy={pt.y}
              r={pt.size}
              fill={pt.color}
              opacity={pt.opacity}
            />
          ))}

          {/* Trunk */}
          <Path
            d={layout.trunkPath}
            stroke={layout.trunkStrokeColor}
            strokeWidth={9}
            strokeLinecap="round"
            fill="none"
          />

          {/* Task Branches & Subtask Buds */}
          {layout.branches.map((branch) => (
            <G
              key={branch.taskId}
              onPress={() => {
                void Haptics.selectionAsync();
                router.push(`/task/${branch.taskId}`);
              }}
            >
              <Path
                d={branch.path}
                stroke={layout.trunkStrokeColor}
                strokeWidth={branch.strokeWidth}
                strokeLinecap="round"
                fill="none"
              />
              {/* Subtle vivid inner sap line reflecting branch completion */}
              <Path
                d={branch.path}
                stroke={branch.tokens.fill}
                strokeWidth={Math.max(1.5, branch.strokeWidth * 0.35)}
                strokeLinecap="round"
                strokeOpacity={0.55}
                fill="none"
              />

              {branch.buds.map((bud) => {
                const isRadiant = bud.bloomStage === 'radiant';
                const isSprouting =
                  bud.bloomStage === 'sprouting' || bud.bloomStage === 'blooming';

                return (
                  <G
                    key={bud.id}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push(`/task/${bud.taskId}`);
                    }}
                  >
                    {/* Outer halo for blooming & radiant buds */}
                    {bud.bloomStage === 'blooming' || isRadiant ? (
                      <AnimatedCircle
                        cx={bud.x}
                        cy={bud.y}
                        fill={bud.tokens.fill}
                        animatedProps={glowProps}
                      />
                    ) : null}

                    {/* Tiny unfurling leaves on sprouting/blooming buds */}
                    {isSprouting ? (
                      <Path
                        d={`M ${bud.x} ${bud.y} Q ${bud.x - 8} ${bud.y - 6}, ${bud.x - 10} ${bud.y - 1} Q ${bud.x - 5} ${bud.y + 3}, ${bud.x} ${bud.y}`}
                        fill={theme.isDark ? '#5EEAD4' : '#7EC49E'}
                        opacity={0.85}
                      />
                    ) : null}

                    {/* Sunlit blossom petals (Calm-Light) or Star-lantern core (Dark-Dreamy) */}
                    {isRadiant && !theme.isDark ? (
                      <>
                        {[0, 72, 144, 216, 288].map((deg) => {
                          const rad = (deg * Math.PI) / 180;
                          return (
                            <Circle
                              key={deg}
                              cx={bud.x + Math.cos(rad) * 5.2}
                              cy={bud.y + Math.sin(rad) * 5.2}
                              r={4.2}
                              fill={bud.tokens.fill}
                              opacity={0.92}
                            />
                          );
                        })}
                        <Circle cx={bud.x} cy={bud.y} r={3.4} fill="#FDE68A" />
                      </>
                    ) : isRadiant && theme.isDark ? (
                      <>
                        <Circle
                          cx={bud.x}
                          cy={bud.y}
                          r={bud.radius}
                          fill={bud.tokens.fill}
                        />
                        <Path
                          d={`M ${bud.x} ${bud.y - 7} L ${bud.x + 2} ${bud.y - 2} L ${bud.x + 7} ${bud.y} L ${bud.x + 2} ${bud.y + 2} L ${bud.x} ${bud.y + 7} L ${bud.x - 2} ${bud.y + 2} L ${bud.x - 7} ${bud.y} L ${bud.x - 2} ${bud.y - 2} Z`}
                          fill="#FEF9C3"
                        />
                      </>
                    ) : (
                      <Circle
                        cx={bud.x}
                        cy={bud.y}
                        r={bud.radius}
                        fill={bud.tokens.fill}
                        stroke={theme.isDark ? '#F5F3FF' : '#FFFDF9'}
                        strokeWidth={1.2}
                      />
                    )}
                  </G>
                );
              })}
            </G>
          ))}
        </Svg>
      </View>

      {/* Companion Living Beneath the Tree */}
      <View
        className="mt-1 rounded-2xl px-3.5 py-2.5"
        style={{
          backgroundColor: theme.colors.surfaceGlass,
          borderWidth: 1,
          borderColor: theme.colors.borderSubtle,
        }}
      >
        <StudyCompanion
          companion={companion}
          onPress={() => router.push('/modal/nook-shop')}
        />
      </View>
    </LinearGradient>
  );
};
