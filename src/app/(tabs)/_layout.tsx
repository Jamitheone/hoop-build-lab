import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { Platform, type ColorValue } from 'react-native';

import { useStore } from '@/lib/store';
import { T } from '@/constants/theme';
import { TYPE } from '@/constants/type';

type Icon = keyof typeof Ionicons.glyphMap;
const tab = (title: string, label: string, icon: Icon, iconOn: Icon) => ({
  title,
  tabBarLabel: label, // short on purpose: four tabs, Spanish never truncates
  tabBarIcon: ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={focused ? iconOn : icon} color={color as string} size={size} />
  ),
  tabBarAccessibilityLabel: title,
});

export default function TabsLayout() {
  const { t } = useStore().tr;
  return (
    <Tabs
      screenOptions={{
        headerShown: false, // each screen draws its own large title
        tabBarStyle: {
          backgroundColor: T.s1,
          borderTopColor: 'rgba(255,255,255,0.08)',
          ...(Platform.OS === 'web' ? { height: 72, paddingTop: 6, paddingBottom: 8 } : {}),
        },
        tabBarActiveTintColor: T.accent,
        tabBarInactiveTintColor: T.text2,
        tabBarLabelStyle: { fontSize: TYPE.cap, fontWeight: '700' },
        tabBarAllowFontScaling: false, // four tabs: a scaled label truncates; page text still scales
        sceneStyle: { backgroundColor: T.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab(t('tabPlanner'), t('tabPlannerShort'), 'options-outline', 'options')} />
      <Tabs.Screen name="next-buy" options={tab(t('tabNextBuy'), t('tabNextShort'), 'trending-up-outline', 'trending-up')} />
      <Tabs.Screen name="saved" options={tab(t('tabSaved'), t('tabSavedShort'), 'bookmark-outline', 'bookmark')} />
      <Tabs.Screen name="about" options={tab(t('tabAbout'), t('tabAbout'), 'information-circle-outline', 'information-circle')} />
    </Tabs>
  );
}
