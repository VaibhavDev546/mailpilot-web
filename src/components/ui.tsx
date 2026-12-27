import React, { ChangeEvent, ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleProp,
  StyleSheet, Text, TextInput, TextInputProps, useWindowDimensions, View, ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import type { UseQueryResult } from '@tanstack/react-query';
import { AlertTriangle, Check, Inbox, Plus } from 'lucide-react-native';
import { colors, fonts } from '@/constants';
import { errMsg, fromInput, inDays, toInput } from '@/utils/format';

export const onInk = colors.onInk;

/** Centered reading column for forms and detail pages. */
export const columnStyle = { maxWidth: 880, width: '100%', alignSelf: 'center' } as const;

/** True when the viewport is at least `minWidth` CSS pixels wide. */
export function useWide(minWidth = 900) {
  const { width } = useWindowDimensions();
  return width >= minWidth;
}

export function Screen({
  children, scroll = true, edges = ['left', 'right', 'bottom'], onRefresh, refreshing = false, contentStyle,
}: {
  children: ReactNode; scroll?: boolean; edges?: Edge[]; onRefresh?: () => void; refreshing?: boolean; contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={st.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[st.content, contentStyle]}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ScreenHeader({ title, subtitle, eyebrow, right }: { title: string; subtitle?: string; eyebrow?: string; right?: ReactNode }) {
  return (
    <View style={st.header}>
      <View style={{ flex: 1, minWidth: 0 }}>
        {!!eyebrow && <Text style={st.eyebrowText}>{eyebrow}</Text>}
        <Text role="heading" aria-level={1} style={st.h1}>{title}</Text>
        {!!subtitle && <Text style={st.sub}>{subtitle}</Text>}
      </View>
      {!!right && <View style={{ paddingTop: 2 }}>{right}</View>}
    </View>
  );
}

export function IconButton({ onPress, label, children }: { onPress: () => void; label: string; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [st.iconBtn, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [st.card, style, pressed && { opacity: 0.82 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[st.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={st.sectionRow}>
      <Text style={st.sectionTitle}>{children}</Text>
      <View style={st.sectionRule} />
      {right}
    </View>
  );
}

type BtnProps = {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'light';
  loading?: boolean; disabled?: boolean; icon?: ReactNode; small?: boolean; style?: StyleProp<ViewStyle>;
};
export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, small, style }: BtnProps) {
  const tone = {
    primary: { bg: colors.accent, border: colors.accent, fg: '#FFFDF8' },
    secondary: { bg: colors.card, border: colors.borderStrong, fg: colors.text },
    danger: { bg: colors.errorBg, border: colors.error + '55', fg: colors.error },
    ghost: { bg: 'transparent', border: 'transparent', fg: colors.accentLight },
    light: { bg: 'transparent', border: 'rgba(244,241,233,0.34)', fg: colors.onInk },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [st.btn, small && st.btnSmall, { backgroundColor: tone.bg, borderColor: tone.border }, (disabled || loading) && { opacity: 0.45 }, pressed && { opacity: 0.85 }, style]}
    >
      {loading ? <ActivityIndicator color={tone.fg} size="small" /> : icon}
      <Text numberOfLines={1} style={[st.btnText, small && { fontSize: 13 }, { color: tone.fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[st.badge, { backgroundColor: color + '14', borderColor: color + '3D' }]}>
      <View style={[st.badgeDot, { backgroundColor: color }]} />
      <Text style={[st.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, color }: { label: string; active?: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [st.chip, active && st.chipActive, pressed && { opacity: 0.82 }]}
    >
      {!!color && <View style={[st.chipDot, { backgroundColor: active ? '#FFFDF8' : color }]} />}
      <Text style={[st.chipText, active && { color: '#FFFDF8', fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingRight: 8 }} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[st.checkbox, checked && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
      {checked && <Check size={13} color="#FFFDF8" strokeWidth={3} />}
    </View>
  );
}

export function Input({ label, error, style, multiline, ...rest }: TextInputProps & { label?: string; error?: string }) {
  return (
    <View style={{ marginBottom: 16 }}>
      {!!label && <Text style={st.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.faint}
        multiline={multiline}
        style={[st.input, multiline && { minHeight: 132, textAlignVertical: 'top', lineHeight: 22 }, !!error && { borderColor: colors.error }, style]}
        {...rest}
      />
      {!!error && <Text style={st.err}>{error}</Text>}
    </View>
  );
}

type FormInputProps<T extends FieldValues> = { control: Control<T>; name: Path<T>; label: string; error?: string } & Omit<TextInputProps, 'value' | 'onChangeText'>;
export function FormInput<T extends FieldValues>({ control, name, label, error, ...rest }: FormInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur } }) => (
        <Input label={label} error={error} value={(value as string) ?? ''} onChangeText={onChange} onBlur={onBlur} {...rest} />
      )}
    />
  );
}

/** Date/time input with browser calendar controls and quick-pick chips. */
export function DateField({ label, value, onChange, withTime = false, error }: { label: string; value: string; onChange: (iso: string) => void; withTime?: boolean; error?: string }) {
  const [text, setText] = useState(value ? toInput(value, withTime) : '');
  useEffect(() => {
    const cur = fromInput(text);
    if ((cur ? cur.toISOString() : '') !== (value ?? '')) setText(value ? toInput(value, withTime) : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const invalid = text.trim() !== '' && !fromInput(text);
  const change = (t: string) => {
    setText(t);
    const d = fromInput(t);
    onChange(d ? d.toISOString() : '');
  };
  const [datePart, timePart] = text.split(' ');
  const changeParts = (date: string, time: string) => change(`${date}${time ? ` ${time}` : (withTime && date ? ' 09:00' : '')}`);
  const pick = (n: number) => change(toInput(inDays(n).toISOString(), withTime));
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={st.label}>{label}</Text>
      {withTime ? (
        <View style={{ flexDirection: 'row', gap: 9 }}>
          {Platform.OS === 'web' ? React.createElement('input', { type: 'date', value: datePart ?? '', onChange: (e: ChangeEvent<HTMLInputElement>) => changeParts(e.target.value, timePart ?? ''), 'aria-label': `${label} date`, style: { flex: 1, minWidth: 0, background: colors.card, border: `1px solid ${colors.borderStrong}`, borderRadius: 10, color: colors.text, padding: '12px 14px', fontSize: 15 } }) : <TextInput value={datePart ?? ''} onChangeText={(d) => changeParts(d, timePart ?? '')} placeholder="YYYY-MM-DD" style={[st.input, { flex: 1 }]} />}
          {Platform.OS === 'web' ? React.createElement('input', { type: 'time', value: timePart ?? '', onChange: (e: ChangeEvent<HTMLInputElement>) => changeParts(datePart ?? '', e.target.value), 'aria-label': `${label} time`, style: { width: 145, background: colors.card, border: `1px solid ${colors.borderStrong}`, borderRadius: 10, color: colors.text, padding: '12px 14px', fontSize: 15 } }) : <TextInput value={timePart ?? ''} onChangeText={(t) => changeParts(datePart ?? '', t)} placeholder="HH:mm" style={[st.input, { width: 130 }]} />}
        </View>
      ) : <Input value={text} onChangeText={change} placeholder="YYYY-MM-DD" autoCapitalize="none" autoCorrect={false} keyboardType="numbers-and-punctuation" style={{ marginBottom: 0 }} />}
      {!!(error ?? (invalid ? `Enter ${withTime ? 'a valid date and time' : 'a valid date'}.` : undefined)) && <Text style={st.err}>{error ?? `Enter ${withTime ? 'a valid date and time' : 'a valid date'}.`}</Text>}
      <View style={{ marginTop: 9 }}>
        <ChipRow>
          <Chip label="Tomorrow" onPress={() => pick(1)} />
          <Chip label="+3 days" onPress={() => pick(3)} />
          <Chip label="+1 week" onPress={() => pick(7)} />
          <Chip label="Clear" onPress={() => change('')} />
        </ChipRow>
      </View>
    </View>
  );
}

export function ListRow({ title, subtitle, right, onPress, bold }: { title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; bold?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[st.rowTitle, bold && { fontWeight: '700' }]} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={st.rowSub} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {right}
    </Pressable>
  );
}

export function KeyValue({ k, v }: { k: string; v?: string | null }) {
  return (
    <View style={st.kv}>
      <Text style={st.kvK}>{k}</Text>
      <Text style={st.kvV} selectable>{v || '—'}</Text>
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={st.center}>
      <ActivityIndicator color={colors.accent} />
      {!!label && <Text style={[st.sub, { marginTop: 12, textAlign: 'center' }]}>{label}</Text>}
    </View>
  );
}

export function EmptyState({ title, text, actionLabel, onAction }: { title: string; text?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={st.center}>
      <View style={st.emptyMark}><Inbox color={colors.faint} size={22} /></View>
      <Text style={st.emptyTitle}>{title}</Text>
      {!!text && <Text style={[st.sub, { textAlign: 'center', marginTop: 6, maxWidth: 360 }]}>{text}</Text>}
      {!!actionLabel && !!onAction && <Button title={actionLabel} onPress={onAction} small style={{ marginTop: 18 }} />}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={st.center}>
      <View style={[st.emptyMark, { backgroundColor: colors.errorBg, borderColor: colors.error + '33' }]}>
        <AlertTriangle color={colors.error} size={22} />
      </View>
      <Text style={st.emptyTitle}>Request failed</Text>
      <Text style={[st.sub, { textAlign: 'center', marginTop: 6, maxWidth: 360 }]}>{message}</Text>
      {!!onRetry && <Button title="Try again" variant="secondary" onPress={onRetry} small style={{ marginTop: 18 }} />}
    </View>
  );
}

export function Banner({ text, tone = 'warning' }: { text: string; tone?: 'warning' | 'error' | 'success' | 'info' }) {
  const c = { warning: colors.warning, error: colors.error, success: colors.success, info: colors.blue }[tone];
  const bg = { warning: colors.warningBg, error: colors.errorBg, success: colors.successBg, info: colors.blueBg }[tone];
  return (
    <View style={[st.banner, { backgroundColor: bg, borderColor: c + '3D' }]}>
      <Text style={{ color: c, fontSize: 13, fontWeight: '500', lineHeight: 19 }}>{text}</Text>
    </View>
  );
}

/** Renders loading / error states for a query, then children with the data. */
export function Async<T>({ q, children }: { q: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (q.isLoading) return <Loading />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  if (q.data === undefined) return null;
  return <>{children(q.data)}</>;
}

export function Fab({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="button" style={({ pressed }) => [st.fab, pressed && { opacity: 0.9 }]}>
      <Plus color="#FFFDF8" size={17} strokeWidth={2.5} />
      <Text style={st.fabText}>{label}</Text>
    </Pressable>
  );
}

export function StatCard({ label, value, color, first }: { label: string; value: string | number; color?: string; first?: boolean }) {
  return (
    <View style={[st.stat, first && { borderLeftWidth: 0 }]}>
      <Text style={st.statLabel}>{label}</Text>
      <Text style={[st.statValue, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

export const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 22, paddingBottom: 64 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingTop: 26, paddingBottom: 18 },
  eyebrowText: { color: colors.accentLight, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '500', letterSpacing: 1.3, textTransform: 'uppercase', marginBottom: 9 },
  h1: { color: colors.text, fontFamily: fonts.sans, fontSize: 34, fontWeight: '700', letterSpacing: -1.1, lineHeight: 38 },
  sub: { color: colors.muted, fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, marginTop: 5 },
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 14 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 26, marginBottom: 12 },
  sectionTitle: { color: colors.muted, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase' },
  sectionRule: { flex: 1, height: 1, backgroundColor: colors.border },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 18, minHeight: 46 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 13, minHeight: 36, borderRadius: 9 },
  btnText: { fontFamily: fonts.sans, fontSize: 14.5, fontWeight: '600', letterSpacing: -0.1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3 },
  badgeDot: { width: 5, height: 5, borderRadius: 3 },
  badgeText: { fontFamily: fonts.mono, fontSize: 9.5, fontWeight: '600', letterSpacing: 0.7, textTransform: 'uppercase' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.card },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { color: colors.muted, fontFamily: fonts.sans, fontSize: 13, fontWeight: '500' },
  label: { color: colors.muted, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '500', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 7 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, color: colors.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: fonts.sans },
  err: { color: colors.error, fontFamily: fonts.sans, fontSize: 12, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { color: colors.text, fontFamily: fonts.sans, fontSize: 15, fontWeight: '600', letterSpacing: -0.1 },
  rowSub: { color: colors.muted, fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, marginTop: 2 },
  kv: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6, gap: 14 },
  kvK: { color: colors.faint, fontFamily: fonts.mono, fontSize: 10.5, letterSpacing: 0.9, textTransform: 'uppercase', width: 118, paddingTop: 2 },
  kvV: { color: colors.text, fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 36 },
  emptyMark: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { color: colors.text, fontFamily: fonts.sans, fontSize: 16, fontWeight: '600', letterSpacing: -0.2, textAlign: 'center' },
  banner: { borderWidth: 1, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 13, marginBottom: 14 },
  fab: { position: 'absolute', right: 4, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingLeft: 16, paddingRight: 20, borderRadius: 999, backgroundColor: colors.accent, shadowColor: '#141C2E', shadowOpacity: 0.24, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  fabText: { color: '#FFFDF8', fontFamily: fonts.sans, fontSize: 14, fontWeight: '600' },
  iconBtn: { width: 42, height: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  stat: { flex: 1, minWidth: 132, paddingVertical: 6, paddingHorizontal: 18, borderLeftWidth: 1, borderLeftColor: colors.border },
  statValue: { color: colors.text, fontFamily: fonts.sans, fontSize: 32, fontWeight: '700', letterSpacing: -1.2, marginTop: 6 },
  statLabel: { color: colors.muted, fontFamily: fonts.mono, fontSize: 9.5, fontWeight: '500', letterSpacing: 1, textTransform: 'uppercase' },
});
