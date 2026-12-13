import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { ProgressLogRow } from '../db/schema';
import { useTheme } from '../theme/ThemeProvider';
import { localDateKey } from '../utils/streak';

interface StudyHeatmapProps {
  logs: ProgressLogRow[];
  days?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const StudyHeatmap: React.FC<StudyHeatmapProps> = ({ logs, days = 35 }) => {
  const { theme } = useTheme();

  const cells = useMemo(() => {
    const scoreByDay = new Map<string, number>();
    for (const log of logs) {
      const gained = Math.max(0, log.delta);
      scoreByDay.set(log.loggedDate, (scoreByDay.get(log.loggedDate) ?? 0) + Math.max(5, gained));
    }

    const now = Date.now();
    const list: Array<{ dateKey: string; intensity: number; isToday: boolean }> = [];
    const todayKey = localDateKey(now);

    for (let i = days - 1; i >= 0; i -= 1) {
      const key = localDateKey(now - i * DAY_MS);
      const raw = scoreByDay.get(key) ?? 0;
      const intensity =
        raw === 0 ? 0 : raw < 20 ? 1 : raw < 45 ? 2 : raw < 80 ? 3 : 4;
      list.push({ dateKey: key, intensity, isToday: key === todayKey });
    }
    return list;
  }, [logs, days]);

  const activeDaysCount = cells.filter((c) => c.intensity > 0).length;

  // Dark-Dreamy: glowing constellation map connected by subtle starlight lines.
  if (theme.isDark) {
    const cols = 7;
    const rows = Math.ceil(cells.length / cols);
    const cellSize = 40;
    const width = cols * cellSize;
    const height = rows * cellSize;

    const coords = cells.map((cell, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      // Slight organic star offset so constellation feels whimsical
      const jitterX = ((idx * 7) % 5) - 2;
      const jitterY = ((idx * 11) % 5) - 2;
      return {
        ...cell,
        x: col * cellSize + cellSize / 2 + jitterX,
        y: row * cellSize + cellSize / 2 + jitterY,
      };
    });

    const activeCoords = coords.filter((c) => c.intensity > 0);

    return (
      <View>
        <View className="mb-3 flex-row items-center justify-between">
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontFamily: theme.typography.displayFont,
              fontSize: 17,
            }}
          >
            Starlight Constellation
          </Text>
          <Text
            style={{
              color: theme.colors.accentSecondary,
              fontFamily: theme.typography.sansSemiBold,
              fontSize: 12,
              fontVariant: ['tabular-nums'],
            }}
          >
            {activeDaysCount}/{days} nights lit
          </Text>
        </View>

        <View className="items-center py-1">
          <Svg width={width} height={height}>
            {activeCoords.map((point, i) => {
              if (i === 0) return null;
              const prev = activeCoords[i - 1];
              return (
                <Line
                  key={`${prev.dateKey}_${point.dateKey}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={point.x}
                  y2={point.y}
                  stroke="rgba(167, 139, 250, 0.34)"
                  strokeWidth={1.3}
                  strokeDasharray="3 3"
                />
              );
            })}

            {coords.map((pt) => {
              const radius = pt.intensity === 0 ? 3 : 4 + pt.intensity * 1.4;
              const fill =
                pt.intensity === 0
                  ? 'rgba(133, 130, 168, 0.22)'
                  : pt.intensity === 1
                    ? '#A78BFA'
                    : pt.intensity === 2
                      ? '#7DD3FC'
                      : pt.intensity === 3
                        ? '#5EEAD4'
                        : '#FDE68A';

              return (
                <React.Fragment key={pt.dateKey}>
                  {pt.intensity > 0 ? (
                    <Circle
                      cx={pt.x}
                      cy={pt.y}
                      r={radius + 4}
                      fill={fill}
                      opacity={0.18}
                    />
                  ) : null}
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={radius}
                    fill={fill}
                    stroke={pt.isToday ? '#F5F3FF' : 'transparent'}
                    strokeWidth={pt.isToday ? 1.5 : 0}
                  />
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
      </View>
    );
  }

  // Calm-Light: blooming botanical tiles
  const botanicalColors = [
    '#EFE8DA', // resting soil
    '#CDE4D4', // sprout
    '#9BCBA9', // young leaf
    '#5E9A76', // thriving sage
    '#E5955D', // sunlit bloom
  ];

  const botanicalGlyphs = ['', '·', '🌱', '🌿', '🌸'];

  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontFamily: theme.typography.displayFont,
            fontSize: 17,
          }}
        >
          Meadow Bloom Grid
        </Text>
        <Text
          style={{
            color: theme.colors.accentPrimary,
            fontFamily: theme.typography.sansSemiBold,
            fontSize: 12,
            fontVariant: ['tabular-nums'],
          }}
        >
          {activeDaysCount}/{days} days bloomed
        </Text>
      </View>

      <View className="flex-row flex-wrap justify-between gap-y-2">
        {cells.map((cell) => (
          <View
            key={cell.dateKey}
            style={{
              width: '13%',
              aspectRatio: 1,
              borderRadius: 11,
              backgroundColor: botanicalColors[cell.intensity],
              borderWidth: cell.isToday ? 2 : 1,
              borderColor: cell.isToday
                ? theme.colors.accentPrimary
                : 'rgba(120, 108, 94, 0.12)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: cell.intensity <= 1 ? 10 : 13 }}>
              {botanicalGlyphs[cell.intensity]}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};
