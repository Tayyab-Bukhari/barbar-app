import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';

import { sizes, spacing, useTheme } from '@/shared/theme';

export interface TabItem {
  name: string;
  title: string;
  icon: ComponentProps<typeof Ionicons>['name'];
}

export function RoleTabs({ tabs }: { tabs: readonly TabItem[] }) {
  const { colors, fontFamily } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: [
          { backgroundColor: colors.surface, borderTopColor: colors.border },
          // Browsers have no home-indicator inset, so labels need explicit room.
          Platform.OS === 'web' && { height: sizes.webTabBar, paddingBottom: spacing.sm },
        ],
        tabBarLabelStyle: { fontFamily: fontFamily.semiBold, fontSize: 12, lineHeight: 16 },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={tab.icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
