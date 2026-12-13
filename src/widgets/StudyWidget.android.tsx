import React from 'react';
import {
  Column,
  LinearProgressIndicator,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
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

function StudyWidgetLayout(props: StudyWidgetProps): React.JSX.Element {
  'widget';

  const visibleItems = props.items.slice(0, 3);

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(props.backgroundColor),
        paddingAll(14),
        cornerRadius(22),
      ]}
      verticalArrangement={{ spacedBy: 7 }}
    >
      <Row
        modifiers={[fillMaxWidth()]}
        horizontalArrangement="spaceBetween"
        verticalAlignment="center"
      >
        <Text
          color={props.accentColor}
          style={{ fontSize: 12, fontWeight: '600' }}
        >
          {`${props.companionEmoji} ${props.companionName}`}
        </Text>
        <Text
          color={props.textSecondary}
          style={{ fontSize: 11, fontWeight: '500' }}
        >
          {`🔥 ${props.streakCount}d • ☁️ ${props.freezeDaysRemaining}`}
        </Text>
      </Row>

      <Text
        color={props.textSecondary}
        maxLines={1}
        overflow="ellipsis"
        style={{ fontSize: 11 }}
      >
        {props.companionStatus}
      </Text>

      {visibleItems.length === 0 ? (
        <Column verticalArrangement={{ spacedBy: 4 }}>
          <Text
            color={props.textPrimary}
            style={{ fontSize: 14, fontWeight: '600' }}
          >
            Sanctuary in full bloom
          </Text>
          <Text color={props.textSecondary} style={{ fontSize: 11 }}>
            Rest gently—your tree is glowing.
          </Text>
        </Column>
      ) : (
        visibleItems.map((item) => (
          <Column
            key={item.id}
            modifiers={[
              fillMaxWidth(),
              background(props.surfaceColor),
              paddingAll(10),
              cornerRadius(14),
            ]}
            verticalArrangement={{ spacedBy: 6 }}
          >
            <Row
              modifiers={[fillMaxWidth()]}
              horizontalArrangement="spaceBetween"
              verticalAlignment="center"
            >
              <Text
                color={props.textPrimary}
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 12, fontWeight: '600' }}
              >
                {item.title}
              </Text>
              <Spacer modifiers={[paddingAll(4)]} />
              <Text
                color={item.badgeTextColor}
                style={{ fontSize: 11, fontWeight: '600' }}
              >
                {item.dueLabel}
              </Text>
            </Row>

            <Row
              modifiers={[fillMaxWidth()]}
              horizontalArrangement={{ spacedBy: 8 }}
              verticalAlignment="center"
            >
              <LinearProgressIndicator
                progress={item.progress / 100}
                color={item.fillColor}
                trackColor={props.trackColor}
                strokeCap="round"
                modifiers={[fillMaxWidth(0.84)]}
              />
              <Text
                color={item.fillColor}
                style={{ fontSize: 11, fontWeight: '700' }}
              >
                {`${item.progress}%`}
              </Text>
            </Row>
          </Column>
        ))
      )}
    </Column>
  );
}

export const StudyWidget = createWidget<StudyWidgetProps>(
  'StudyWidget',
  StudyWidgetLayout,
  INITIAL_WIDGET_PROPS
);
