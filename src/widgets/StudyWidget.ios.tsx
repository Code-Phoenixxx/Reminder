import React from 'react';
import { HStack, Link, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  lineLimit,
  padding,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, WidgetEnvironment } from 'expo-widgets';
import { StudyWidgetProps } from './widgetTypes';

const INITIAL_WIDGET_PROPS: StudyWidgetProps = {
  themeMode: 'dark-dreamy',
  themeName: 'Starlight Study',
  backgroundColor: '#0B0D1E',
  surfaceColor: '#151833',
  textPrimary: '#F5F3FF',
  textSecondary: '#C2BFE0',
  accentColor: '#A78BFA',
  trackColor: '#25294D',
  streakCount: 0,
  freezeDaysRemaining: 1,
  companionEmoji: '🦊',
  companionName: 'Lumi',
  companionStatus: 'Ready to grow one gentle branch today.',
  items: [],
  updatedAt: 0,
};

function StudyWidgetLayout(props: StudyWidgetProps, environment: WidgetEnvironment): React.JSX.Element {
  'widget';

  const family = environment.widgetFamily ?? 'systemMedium';
  const maxItems = family === 'systemSmall' ? 1 : family === 'systemMedium' ? 2 : 4;
  const visibleItems = props.items.slice(0, maxItems);
  const firstDeepLink = visibleItems[0]?.deepLinkUrl ?? 'moonleaf://';

  return (
    <VStack
      alignment="leading"
      spacing={7}
      modifiers={[
        padding({ all: 12 }),
        containerBackground(props.backgroundColor, 'widget'),
        widgetURL(firstDeepLink),
      ]}
    >
      <HStack alignment="center" spacing={6}>
        <Text
          modifiers={[
            font({ size: 12, weight: 'semibold' }),
            foregroundStyle(props.accentColor),
          ]}
        >
          {`${props.companionEmoji} ${props.companionName}`}
        </Text>
        <Spacer />
        <Text
          modifiers={[
            font({ size: 11, weight: 'medium' }),
            foregroundStyle(props.textSecondary),
          ]}
        >
          {`🔥 ${props.streakCount}d`}
        </Text>
      </HStack>

      {family !== 'systemSmall' ? (
        <Text
          modifiers={[
            font({ size: 11 }),
            foregroundStyle(props.textSecondary),
            lineLimit(1),
          ]}
        >
          {props.companionStatus}
        </Text>
      ) : null}

      {visibleItems.length === 0 ? (
        <VStack alignment="leading" spacing={4}>
          <Text
            modifiers={[
              font({ size: 13, weight: 'semibold' }),
              foregroundStyle(props.textPrimary),
            ]}
          >
            Sanctuary in full bloom
          </Text>
          <Text
            modifiers={[
              font({ size: 11 }),
              foregroundStyle(props.textSecondary),
            ]}
          >
            Rest gently—your tree is glowing.
          </Text>
        </VStack>
      ) : (
        visibleItems.map((item) => (
          <Link key={item.id} destination={item.deepLinkUrl}>
            <VStack
              alignment="leading"
              spacing={4}
              modifiers={[
                padding({ horizontal: 8, vertical: 6 }),
                background(props.surfaceColor),
                cornerRadius(12),
              ]}
            >
              <HStack alignment="center" spacing={6}>
                <Text
                  modifiers={[
                    font({ size: 12, weight: 'semibold' }),
                    foregroundStyle(props.textPrimary),
                    lineLimit(1),
                  ]}
                >
                  {item.title}
                </Text>
                <Spacer />
                <Text
                  modifiers={[
                    font({ size: 10, weight: 'semibold' }),
                    foregroundStyle(item.badgeTextColor),
                  ]}
                >
                  {item.dueLabel}
                </Text>
              </HStack>
              <HStack alignment="center" spacing={6}>
                <ProgressView
                  value={item.progress / 100}
                  modifiers={[tint(item.fillColor)]}
                />
                <Text
                  modifiers={[
                    font({ size: 10, weight: 'bold' }),
                    foregroundStyle(item.fillColor),
                  ]}
                >
                  {`${item.progress}%`}
                </Text>
              </HStack>
            </VStack>
          </Link>
        ))
      )}

      {family === 'systemLarge' ? <Spacer /> : null}
    </VStack>
  );
}

export const StudyWidget = createWidget<StudyWidgetProps>(
  'StudyWidget',
  StudyWidgetLayout,
  INITIAL_WIDGET_PROPS
);
