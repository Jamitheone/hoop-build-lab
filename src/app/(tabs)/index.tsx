import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { AttrBar, Btn, Card, Chip, GateRing, H, P, Pill, Progress, Screen, Segmented, Stepper, Well, mono, type Tick } from '@/components/ui';
import { GATE_ERR_KEY, Tr } from '@/constants/i18n';
import { T } from '@/constants/theme';
import { HIT, R, TYPE } from '@/constants/type';
import { ATTRIBUTE_GROUPS, MAX_ATTR } from '@/lib/attributes';
import { MAX_GATES, MAX_NAME, MAX_REQS, ReqRow, buildGate } from '@/lib/builds';
import { COST_PER_POINT, Gate, GateMode } from '@/lib/gates';
import { GateStatus, nextGate, planGates, targetsOverCap } from '@/lib/planner';
import { useStore } from '@/lib/store';

type View_ = 'attrs' | 'gates';

const tickOf = (g: GateStatus): Tick => (g.metNow ? 'now' : g.metAtTarget ? 'target' : !g.reachable ? 'bad' : 'locked');

function statusPill(g: GateStatus, t: Tr['t']) {
  if (g.metNow) return <Pill label={t('metNow')} tone="ok" />;
  if (g.metAtTarget) return <Pill label={t('metTarget')} tone="accent" />;
  if (!g.reachable) return <Pill label={t('aboveCaps')} tone="bad" />;
  return <Pill label={t('locked')} tone="dim" />;
}

function Legend({ t }: { t: Tr['t'] }) {
  return (
    <View style={styles.legend} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={styles.legendItem}>
        <View style={{ width: 20, height: 8, borderRadius: 4, backgroundColor: T.accent }} />
        <Text style={styles.legendText}>{t('legendNow')}</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: T.text }} />
        <Text style={styles.legendText}>{t('legendCap')}</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: T.accent }} />
        <Text style={styles.legendText}>{t('legendTarget')}</Text>
      </View>
    </View>
  );
}

const blankRow = (): ReqRow => ({ attr: null, value: undefined });

/** Add-a-gate card. Each requirement row has an attribute chip that opens a chip picker, and a number well for the value. */
function AddGate({ gates, onAdd, tr }: { gates: Gate[]; onAdd: (g: Gate) => void; tr: Tr }) {
  const { t, attr, group } = tr;
  const [name, setName] = useState('');
  const [rows, setRows] = useState<ReqRow[]>([blankRow()]);
  const [mode, setMode] = useState<GateMode>('any');
  const [picking, setPicking] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [focus, setFocus] = useState(false);

  const setRow = (i: number, patch: Partial<ReqRow>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setMsg(null);
  };

  const submit = () => {
    const res = buildGate(gates, name, rows, mode);
    if ('error' in res) {
      setMsg({ text: t(GATE_ERR_KEY[res.error], { max: res.error === 'nameLong' ? MAX_NAME : res.error === 'full' ? MAX_GATES : MAX_ATTR }), ok: false });
      return;
    }
    onAdd(res.gate);
    setName('');
    setRows([blankRow()]);
    setMode('any');
    setPicking(null);
    setMsg({ text: t('gateAdded', { name: res.gate.name }), ok: true });
  };

  return (
    <Card key="add">
      <H>{t('addGateTitle')}</H>
      <P dim>{t('addGateHelp', { max: MAX_GATES })}</P>
      <TextInput
        style={[styles.name, name === '' && styles.nameEmpty, focus && styles.nameFocus]}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setMsg(null);
        }}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        placeholder={t('gateName')}
        placeholderTextColor={T.text3}
        maxLength={MAX_NAME}
        returnKeyType="done"
        accessibilityLabel={t('gateName')}
        maxFontSizeMultiplier={1.4}
      />
      {rows.map((r, i) => (
        <View key={i} style={styles.req}>
          <View style={styles.reqHead}>
            <Text style={styles.reqTitle} accessibilityRole="header">{t('requirementN', { n: i + 1 })}</Text>
            {rows.length > 1 && (
              <Btn
                label={t('removeReq')}
                kind="ghost"
                icon="close"
                iconOnly
                hint={t('removeReqHint', { n: i + 1 })}
                onPress={() => {
                  setRows((x) => x.filter((_, j) => j !== i));
                  setPicking(null);
                  setMsg(null);
                }}
              />
            )}
          </View>
          <View style={styles.reqLine}>
            <View style={styles.reqAttr}>
              <Text style={styles.cap} importantForAccessibility="no" maxFontSizeMultiplier={1.4}>{t('chooseAttr')}</Text>
              <Btn
                label={r.attr ? attr(r.attr) : t('chooseAttr')}
                kind="ghost"
                icon={picking === i ? 'chevron-up' : 'chevron-down'}
                hint={t('chooseAttrHint', { n: i + 1 })}
                onPress={() => setPicking(picking === i ? null : i)}
              />
            </View>
            <View style={styles.reqValue}>
              <Well label={t('valueNeeded')} value={r.value} onChange={(v) => setRow(i, { value: v })} a11y={t('valueNeededA11y', { n: i + 1 })} />
            </View>
          </View>
          {picking === i && (
            <View style={styles.picker}>
              {ATTRIBUTE_GROUPS.map((g) => (
                <View key={g.group} style={{ gap: 8 }}>
                  <Text style={styles.groupSmall}>{group(g.group)}</Text>
                  <View style={styles.chips}>
                    {g.names.map((n) => (
                      <Chip
                        key={n}
                        label={attr(n)}
                        selected={r.attr === n}
                        hint={t('useAttrHint', { a: attr(n), n: i + 1 })}
                        onPress={() => {
                          setRow(i, { attr: n });
                          setPicking(null);
                        }}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
      {rows.length < MAX_REQS && (
        <Btn
          label={t('addReq')}
          kind="ghost"
          icon="add"
          hint={t('addReqHint')}
          onPress={() => {
            setRows((x) => [...x, blankRow()]);
            setMsg(null);
          }}
        />
      )}
      {rows.length >= 2 && (
        <View style={{ gap: 10 }}>
          <P dim>{t('modeHelp')}</P>
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m);
              setMsg(null);
            }}
            options={[
              { key: 'any', label: t('modeAny') },
              { key: 'all', label: t('modeAll') },
            ]}
          />
        </View>
      )}
      {msg && (
        <View style={styles.msgRow} accessibilityLiveRegion="polite">
          <Ionicons name={msg.ok ? 'checkmark-circle' : 'alert-circle'} size={20} color={msg.ok ? T.ok : T.bad} />
          <Text style={[styles.msg, { color: msg.ok ? T.ok : T.bad }]}>{msg.text}</Text>
        </View>
      )}
      <Btn label={t('addGateBtn')} icon="add-circle" onPress={submit} />
    </Card>
  );
}

export default function Planner() {
  const { draft, update, reset, saveCurrent, gates, addGate, removeGate, tr } = useStore();
  const { t, attr, group, gate } = tr;
  const [view, setView] = useState<View_>('attrs');
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);

  const statuses = useMemo(() => planGates(draft.current, draft.target, draft.cap, gates), [draft, gates]);
  const next = nextGate(statuses);
  const metNow = statuses.filter((x) => x.metNow).length;
  const metTarget = statuses.filter((x) => x.metAtTarget).length;
  const over = targetsOverCap(draft.target, draft.cap);
  const hasAny = Object.keys(draft.current).length > 0;
  const none = statuses.length === 0;

  const set = (kind: 'current' | 'cap' | 'target', attr: string, v: number | undefined) =>
    update((d) => {
      const m = { ...d[kind] };
      if (v === undefined) delete m[attr];
      else m[attr] = v;
      return { ...d, [kind]: m };
    });

  const open = next ? next.needs.filter((n) => !n.aboveCap).sort((a, b) => a.gap - b.gap) : [];
  const shown = next ? open.slice(0, next.gate.mode === 'all' ? 9 : 1) : [];
  const nextText = shown.map((n) => `${attr(n.stat)} ${n.have} ${t('toWord')} ${n.need}`).join(t('and'));
  const have = shown.reduce((a, n) => a + n.have, 0);
  const need = shown.reduce((a, n) => a + n.need, 0);
  const nextPct = need > 0 ? Math.round((have / need) * 100) : 0;

  const items: ReactNode[] = [];
  const sticky: number[] = [];
  const push = (el: ReactNode, pin = false) => {
    if (pin) sticky.push(items.length);
    items.push(el);
  };

  const cost = t('costPerPoint', { v: COST_PER_POINT === null ? t('costUnknown') : COST_PER_POINT });

  push(
    <Card key="hero" tone="hero">
      <View style={styles.heroTop}>
        <GateRing ticks={statuses.map(tickOf)} size={120}>
          {none ? (
            <Ionicons name="add" size={32} color={T.text2} />
          ) : (
            <Text style={[mono, styles.ringNum]} allowFontScaling={false}>
              {metNow}
              <Text style={styles.ringOf}>/{statuses.length}</Text>
            </Text>
          )}
        </GateRing>
        <View style={styles.heroSide}>
          {!none && hasAny && next ? (
            <View accessible accessibilityLabel={t('nextGateA11y', { name: gate(next.gate.name), n: next.pointsToGo ?? 0 })}>
              <Text style={styles.kicker}>{t('nextGate')}</Text>
              <Text style={[mono, styles.disp]} allowFontScaling={false}>
                {next.pointsToGo ?? 0}
              </Text>
              <Text style={styles.heroUnit}>{t('pointsLeft')}</Text>
            </View>
          ) : (
            <View>
              {none || !hasAny ? <Text style={styles.kicker}>{t('startHere')}</Text> : null}
              <Text style={styles.heroEmpty}>
                {none ? t('noGatesYet') : !hasAny ? t('enterCurrent') : metNow === statuses.length ? t('allMet') : t('noGate')}
              </Text>
            </View>
          )}
        </View>
      </View>
      {!none && hasAny && next ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.nextName}>{gate(next.gate.name)}</Text>
          <P dim>{t(next.pointsToGo === 1 ? 'toGo1' : 'toGoN', { n: next.pointsToGo ?? 0, text: nextText })}</P>
          <Progress pct={nextPct} h={10} />
        </View>
      ) : null}
      {none ? <Btn label={t('addGateBtn')} icon="add" onPress={() => setView('gates')} /> : null}
      <View style={styles.rule} />
      <View style={{ gap: 2 }}>
        {!none ? <Text style={styles.support}>{t(statuses.length === 1 ? 'gatesSummary1' : 'gatesSummary', { a: metNow, b: statuses.length, c: metTarget })}</Text> : null}
        <Text style={styles.support}>{cost}</Text>
      </View>
    </Card>,
  );

  push(
    <Segmented
      key="seg"
      value={view}
      onChange={setView}
      options={[
        { key: 'attrs', label: t('segAttrs') },
        { key: 'gates', label: t('segGates') },
      ]}
    />,
  );

  if (view === 'attrs') {
    push(
      <View key="help" style={{ gap: 10 }}>
        <P dim>{t('capHelp')}</P>
        <Legend t={t} />
        {over.length > 0 && <P live>{t('overCap', { list: over.map(attr).join(', ') })}</P>}
      </View>,
    );
    for (const g of ATTRIBUTE_GROUPS) {
      const filled = g.names.filter((n) => draft.current[n] !== undefined).length;
      push(
        <View key={`h-${g.group}`} style={styles.groupHead}>
          <Text style={styles.groupName} accessibilityRole="header">
            {group(g.group)}
          </Text>
          <Text style={styles.groupMeta}>{t('filledOf', { a: filled, b: g.names.length })}</Text>
        </View>,
        true,
      );
      push(
        <Card key={`c-${g.group}`} style={{ padding: 0, gap: 0 }}>
          {g.names.map((n, i) => {
            const cur = draft.current[n];
            const cap = draft.cap[n];
            const tgt = draft.target[n];
            const delta = tgt !== undefined && tgt > (cur ?? 0) ? tgt - (cur ?? 0) : 0;
            return (
              <View key={n} style={[styles.row, i > 0 && styles.rowRule]}>
                <View style={styles.rowHead}>
                  <Text style={[styles.attr, cur === undefined && { color: T.text2 }]}>{attr(n)}</Text>
                  {delta > 0 ? <Text style={[mono, styles.delta]}>+{delta}</Text> : null}
                </View>
                <AttrBar now={cur} cap={cap} target={tgt} />
                <View style={styles.controls}>
                  <Stepper
                    label={t('current')}
                    value={cur}
                    onChange={(v) => set('current', n, v)}
                    a11y={t('currentA11y', { n: attr(n) })}
                    decHint={t('decHint', { n: attr(n) })}
                    incHint={t('incHint', { n: attr(n) })}
                  />
                  <Well label={t('cap')} value={cap} onChange={(v) => set('cap', n, v)} a11y={t('capA11y', { n: attr(n) })} />
                  <Well label={t('target')} value={tgt} onChange={(v) => set('target', n, v)} a11y={t('targetA11y', { n: attr(n) })} />
                </View>
              </View>
            );
          })}
        </Card>,
      );
    }
    push(
      <Btn
        key="clear"
        label={t('clearAll')}
        kind="danger"
        icon="trash-outline"
        onPress={() =>
          Alert.alert(t('clearTitle'), t('clearBody'), [
            { text: t('cancel'), style: 'cancel' },
            { text: t('clear'), style: 'destructive', onPress: reset },
          ])
        }
      />,
    );
  } else {
    push(<AddGate key="add" gates={gates} onAdd={addGate} tr={tr} />);
    if (none) {
      push(
        <Card key="empty" style={styles.empty}>
          <GateRing ticks={[]} size={96}>
            <Ionicons name="lock-closed-outline" size={26} color={T.text2} />
          </GateRing>
          <View style={{ gap: 6, alignItems: 'center' }}>
            <H>{t('noGatesTitle')}</H>
            <Text style={styles.emptyBody}>{t('noGatesBody')}</Text>
          </View>
        </Card>,
      );
    } else {
      push(
        <Card key="gates" style={{ padding: 0, gap: 0 }}>
          {statuses.map((g, i) => {
            const isNext = next?.gate.name === g.gate.name;
            const icon = g.metNow ? 'checkmark-circle' : g.metAtTarget ? 'radio-button-on' : !g.reachable ? 'alert-circle' : 'lock-closed';
            const color = g.metNow ? T.ok : g.metAtTarget ? T.accent : !g.reachable ? T.bad : T.text2;
            return (
              <View key={g.gate.name} style={[styles.gate, i > 0 && styles.rowRule, isNext && styles.gateNext]}>
                <Ionicons name={icon} size={24} color={color} style={{ marginTop: 1 }} />
                <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
                  <Text style={styles.gateName}>{gate(g.gate.name)}</Text>
                  <View style={styles.pills}>
                    {statusPill(g, t)}
                    {isNext ? <Pill label={t('nextGate')} tone="accent" /> : null}
                  </View>
                  <P dim>{g.gate.mode === 'all' ? t('needsAll') : g.gate.need.length > 1 ? t('needsAny') : t('needs')}</P>
                  {g.needs.map((n) => (
                    <View key={n.stat} style={{ gap: 6 }}>
                      <Text style={[styles.need, n.aboveCap && { color: T.bad }]}>
                        {t('needLine', { stat: attr(n.stat), have: n.have, need: n.need })}
                        {n.gap > 0 ? t('toGoSuffix', { gap: n.gap }) : t('metSuffix')}
                        {n.aboveCap ? t('aboveCapSuffix') : ''}
                      </Text>
                      <Progress pct={Math.min(100, (n.have / n.need) * 100)} h={6} color={n.aboveCap ? T.bad : n.gap === 0 ? T.ok : T.accent} />
                    </View>
                  ))}
                  <View style={styles.gateActions}>
                    <Btn
                      label={t('remove')}
                      kind="danger"
                      icon="trash-outline"
                      hint={t('removeGateHint', { name: g.gate.name })}
                      onPress={() =>
                        Alert.alert(t('removeGateTitle', { name: g.gate.name }), t('removeGateBody'), [
                          { text: t('cancel'), style: 'cancel' },
                          { text: t('remove'), style: 'destructive', onPress: () => removeGate(g.gate.name) },
                        ])
                      }
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </Card>,
      );
    }
  }

  push(
    <Card key="save">
      <H>{t('saveThis')}</H>
      <TextInput
        style={styles.name}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setSaved(false);
        }}
        placeholder={t('buildName')}
        placeholderTextColor={T.text3}
        maxLength={40}
        returnKeyType="done"
        accessibilityLabel={t('buildName')}
        maxFontSizeMultiplier={1.4}
      />
      <Btn
        label={t('saveBuild')}
        icon="bookmark"
        onPress={() => {
          saveCurrent(name);
          setName('');
          setSaved(true);
        }}
      />
      {saved && <P dim live>{t('savedMsg')}</P>}
    </Card>,
  );

  return (
    <Screen title={t('tabPlanner')} sticky={sticky}>
      {items}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  heroSide: { flex: 1, minWidth: 0 },
  ringNum: { color: T.text, fontSize: TYPE.title, fontWeight: '800' },
  ringOf: { color: T.text2, fontSize: TYPE.sm, fontWeight: '600' },
  kicker: { color: T.accent, fontSize: TYPE.sm, fontWeight: '700' },
  disp: { color: T.accent, fontSize: TYPE.disp, fontWeight: '800', lineHeight: 50, letterSpacing: -1 },
  heroUnit: { color: T.text2, fontSize: TYPE.sm },
  heroEmpty: { color: T.text, fontSize: TYPE.base, lineHeight: 23, marginTop: 4 },
  nextName: { color: T.text, fontSize: TYPE.title, fontWeight: '700', letterSpacing: -0.2 },
  rule: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  support: { color: T.text2, fontSize: TYPE.sm, lineHeight: 20 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendText: { color: T.text2, fontSize: TYPE.cap },
  groupHead: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', backgroundColor: T.bg, paddingTop: 10, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)', marginBottom: -4,
  },
  groupName: { color: T.text, fontSize: TYPE.title, fontWeight: '800', letterSpacing: -0.2 },
  groupMeta: { color: T.text2, fontSize: TYPE.cap },
  row: { padding: 16, gap: 10 },
  rowRule: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  rowHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  attr: { color: T.text, fontSize: TYPE.base, fontWeight: '700', flexShrink: 1 },
  delta: { color: T.accent, fontSize: TYPE.sm, fontWeight: '700' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' },
  gate: { flexDirection: 'row', gap: 12, padding: 16 },
  gateNext: { backgroundColor: T.accentWash },
  gateName: { color: T.text, fontSize: TYPE.base, fontWeight: '700', lineHeight: 22, flexShrink: 1 },
  gateActions: { flexDirection: 'row', justifyContent: 'flex-start', marginTop: 4 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  need: { color: T.text2, fontSize: TYPE.sm, lineHeight: 20 },
  empty: { alignItems: 'center', gap: 20, paddingVertical: 28, borderStyle: 'dashed', borderColor: T.edge },
  emptyBody: { color: T.text2, fontSize: TYPE.base, lineHeight: 23, textAlign: 'center', maxWidth: 300 },
  name: {
    minHeight: HIT, borderRadius: R.ctl, backgroundColor: T.s2, color: T.text, fontSize: TYPE.base, paddingHorizontal: 14, borderWidth: 1.5,
    borderColor: T.edge,
  },
  nameEmpty: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  nameFocus: { borderColor: T.accent, borderStyle: 'solid', backgroundColor: T.s2 },
  req: { gap: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  reqHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 28 },
  reqTitle: { color: T.text, fontSize: TYPE.sm, fontWeight: '700' },
  reqLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' },
  reqAttr: { flex: 2, minWidth: 160 },
  reqValue: { flex: 1, minWidth: 96 },
  cap: { color: T.text2, fontSize: TYPE.cap, marginBottom: 4 },
  picker: { gap: 14, backgroundColor: T.bg, borderRadius: R.ctl, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  groupSmall: { color: T.text2, fontSize: TYPE.cap, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  msg: { fontSize: TYPE.sm, lineHeight: 20, fontWeight: '600', flex: 1 },
});
