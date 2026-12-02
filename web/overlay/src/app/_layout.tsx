import '@/webShim';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { T } from '@/constants/theme';
import { StoreProvider, useStore } from '@/lib/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

const PRIVACY = 'https://thestaleysocial.com/hoopbuildlab/privacy';
const FOOT = {
  en: { privacy: 'Privacy', note: 'On the web, your data stays in this browser. Clearing site data removes it.' },
  es: { privacy: 'Privacidad', note: 'En la web, tus datos se quedan en este navegador. Borrar los datos del sitio los elimina.' },
};

function Footer() {
  const { lang } = useStore().tr;
  const f = FOOT[lang];
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <View style={{ alignItems: 'center', paddingTop: 6, paddingBottom: 2, paddingHorizontal: 12, backgroundColor: T.s1, borderTopWidth: 1, borderTopColor: T.s3 }}>
      <Text style={{ color: T.text2, fontSize: 12, textAlign: 'center', lineHeight: 17 }}>{f.note}</Text>
      <Pressable accessibilityRole="link" {...({ href: PRIVACY, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' } } as object)} style={{ minHeight: 32, justifyContent: 'center', paddingHorizontal: 10 }}>
        <Text style={{ color: T.accent, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' }}>{f.privacy}</Text>
      </Pressable>
    </View>
  );
}

function Gate() {
  const { ready } = useStore();
  const { width } = useWindowDimensions();
  const wide = width > 600;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: T.bg }} />;
  const stack = <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: T.bg } }} />;
  if (Platform.OS !== 'web') return stack;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#06080b' }}>
      <View testID="column" style={[{ flex: 1, width: '100%', maxWidth: 440, overflow: 'hidden', backgroundColor: T.bg }, wide && ({ maxHeight: 860, marginVertical: 24, borderRadius: 24, borderWidth: 1, borderColor: T.s3, boxShadow: '0 20px 60px rgba(0,0,0,0.6)' } as object)]}>
        <View style={{ flex: 1 }}>{stack}</View>
        <Footer />
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="light" />
      <Gate />
    </StoreProvider>
  );
}
