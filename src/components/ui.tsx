import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HIT, MONO, R, TYPE } from '@/constants/type';
import { T, tickGeometry } from '@/constants/theme';
import { MAX_ATTR } from '@/lib/attributes';
import { parseAttr } from '@/lib/builds';

const HAIR = 'rgba(255,255,255,0.07)';

// One shared subscription: many buttons read this, so the OS setting is listened to once.
let reduceNow = false;
let reduceInit = false;
const reduceListeners = new Set<(v: boolean) => void>();
function setReduce(v: boolean) {
  reduceNow = v;
  reduceListeners.forEach((f) => f(v));
}
export function useReduceMotion(): boolean {
  const [reduce, setReduceState] = useState(reduceNow);
  useEffect(() => {
    if (!reduceInit) {
      reduceInit = true;
      AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
      AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    }
    reduceListeners.add(setReduceState);
    setReduceState(reduceNow);
    return () => {
      reduceListeners.delete(setReduceState);
    };
  }, []);
  return reduce;
}

/** Android edge-to-edge does not resize for the keyboard: returns how far the keyboard overlaps the bottom of `ref`'s view. */
function useKeyboardOverlap(ref: React.RefObject<View | null>): number {
  const [pad, setPad] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      ref.current?.measureInWindow((_x, y, _w, h) => setPad(Math.max(0, y + h - e.endCoordinates.screenY)));
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setPad(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ref]);
  return pad;
}

/** Page shell. `sticky` lists child indexes (of the children array, title not counted) that pin while scrolling. */
export function Screen({ children, title, sticky }: { children: ReactNode; title?: string; sticky?: number[] }) {
  const kids = Children.toArray(children);
  const off = title ? 1 : 0;
  const box = useRef<View>(null);
  const kb = useKeyboardOverlap(box);
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View ref={box} collapsable={false} style={{ flex: 1, paddingBottom: kb }}>
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        // ponytail: pinned headers are web only. On the iPhone simulator (11/26) the Attributes and Gates switch ignored taps
        // with them on and answered with them off. Cause not pinned down: re-enable after a check on a real phone.
        stickyHeaderIndices={Platform.OS === 'web' ? sticky?.map((i) => i + off) : undefined}
      >
        {title ? (
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={1.4}>
            {title}
          </Text>
        ) : null}
        {kids}
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'hero' }) {
  return <View style={[s.card, tone === 'hero' && s.hero, style]}>{children}</View>;
}

export function H({ children }: { children: ReactNode }) {
  return (
    <Text style={s.h} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** live: announce the line to screen readers when it appears (status and warning messages). */
export function P({ children, dim, live }: { children: ReactNode; dim?: boolean; live?: boolean }) {
  return (
    <Text style={[s.p, dim && { color: T.text2 }]} accessibilityLiveRegion={live ? 'polite' : undefined}>
      {children}
    </Text>
  );
}

export function Pill({ label, tone }: { label: string; tone: 'ok' | 'accent' | 'bad' | 'dim' }) {
  const color = tone === 'ok' ? T.ok : tone === 'accent' ? T.accent : tone === 'bad' ? T.bad : T.text2;
  return (
    <View style={[s.pill, { borderColor: color }]}>
      <Text style={[s.pillText, { color }]}>{label}</Text>
    </View>
  );
}

type IconName = keyof typeof Ionicons.glyphMap;

export function Btn({ label, onPress, kind = 'solid', disabled, hint, selected, icon, iconOnly }: {
  label: string; onPress: () => void; kind?: 'solid' | 'ghost' | 'danger'; disabled?: boolean; hint?: string; selected?: boolean;
  icon?: IconName; iconOnly?: boolean;
}) {
  const reduce = useReduceMotion();
  const bg = kind === 'solid' ? T.accent : kind === 'danger' ? 'transparent' : T.s2;
  const fg = kind === 'solid' ? T.accentText : kind === 'danger' ? T.bad : T.text;
  const border = kind === 'solid' ? T.accent : kind === 'danger' ? T.bad : T.edge;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={iconOnly ? hint ?? label : label} // an icon alone has no words, so its name carries the target
      accessibilityHint={iconOnly ? undefined : hint}
      accessibilityState={{ disabled: !!disabled, ...(selected === undefined ? {} : { selected }) }}
      style={({ pressed }) => [
        s.btn,
        iconOnly && s.btnIcon,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed && !reduce ? 0.97 : 1 }] },
      ]}
    >
      {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
      {iconOnly ? null : (
        <Text style={[s.btnText, { color: fg }]} maxFontSizeMultiplier={1.4}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/** A pill-shaped choice for picking one of many. Selected = lifted surface, white outline and a check (amber is kept for progress and primary actions). */
export function Chip({ label, onPress, selected, hint }: { label: string; onPress: () => void; selected?: boolean; hint?: string }) {
  const reduce = useReduceMotion();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        s.chip,
        selected && s.chipOn,
        { transform: [{ scale: pressed && !reduce ? 0.97 : 1 }] },
      ]}
    >
      {selected ? <Ionicons name="checkmark" size={18} color={T.text} /> : null}
      <Text style={[s.chipText, { color: selected ? T.text : T.text2 }]} maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Direct-entry number well. Blank means "not set" and reads as an empty dashed slot. Whole numbers 0 to 99. */
export function Well({ label, value, onChange, a11y, wide }: {
  label?: string; value: number | undefined; onChange: (v: number | undefined) => void; a11y: string; wide?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const empty = value === undefined;
  return (
    <View style={wide ? s.wellWide : s.well}>
      {label ? (
        <Text style={s.cap} importantForAccessibility="no" maxFontSizeMultiplier={1.4}>
          {label}
        </Text>
      ) : null}
      <TextInput
        style={[s.input, empty ? s.inputEmpty : s.inputFull, focus && s.inputFocus]}
        value={empty ? '' : String(value)}
        onChangeText={(t) => onChange(parseAttr(t))}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        keyboardType="number-pad"
        maxLength={3}
        placeholder="-"
        placeholderTextColor={T.text3}
        accessibilityLabel={a11y}
        selectTextOnFocus
        maxFontSizeMultiplier={1.3}
      />
    </View>
  );
}

/** Minus, number, plus. Press and hold repeats after a short delay. */
export function Stepper({ label, value, onChange, a11y, decHint, incHint }: {
  label: string; value: number | undefined; onChange: (v: number | undefined) => void; a11y: string; decHint: string; incHint: string;
}) {
  const latest = useRef(value);
  latest.current = value;
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = undefined;
  };
  useEffect(() => stop, []);
  const bump = (d: number) => {
    const cur = latest.current;
    if (cur === undefined && d < 0) return;
    onChange(Math.max(0, Math.min(MAX_ATTR, (cur ?? 0) + d)));
  };
  const hold = (d: number) => {
    bump(d);
    stop();
    timer.current = setInterval(() => bump(d), 90);
  };
  const step = (icon: IconName, d: number, hint: string, off: boolean) => (
    <Pressable
      onPress={() => bump(d)} // tap and keyboard
      onLongPress={() => hold(d)} // press and hold repeats
      delayLongPress={350}
      onPressOut={stop}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={hint}
      accessibilityState={{ disabled: off }}
      style={({ pressed }) => [s.step, { opacity: off ? 0.35 : 1, backgroundColor: pressed ? T.s3 : T.s2 }]}
    >
      <Ionicons name={icon} size={22} color={T.text} />
    </Pressable>
  );
  return (
    <View style={s.stepper}>
      <Text style={s.cap} importantForAccessibility="no" maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
      <View style={s.stepRow}>
        {step('remove', -1, decHint, value === undefined || value <= 0)}
        <Well value={value} onChange={onChange} a11y={a11y} />
        {step('add', 1, incHint, value !== undefined && value >= MAX_ATTR)}
      </View>
    </View>
  );
}

/** Animated bar fill. Instant under reduce motion. */
function Fill({ pct, color, h }: { pct: number; color: string; h: number }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(pct)).current;
  useEffect(() => {
    if (reduce) v.setValue(pct);
    else Animated.timing(v, { toValue: pct, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pct, reduce, v]);
  const width = v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'], extrapolate: 'clamp' });
  return <Animated.View style={{ height: h, width, backgroundColor: color, borderRadius: R.full }} />;
}

/** Plain progress bar, 0 to 100. */
export function Progress({ pct, color = T.accent, h = 8 }: { pct: number; color?: string; h?: number }) {
  return (
    <View style={{ height: h, borderRadius: R.full, backgroundColor: T.s3, overflow: 'hidden' }} accessible={false}>
      <Fill pct={pct} color={color} h={h} />
    </View>
  );
}

const at = (v: number) => `${(Math.max(0, Math.min(MAX_ATTR, v)) / MAX_ATTR) * 100}%` as const;

/** The attribute bar on a 0 to 99 scale: amber = current, pale amber = planned up to target, white tick = cap, dark zone = above cap. */
export function AttrBar({ now, cap, target }: { now?: number; cap?: number; target?: number }) {
  const planned = target !== undefined && target > (now ?? 0);
  return (
    <View style={s.barBox} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={s.track}>
        {cap !== undefined && cap < MAX_ATTR ? <View style={[s.dead, { left: at(cap) }]} /> : null}
        {planned ? <View style={[s.planned, { left: at(now ?? 0), width: `${((target! - (now ?? 0)) / MAX_ATTR) * 100}%` }]} /> : null}
        <Fill pct={((now ?? 0) / MAX_ATTR) * 100} color={T.accent} h={10} />
      </View>
      {cap !== undefined ? <View style={[s.capTick, { left: at(cap) }]} /> : null}
      {target !== undefined ? <View style={[s.targetDot, { left: at(target) }]} /> : null}
    </View>
  );
}

export type Tick = 'now' | 'target' | 'bad' | 'locked';

/**
 * A ring of ticks, one per gate, drawn with plain views. Solid amber = met now, outlined amber = met at target.
 * Tick width follows the count (see tickGeometry) so 40 ticks stay apart. With no ticks it is a dashed empty ring.
 */
export function GateRing({ ticks, size, children }: { ticks: Tick[]; size: number; children?: ReactNode }) {
  const n = ticks.length;
  const { len, radius, w } = tickGeometry(size, n);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {n === 0 ? (
        <View
          style={{
            position: 'absolute', width: size - len, height: size - len, borderRadius: size, borderWidth: 2, borderStyle: 'dashed', borderColor: T.edge,
          }}
        />
      ) : (
        // A faint track so a few ticks still read as a ring (3 gates looked like stray dashes without it).
        <View style={{ position: 'absolute', width: radius * 2, height: radius * 2, borderRadius: size, borderWidth: 1, borderColor: T.s3 }} />
      )}
      {ticks.map((t, i) => (
        <View
          key={i}
          style={{
            position: 'absolute', left: size / 2 - w / 2, top: size / 2 - len / 2, width: w, height: len, borderRadius: w,
            transform: [{ rotate: `${(360 / n) * i}deg` }, { translateY: -radius }],
            backgroundColor: t === 'now' ? T.accent : t === 'target' ? T.accentSoft : t === 'bad' ? T.bad : T.edge,
            borderWidth: t === 'target' && w >= 4 ? 1 : 0, borderColor: T.accent,
            opacity: t === 'bad' ? 0.35 : t === 'locked' ? 0.4 : 1,
          }}
        />
      ))}
      {children}
    </View>
  );
}

/** Two or more choices in a row. Default is a tab strip. With `buttons` each choice is a plain button and `a11y` names the group. */
export function Segmented<K extends string>({ options, value, onChange, buttons, a11y }: {
  options: { key: K; label: string; a11y?: string }[]; value: K; onChange: (k: K) => void; buttons?: boolean; a11y?: string;
}) {
  return (
    <View style={s.seg} accessibilityRole={buttons ? 'radiogroup' : 'tablist'} accessibilityLabel={a11y}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole={buttons ? 'button' : 'tab'}
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.a11y ?? o.label}
            style={[s.segItem, on && s.segOn]}
          >
            <Text style={[s.segText, { color: on ? T.text : T.text2 }]} maxFontSizeMultiplier={1.4}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const mono: TextStyle = { fontFamily: MONO, fontVariant: ['tabular-nums'] };

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: T.bg },
  scroll: { padding: 16, paddingBottom: 56, gap: 16 },
  title: { color: T.text, fontSize: TYPE.head, fontWeight: '800', letterSpacing: -0.4, paddingTop: 8, paddingBottom: 2 },
  card: { backgroundColor: T.s1, borderRadius: R.card, padding: 16, gap: 12, borderWidth: 1, borderColor: HAIR },
  hero: { backgroundColor: T.hero, borderColor: T.accentSoft, padding: 20, gap: 14 },
  h: { color: T.text, fontSize: TYPE.title, fontWeight: '700', letterSpacing: -0.2 },
  p: { color: T.text, fontSize: TYPE.base, lineHeight: 23 },
  cap: { color: T.text2, fontSize: TYPE.cap, marginBottom: 4 },
  pill: { borderWidth: 1, borderRadius: R.full, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  pillText: { fontSize: TYPE.cap, fontWeight: '700' },
  btn: {
    minHeight: HIT, borderRadius: R.ctl, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, borderWidth: 1,
  },
  chip: {
    minHeight: HIT, borderRadius: R.full, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderColor: T.edge, backgroundColor: T.s2,
  },
  chipOn: { backgroundColor: T.s3, borderColor: T.text },
  chipText: { fontSize: TYPE.sm, fontWeight: '700' },
  btnIcon: { width: HIT, paddingHorizontal: 0 },
  btnText: { fontSize: TYPE.base, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  well: { flex: 1, minWidth: 56 },
  wellWide: { flex: 1, minWidth: 56 },
  input: {
    minHeight: HIT, borderRadius: R.ctl, fontSize: TYPE.title, textAlign: 'center', paddingHorizontal: 4, borderWidth: 1.5,
    fontFamily: MONO, fontVariant: ['tabular-nums'], color: T.text,
  },
  inputFull: { backgroundColor: T.s2, borderColor: T.edge, fontWeight: '700' },
  inputEmpty: { backgroundColor: 'transparent', borderColor: T.edge, borderStyle: 'dashed' },
  inputFocus: { borderColor: T.accent, borderStyle: 'solid', backgroundColor: T.s2 },
  stepper: { flex: 1.7, minWidth: 168 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  step: { width: HIT, height: HIT, borderRadius: R.ctl, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: T.edge },
  barBox: { height: 20, justifyContent: 'center' },
  track: { height: 10, borderRadius: R.full, backgroundColor: T.s3, overflow: 'hidden', flexDirection: 'row' },
  dead: { position: 'absolute', top: 0, bottom: 0, right: 0, backgroundColor: T.bg, opacity: 0.85 },
  planned: { position: 'absolute', top: 0, bottom: 0, backgroundColor: T.accentSoft },
  capTick: { position: 'absolute', top: 0, width: 3, height: 20, marginLeft: -1.5, borderRadius: 2, backgroundColor: T.text },
  targetDot: {
    position: 'absolute', top: 3, width: 14, height: 14, marginLeft: -7, borderRadius: 7, borderWidth: 2, borderColor: T.accent, backgroundColor: T.s1,
  },
  seg: { flexDirection: 'row', backgroundColor: T.s1, borderRadius: R.ctl, padding: 4, borderWidth: 1, borderColor: HAIR },
  segItem: { flex: 1, minHeight: HIT - 8, borderRadius: R.ctl - 4, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: T.s3 },
  segText: { fontSize: TYPE.base, fontWeight: '700' },
});
