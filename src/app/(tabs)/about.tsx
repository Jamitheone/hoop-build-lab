import Constants from 'expo-constants';
import { StyleSheet, Text, View } from 'react-native';

import { Card, GateRing, H, P, Screen, Segmented, mono, type Tick } from '@/components/ui';
import { T } from '@/constants/theme';
import { TYPE } from '@/constants/type';
import { useStore } from '@/lib/store';

// The mark is decorative: twelve ticks, nine solid, two outlined, one dim. It is not tied to the user's gates (the app ships with none).
const MARK: Tick[] = Array.from({ length: 12 }, (_, i): Tick => (i < 9 ? 'now' : i < 11 ? 'target' : 'locked'));

export default function About() {
  const { tr, lang, setLang } = useStore();
  const { t } = tr;
  return (
    <Screen title={t('tabAbout')}>
      <Card key="id" tone="hero" style={styles.id}>
        <GateRing ticks={MARK} size={88} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={styles.app} accessibilityRole="header">{t('appName')}</Text>
          <Text style={styles.sub}>{t('subtitle')}</Text>
          <Text style={[mono, styles.ver]}>{t('version', { v: Constants.expoConfig?.version ?? '1.0.0' })}</Text>
        </View>
      </Card>
      <Card key="lang">
        <H>{t('language')}</H>
        <Segmented
          buttons
          a11y={t('language')}
          value={lang}
          onChange={setLang}
          options={[
            { key: 'en', label: 'EN', a11y: t('langEn') },
            { key: 'es', label: 'ES', a11y: t('langEs') },
          ]}
        />
      </Card>
      <Card key="how">
        <H>{t('hHow')}</H>
        {(['how0', 'how1', 'how2', 'how3'] as const).map((k, i) => (
          <View key={k} style={styles.step}>
            <Text style={[mono, styles.stepNum]}>{i + 1}</Text>
            <Text style={styles.stepText}>{t(k)}</Text>
          </View>
        ))}
      </Card>
      <Card key="disc">
        <H>{t('hDisclaimer')}</H>
        <P>{t('disclaimer')}</P>
      </Card>
      <Card key="priv">
        <H>{t('hPrivacy')}</H>
        <P>{t('privacy')}</P>
      </Card>
      <Card key="acc">
        <H>{t('hAccuracy')}</H>
        <P dim>{t('accuracy')}</P>
        <P dim>{t('costNote')}</P>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  id: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  app: { color: T.text, fontSize: TYPE.head, fontWeight: '800', letterSpacing: -0.4, lineHeight: 34 },
  sub: { color: T.text, fontSize: TYPE.base },
  ver: { color: T.text2, fontSize: TYPE.sm },
  step: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  stepNum: { color: T.text, fontSize: TYPE.title, fontWeight: '800', width: 22, textAlign: 'center', lineHeight: 23 },
  stepText: { color: T.text2, fontSize: TYPE.base, lineHeight: 23, flex: 1 },
});
