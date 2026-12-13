import React from 'react';
import { Tabs } from 'expo-router';
import { BarChart3, BookOpen, Settings, Timer } from 'lucide-react-native';
import { Platform, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

export default function TabsLayout() {
  const { theme } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: theme.colors.accentPrimary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: theme.typography.sansSemiBold,
          fontSize: 11,
          marginTop: 2,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: Platform.OS === 'ios' ? 24 : 14,
          height: 68,
          paddingBottom: 10,
          paddingTop: 10,
          borderRadius: 28,
          backgroundColor: theme.colors.surfaceElevated,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: theme.colors.border,
          shadowColor: theme.elevation.cardShadowColor,
          shadowOpacity: theme.isDark ? 0.34 : 0.14,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Study',
          tabBarIcon: ({ color, focused }) => (
            <View
              className="rounded-full px-3 py-1"
              style={{
                backgroundColor: focused ? theme.colors.accentSoft : 'transparent',
              }}
            >
              <BookOpen size={20} color={color} strokeWidth={2.1} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="focus"
        options={{
          title: 'Focus',
          tabBarIcon: ({ color, focused }) => (
            <View
              className="rounded-full px-3 py-1"
              style={{
                backgroundColor: focused ? theme.colors.accentSoft : 'transparent',
              }}
            >
              <Timer size={20} color={color} strokeWidth={2.1} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ color, focused }) => (
            <View
              className="rounded-full px-3 py-1"
              style={{
                backgroundColor: focused ? theme.colors.accentSoft : 'transparent',
              }}
            >
              <BarChart3 size={20} color={color} strokeWidth={2.1} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <View
              className="rounded-full px-3 py-1"
              style={{
                backgroundColor: focused ? theme.colors.accentSoft : 'transparent',
              }}
            >
              <Settings size={20} color={color} strokeWidth={2.1} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
