import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { AttrBar, Btn, Card, H, P, Pill, Progress, Screen, mono } from '@/components/ui';
import { T } from '@/constants/theme';
import { HIT, TYPE } from '@/constants/type';
import { ALL_ATTRIBUTES, ATTRIBUTE_GROUPS } from '@/lib/attributes';
import { draftToState, moveItem } from '@/lib/builds';
import { COST_PER_POINT, nextBuy } from '@/lib/gates';
import { useStore } from '@/lib/store';

export default function NextBuy() {
  const { draft, update, tr } = useStore();
  const { t, attr } = tr;
  const out = nextBuy(draftToState(draft, ATTRIBUTE_GROUPS));
  const pick = out.in_priority_order[0];
  const rest = out.in_priority_order.slice(1);
  const notInPriority = ALL_ATTRIBUTES.filter((n) => !draft.priority.includes(n));
  const setPriority = (fn: (p: string[]) => string[]) => update((d) => ({ ...d, priority: fn(d.priority) }));
  const cost = t('costPerPoint', { v: COST_PER_POINT === null ? t('costUnknown') : COST_PER_POINT });

  return (
    <Screen title={t('tabNextBuy')}>
      {pick ? (
        <Card key="pick" tone="hero">
          <View accessible accessibilityLabel={t('buyNextA11y', { attr: attr(pick.attr), now: pick.now, cap: pick.cap })} style={{ gap: 14 }}>
            <View style={styles.pickHead}>
              <View style={styles.badge}>
                <Text style={[mono, styles.badgeNum]} allowFontScaling={false}>1</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.kicker}>{t('topPick')}</Text>
                <Text style={styles.pick}>{attr(pick.attr)}</Text>
              </View>
            </View>
            <AttrBar now={pick.now} cap={pick.cap} />
            <View style={styles.leftRow}>
              <Text style={[mono, styles.disp]} allowFontScaling={false}>{pick.cap - pick.now}</Text>
              <Text style={styles.unit}>{t('leftWord')}</Text>
            </View>
            <Text style={styles.support}>{t('roomLine', { now: pick.now, cap: pick.cap, left: pick.cap - pick.now })}</Text>
          </View>
          <Text style={styles.support}>{cost}</Text>
        </Card>
      ) : (
        <Card key="none" style={{ alignItems: 'flex-start' }}>
          <Ionicons name="trending-up" size={28} color={T.text2} />
          <H>{t('buyNext')}</H>
          <P dim>{draft.priority.length === 0 ? t('addPriority') : t('nothingToBuy')}</P>
          <Text style={styles.support}>{cost}</Text>
        </Card>
      )}

      {rest.length > 0 && (
        <Card key="rank" style={{ padding: 0, gap: 0 }}>
          <View style={{ padding: 16, paddingBottom: 8 }}>
            <H>{t('ranking')}</H>
          </View>
          {rest.map((r, i) => (
            <View key={r.attr} style={[styles.rank, styles.rule]}>
              <Text style={[mono, styles.rankNum]}>{i + 2}</Text>
              <View style={{ flex: 1, gap: 8, minWidth: 0 }}>
                <View style={styles.rankHead}>
                  <Text style={styles.rankName}>{attr(r.attr)}</Text>
                  <Text style={[mono, styles.rankRoom]}>{t('ofLine', { cur: r.now, cap: r.cap })}</Text>
                </View>
                <Progress pct={(r.now / r.cap) * 100} h={6} color={T.text2} />
              </View>
            </View>
          ))}
        </Card>
      )}

      <Card key="prio" style={{ padding: 0, gap: 0 }}>
        <View style={{ padding: 16, gap: 6 }}>
          <H>{t('priorityOrder')}</H>
          <P dim>{t('priorityHelp')}</P>
          {draft.priority.length === 0 && <P dim>{t('empty')}</P>}
        </View>
        {draft.priority.map((n, i) => {
          const cur = draft.current[n];
          const cap = draft.cap[n];
          const ok = cur !== undefined && cap !== undefined;
          return (
            <View key={n} style={[styles.prow, styles.rule]}>
              <Text style={[mono, styles.rankNum]}>{i + 1}</Text>
              <View style={styles.pname}>
                <Text style={styles.rankName}>{attr(n)}</Text>
                {ok ? <Text style={[mono, styles.small]}>{t('ofLine', { cur, cap })}</Text> : <Pill label={t('needsBoth')} tone="dim" />}
              </View>
              <View style={styles.ctrls}>
                <Btn label={t('up')} icon="chevron-up" iconOnly kind="ghost" disabled={i === 0} hint={t('moveUp', { n: attr(n) })} onPress={() => setPriority((p) => moveItem(p, i, -1))} />
                <Btn label={t('down')} icon="chevron-down" iconOnly kind="ghost" disabled={i === draft.priority.length - 1} hint={t('moveDown', { n: attr(n) })} onPress={() => setPriority((p) => moveItem(p, i, 1))} />
                <Btn label={t('remove')} icon="close" iconOnly kind="ghost" hint={t('removeHint', { n: attr(n) })} onPress={() => setPriority((p) => p.filter((x) => x !== n))} />
              </View>
            </View>
          );
        })}
      </Card>

      <Card key="add">
        <H>{t('addToPriority')}</H>
        <View style={styles.chips}>
          {notInPriority.map((n) => (
            <Btn key={n} label={attr(n)} icon="add" kind="ghost" hint={t('addHint', { n: attr(n) })} onPress={() => setPriority((p) => [...p, n])} />
          ))}
          {notInPriority.length === 0 && <P dim>{t('allInList')}</P>}
        </View>
      </Card>

      <P dim>{t('costNote')}</P>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pickHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  badge: { width: 56, height: 56, borderRadius: 28, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  badgeNum: { color: T.accentText, fontSize: TYPE.head, fontWeight: '800' },
  kicker: { color: T.accent, fontSize: TYPE.sm, fontWeight: '700' },
  pick: { color: T.text, fontSize: TYPE.head, fontWeight: '800', letterSpacing: -0.4, lineHeight: 34 },
  leftRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  disp: { color: T.accent, fontSize: TYPE.disp, fontWeight: '800', letterSpacing: -1, lineHeight: 50 },
  unit: { color: T.text2, fontSize: TYPE.base },
  support: { color: T.text2, fontSize: TYPE.sm, lineHeight: 20 },
  rule: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rankNum: { color: T.text2, width: 24, fontSize: TYPE.title, fontWeight: '700', textAlign: 'center' },
  rankHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  rankName: { color: T.text, fontSize: TYPE.base, fontWeight: '700', flexShrink: 1 },
  rankRoom: { color: T.text2, fontSize: TYPE.sm },
  prow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, paddingVertical: 10, minHeight: HIT + 20 },
  pname: { flex: 1, minWidth: 130, gap: 4 },
  small: { color: T.text2, fontSize: TYPE.sm },
  ctrls: { flexDirection: 'row', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
