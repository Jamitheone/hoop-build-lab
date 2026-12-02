import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Btn, Card, GateRing, H, Screen, mono, type Tick } from '@/components/ui';
import { T } from '@/constants/theme';
import { TYPE } from '@/constants/type';
import { gateUnlocked } from '@/lib/gates';
import { effectiveTarget } from '@/lib/planner';
import { useStore } from '@/lib/store';

const when = (iso: string, lang: string) => (iso ? new Date(iso).toLocaleDateString(lang) : '');

export default function Saved() {
  const { builds, load, remove, gates, tr } = useStore();
  const { t, lang, build } = tr;
  const router = useRouter();

  return (
    <Screen title={t('tabSaved')}>
      {builds.length === 0 && (
        <Card key="empty" style={styles.empty}>
          <GateRing ticks={gates.map(() => 'locked' as Tick)} size={112}>
            <Ionicons name="bookmark-outline" size={30} color={T.text2} />
          </GateRing>
          <View style={{ gap: 6, alignItems: 'center' }}>
            <H>{t('nothingSaved')}</H>
            <Text style={styles.emptyBody}>{t('nothingSavedBody')}</Text>
          </View>
          <View style={{ alignSelf: 'stretch' }}>
            <Btn label={t('openPlanner')} icon="options" onPress={() => router.navigate('/')} />
          </View>
        </Card>
      )}
      {builds.map((b) => {
        const tgtVals = effectiveTarget(b.current, b.target);
        const ticks: Tick[] = gates.map((g) => (gateUnlocked(b.current, g) ? 'now' : gateUnlocked(tgtVals, g) ? 'target' : 'locked'));
        const now = ticks.filter((x) => x === 'now').length;
        const tgt = gates.filter((g) => gateUnlocked(tgtVals, g)).length; // same count the old list used
        return (
          <Card key={b.id}>
            <View style={styles.head}>
              <GateRing ticks={ticks} size={76}>
                {gates.length > 0 ? (
                  <Text style={[mono, styles.num]} allowFontScaling={false}>{now}</Text>
                ) : (
                  <Ionicons name="bookmark-outline" size={22} color={T.text2} />
                )}
              </GateRing>
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text style={styles.name}>{build(b.name)}</Text>
                <Text style={styles.line}>
                  {gates.length === 0
                    ? t('savedLineNoGates', { date: when(b.savedAt, lang) })
                    : t('savedLineOf', { now, total: gates.length, tgt, date: when(b.savedAt, lang) })}
                </Text>
              </View>
            </View>
            <View style={styles.actions}>
              <View style={{ flex: 1 }}>
                <Btn
                  label={t('load')}
                  icon="enter-outline"
                  hint={t('loadHint', { name: build(b.name) })}
                  onPress={() => {
                    load(b.id);
                    router.navigate('/');
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Btn
                  label={t('del')}
                  kind="danger"
                  icon="trash-outline"
                  hint={t('delHint', { name: build(b.name) })}
                  onPress={() =>
                    Alert.alert(t('delTitle', { name: build(b.name) }), t('delBody'), [
                      { text: t('cancel'), style: 'cancel' },
                      { text: t('del'), style: 'destructive', onPress: () => remove(b.id) },
                    ])
                  }
                />
              </View>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 20, paddingVertical: 32, borderStyle: 'dashed', borderColor: T.edge },
  emptyBody: { color: T.text2, fontSize: TYPE.base, lineHeight: 23, textAlign: 'center', maxWidth: 280 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  num: { color: T.text, fontSize: TYPE.title, fontWeight: '800' },
  name: { color: T.text, fontSize: TYPE.title, fontWeight: '700', letterSpacing: -0.2 },
  line: { color: T.text2, fontSize: TYPE.sm, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10 },
});
