import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { fonts, radius, spacing, type Palette } from '../core/theme';
import { mediaUrl } from '../core/api/client';
import type { AppointmentStatus } from '../models/types';
import { ShakeView } from './ShakeView';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Klavye açılınca içerik yukarı itilsin. Android'de de 'padding': Expo SDK 54+ uygulamayı kenardan kenara
 * (edge-to-edge) çizdiği için Android pencereyi artık kendisi küçültmüyor, klavye alanların üstüne biniyordu.
 */
export const KEYBOARD_BEHAVIOR = 'padding' as const;

/* ---------- Sayfa iskeleti ---------- */

interface ScreenProps {
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Alt kısımda sabit duran eylem çubuğu (örn. Kaydet). */
  footer?: React.ReactNode;
  padded?: boolean;
  /** Kaydırma olayı (örn. yüzen düğmeyi aşağı kaydırırken gizlemek için). */
  onScroll?: (y: number) => void;
}

export function Screen({ children, refreshing, onRefresh, footer, padded = true, onScroll }: ScreenProps) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={s.flex} behavior={KEYBOARD_BEHAVIOR}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={[padded && { padding: spacing.lg }, { paddingBottom: footer ? spacing.lg : insets.bottom + spacing.xxxl, gap: spacing.md }, s.readable]}
        keyboardShouldPersistTaps="handled"
        onScroll={onScroll ? (e) => onScroll(e.nativeEvent.contentOffset.y) : undefined}
        scrollEventThrottle={onScroll ? 32 : undefined}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand2} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer ? <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}><View style={s.readable}>{footer}</View></View> : null}
    </KeyboardAvoidingView>
  );
}

interface ListScreenProps<T> extends ScreenProps {
  data: T[];
  renderItem: (info: { item: T; index: number }) => React.ReactElement | null;
  keyExtractor: (item: T, index: number) => string;
}

/**
 * Uzun listeler için kaydırma kabı.
 *
 * <b>Neden ayrı bileşen:</b> {@link FlatList}'i {@link Screen} (ScrollView) içine koymak React Native'de
 * yasaktır: "VirtualizedLists should never be nested inside plain ScrollViews with the same
 * orientation" uyarısı verir, sanallaştırma (windowing) bozulur ve liste baştan sona çizilir.
 * Burada listenin KENDİSİ kaydırma kabıdır; sayfanın üst kısmı `children` ile ListHeaderComponent'e,
 * alt kısmı `footer` ile ListFooterComponent'e gider.
 */
export function ListScreen<T>({ data, renderItem, keyExtractor, children, refreshing, onRefresh, footer, padded = true }: ListScreenProps<T>) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={s.flex} behavior={KEYBOARD_BEHAVIOR}>
      <FlatList
        style={s.flex}
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={children ? <View style={{ gap: spacing.md }}>{children}</View> : undefined}
        ListFooterComponent={footer ? <View style={{ paddingBottom: insets.bottom + spacing.xxxl }}>{footer}</View> : undefined}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[padded && { padding: spacing.lg }, { gap: spacing.md }, s.readable]}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand2} /> : undefined}
      />
    </KeyboardAvoidingView>
  );
}

/** Kart dokunulabilirse içindeki düğmeler ekran okuyucuya `actions` olarak verilir (iç içe düğme okunmaz). */
export function Card({
  children,
  style,
  onPress,
  a11yLabel,
  actions,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  a11yLabel?: string;
  actions?: { label: string; run: () => void }[];
}) {
  const s = useStyles();
  const body = <View style={[s.card, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityActions={actions?.map((a) => ({ name: a.label, label: a.label }))}
      onAccessibilityAction={(e) => actions?.find((a) => a.label === e.nativeEvent.actionName)?.run()}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
    >
      {body}
    </Pressable>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const s = useStyles();
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionLabel} accessibilityRole="header">{title.toLocaleUpperCase('tr')}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12}>
          <Text style={s.link}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------- Düğmeler ---------- */

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outlineDanger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
}

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, style }: ButtonProps) {
  const { colors } = useTheme();
  const s = useStyles();
  const palette = {
    primary: { bg: colors.brand2, fg: colors.onBrand, border: colors.brand2 },
    secondary: { bg: colors.soft, fg: colors.greenDark, border: colors.soft },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
    ghost: { bg: 'transparent', fg: colors.ink, border: colors.border },
    // Onayla'nın yanındaki ikincil ret: içi boş, ince kenar, kırmızı yazı (dolu düğmeyle yarışmaz)
    outlineDanger: { bg: 'transparent', fg: colors.danger, border: colors.border },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        s.button,
        small && s.buttonSmall,
        { backgroundColor: palette.bg, borderColor: palette.border },
        off && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={palette.fg} /> : null}
          <Text style={[s.buttonText, small && { fontSize: 13 }, { color: palette.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, color, label }: { icon: IconName; onPress: () => void; color?: string; label: string }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress} hitSlop={8} style={({ pressed }) => [s.iconBtn, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={22} color={color ?? colors.ink} />
    </Pressable>
  );
}

/* ---------- Form ---------- */

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
}

export function Field({ label, error, hint, style, ...props }: FieldProps) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <ShakeView trigger={error}>
      <View style={{ gap: 6 }}>
        <Text style={s.label}>{label}</Text>
        <TextInput
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={label}
          accessibilityHint={error || hint}
          {...props}
          style={[s.input, props.multiline && { minHeight: 88, textAlignVertical: 'top' }, error ? { borderColor: colors.danger } : null, style]}
        />
        {error ? <Text style={s.errorText} accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text style={typography.caption}>{hint}</Text> : null}
      </View>
    </ShakeView>
  );
}

/** muted: soluk görünür ama seçilebilir (ör. kapalı gün; yine de elle saat yazılabilir). */
export function Chip({
  label,
  selected,
  onPress,
  disabled,
  muted,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  muted?: boolean;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled || !onPress}
      style={({ pressed }) => [
        s.chip,
        selected && { backgroundColor: colors.brand2, borderColor: colors.brand2 },
        (disabled || (muted && !selected)) && { opacity: 0.4 },
        pressed && !selected && { backgroundColor: colors.soft },
      ]}
    >
      <Text style={[s.chipText, selected && { color: colors.onBrand }]}>{label}</Text>
    </Pressable>
  );
}

export function Switcher({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={s.switchRow}
    >
      <View style={{ flex: 1 }}>
        <Text style={typography.subtitle}>{label}</Text>
        {hint ? <Text style={typography.caption}>{hint}</Text> : null}
      </View>
      <View style={[s.track, value && { backgroundColor: colors.brand2 }]}>
        <View style={[s.thumb, value && { alignSelf: 'flex-end' }]} />
      </View>
    </Pressable>
  );
}

/** − / + ile 5 dk adımlı süre seçici. min 30 dk. */
export function DurationStepper({ value, onChange, min = 30, step = 15 }: { value: number; onChange: (v: number) => void; min?: number; step?: number }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.stepper}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: value <= min }} style={s.stepBtn} onPress={() => onChange(Math.max(min, value - step))} disabled={value <= min} accessibilityLabel="Süreyi azalt">
        <Ionicons name="remove" size={22} color={value <= min ? colors.border : colors.ink} />
      </Pressable>
      <View style={{ alignItems: 'center', minWidth: 96 }}>
        <Text style={s.stepValue}>{value}</Text>
        <Text style={typography.caption}>dakika</Text>
      </View>
      <Pressable accessibilityRole="button" style={s.stepBtn} onPress={() => onChange(Math.min(480, value + step))} accessibilityLabel="Süreyi artır">
        <Ionicons name="add" size={22} color={colors.ink} />
      </Pressable>
    </View>
  );
}

/* ---------- Durum göstergeleri ---------- */

const STATUS = (colors: Palette): Record<AppointmentStatus, { label: string; bg: string; fg: string }> => ({
  PENDING: { label: 'Onay bekliyor', bg: colors.warningSoft, fg: colors.warning },
  CONFIRMED: { label: 'Onaylandı', bg: colors.soft, fg: colors.greenDark },
  COMPLETED: { label: 'Tamamlandı', bg: colors.neutralSoft, fg: colors.muted },
  CANCELED: { label: 'İptal', bg: colors.dangerSoft, fg: colors.danger },
  REJECTED: { label: 'Reddedildi', bg: colors.dangerSoft, fg: colors.danger },
  NO_SHOW: { label: 'Gelmedi', bg: colors.dangerSoft, fg: colors.danger },
});

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { colors } = useTheme();
  const s = useStyles();
  const p = STATUS(colors)[status];
  return (
    <View style={[s.badge, { backgroundColor: p.bg }]}>
      <Text style={[s.badgeText, { color: p.fg }]}>{p.label}</Text>
    </View>
  );
}

export function Note({
  icon = 'sparkles-outline',
  tone = 'accent',
  text,
  actionLabel,
  onPress,
  onClose,
}: {
  icon?: IconName;
  tone?: 'accent' | 'danger' | 'warning';
  text: string;
  actionLabel?: string;
  onPress?: () => void;
  onClose?: () => void;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const bg = tone === 'accent' ? colors.soft : tone === 'danger' ? colors.dangerSoft : colors.warningSoft;
  const fg = tone === 'accent' ? colors.brand2 : tone === 'danger' ? colors.danger : colors.warning;
  // Pressable içindeyken flex:1 dikey eksende çalışıp yüksekliği eziyordu (2. satır kesiliyordu): yalnız
  // doğrudan satırdayken genişlesin.
  const content = (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }, !onPress && { flex: 1 }]}>
      <Ionicons name={icon} size={20} color={fg} />
      <Text style={[typography.body, { flex: 1 }]} numberOfLines={2}>{text}</Text>
      {actionLabel ? <Text style={[typography.link, { color: fg }]}>{actionLabel}</Text> : null}
    </View>
  );
  const pressableContent = onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={text} onPress={onPress} style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.7 }]}>
      {content}
    </Pressable>
  ) : (
    content
  );
  return (
    <View style={[s.noteRow, { backgroundColor: bg }]}>
      {pressableContent}
      {onClose ? (
        <Pressable accessibilityLabel="Kapat" onPress={onClose} hitSlop={8} style={s.noteClose}>
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Pill({ label, tone }: { label: string; tone: 'pending' | 'done' | 'danger' | 'accent' }) {
  const { colors } = useTheme();
  const s = useStyles();
  const bg = tone === 'pending' ? colors.pendingSoft : tone === 'done' ? colors.doneSoft : tone === 'danger' ? colors.dangerSoft : colors.soft;
  const fg = tone === 'pending' ? colors.pending : tone === 'done' ? colors.done : tone === 'danger' ? colors.danger : colors.brand2;
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <Text style={[s.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={colors.brand2} />
      {label ? <Text style={[typography.caption, { marginTop: spacing.md }]}>{label}</Text> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.center}>
      <Ionicons name="cloud-offline-outline" size={40} color={colors.muted} />
      <Text style={[typography.body, { textAlign: 'center', marginVertical: spacing.md }]}>{message}</Text>
      <Button label="Tekrar dene" onPress={onRetry} variant="secondary" small />
    </View>
  );
}

export function Empty({ icon = 'calendar-outline', title, text }: { icon?: IconName; title: string; text?: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.brand2} />
      </View>
      <Text style={[typography.subtitle, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[typography.caption, { textAlign: 'center' }]}>{text}</Text> : null}
    </View>
  );
}

export function Avatar({ name, url, size = 44 }: { name: string; url?: string | null; size?: number }) {
  const { colors } = useTheme();
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase('tr-TR'))
    .join('');
  const uri = mediaUrl(url);
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.soft }} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.greenDark, fontWeight: '600', fontSize: size * 0.38 }}>{initials || '?'}</Text>
    </View>
  );
}

/* ---------- Alt panel (modal sheet) ---------- */

export function Sheet({ visible, title, onClose, children, footer }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const { typography } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.backdrop} behavior={KEYBOARD_BEHAVIOR}>
        <Pressable style={s.flex} onPress={onClose} accessibilityLabel="Kapat" />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View style={s.sheetHead}>
            <Text style={typography.heading}>{title}</Text>
            <IconButton icon="close" onPress={onClose} label="Kapat" />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.md }}>
            {children}
          </ScrollView>
          {footer ? <View style={{ gap: spacing.sm, paddingTop: spacing.sm }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  /** Tablet/yatay: içerik okunur genişlikte ortada kalır (telefonda etkisi yok). */
  readable: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  flex: { flex: 1 },
  // Düz kart: gölge yok, ince çizgi (kutu kutu görünmesin)
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  footer: { padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.sm },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg, minHeight: 28 },
  sectionLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 1, color: colors.muted },
  link: { color: colors.brand2, fontWeight: '600', fontSize: 13 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1 },
  buttonSmall: { minHeight: 40, paddingHorizontal: spacing.lg },
  buttonText: { fontSize: 15, fontWeight: '600' },
  iconBtn: { padding: 10 },
  label: { ...typography.label },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15, color: colors.ink },
  errorText: { color: colors.danger, fontSize: 13 },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, minHeight: 48 },
  track: { width: 48, height: 28, borderRadius: 14, backgroundColor: colors.border, padding: 3, justifyContent: 'center' },
  thumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white, alignSelf: 'flex-start' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  stepBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontSize: 28, fontFamily: fonts.display, color: colors.ink },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontSize: 11, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, minHeight: 240 },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.cream, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '90%' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 48 },
  noteClose: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontWeight: '600' },
}));
