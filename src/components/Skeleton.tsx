import React, { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '../core/reducedMotion';
import { radius, spacing } from '../core/theme';
import { makeStyles } from '../context/ThemeContext';

const useStyles = makeStyles((c) => ({
  container: { flex: 1, backgroundColor: c.cream, padding: spacing.lg },
  box: { backgroundColor: c.soft, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
}));

interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
}

function SkeletonBox({ width = '100%', height, borderRadius = radius.md }: SkeletonBoxProps) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0.65));
  const s = useStyles();

  useEffect(() => {
    if (reduced) {
      opacity.setValue(0.72);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.92, duration: 425, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 425, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [reduced, opacity]);

  return <Animated.View style={[s.box, { opacity, width, height, borderRadius }]} />;
}

export function TodaySkeleton() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  return (
    <View style={[s.container, { paddingTop: insets.top + spacing.lg }]}>
      <SkeletonBox height={28} borderRadius={radius.sm} />
      <View style={{ height: spacing.xl }} />
      <View style={s.row}>
        <View style={s.col}><SkeletonBox height={72} /></View>
        <View style={s.col}><SkeletonBox height={72} /></View>
      </View>
      <View style={{ height: spacing.xl }} />
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ marginBottom: spacing.md }}>
          <SkeletonBox height={64} />
        </View>
      ))}
    </View>
  );
}

export function CustomersSkeleton() {
  const s = useStyles();
  return (
    <View style={s.container}>
      <SkeletonBox height={44} borderRadius={radius.lg} />
      <View style={{ height: spacing.lg }} />
      <View style={s.row}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={s.col}><SkeletonBox height={32} borderRadius={radius.pill} /></View>
        ))}
      </View>
      <View style={{ height: spacing.xl }} />
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={[s.row, { marginBottom: spacing.md, alignItems: 'center' }]}>
          <SkeletonBox width={40} height={40} borderRadius={radius.pill} />
          <View style={[s.col, { gap: spacing.sm }]}>
            <SkeletonBox height={14} width="70%" borderRadius={radius.sm} />
            <SkeletonBox height={12} width="50%" borderRadius={radius.sm} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function DetailSkeleton() {
  const s = useStyles();
  return (
    <View style={s.container}>
      <View style={[s.row, { alignItems: 'center', marginBottom: spacing.xl }]}>
        <SkeletonBox width={52} height={52} borderRadius={radius.pill} />
        <View style={[s.col, { gap: spacing.sm }]}>
          <SkeletonBox height={16} width="60%" borderRadius={radius.sm} />
          <SkeletonBox height={12} width="40%" borderRadius={radius.sm} />
        </View>
      </View>
      <SkeletonBox height={48} borderRadius={radius.lg} />
      <View style={{ height: spacing.xl }} />
      <View style={s.row}>
        <View style={s.col}><SkeletonBox height={64} /></View>
        <View style={s.col}><SkeletonBox height={64} /></View>
      </View>
      <View style={{ height: spacing.md }} />
      <View style={s.row}>
        <View style={s.col}><SkeletonBox height={64} /></View>
        <View style={s.col}><SkeletonBox height={64} /></View>
      </View>
      <View style={{ height: spacing.xl }} />
      <SkeletonBox height={120} />
    </View>
  );
}

export function StatsSkeleton() {
  const s = useStyles();
  return (
    <View style={s.container}>
      <SkeletonBox height={36} borderRadius={radius.pill} />
      <View style={{ height: spacing.xl }} />
      <View style={s.row}>
        <View style={s.col}><SkeletonBox height={64} /></View>
        <View style={s.col}><SkeletonBox height={64} /></View>
      </View>
      <View style={{ height: spacing.md }} />
      <View style={s.row}>
        <View style={s.col}><SkeletonBox height={64} /></View>
        <View style={s.col}><SkeletonBox height={64} /></View>
      </View>
      <View style={{ height: spacing.xl }} />
      <SkeletonBox height={220} />
    </View>
  );
}
