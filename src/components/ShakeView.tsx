import React, { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { useReducedMotion } from '../core/reducedMotion';

interface ShakeViewProps {
  trigger?: string | number | boolean | null;
  children: React.ReactNode;
}

export function ShakeView({ trigger, children }: ShakeViewProps) {
  const reduced = useReducedMotion();
  const [tx] = useState(() => new Animated.Value(0));
  const prevRef = useRef(trigger);

  useEffect(() => {
    if (trigger && trigger !== prevRef.current && !reduced) {
      Animated.sequence([
        Animated.timing(tx, { toValue: -6, duration: 60, useNativeDriver: true }),
        Animated.timing(tx, { toValue: 5, duration: 60, useNativeDriver: true }),
        Animated.timing(tx, { toValue: -3, duration: 60, useNativeDriver: true }),
        Animated.timing(tx, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    }
    prevRef.current = trigger;
  }, [trigger, reduced, tx]);

  return <Animated.View style={{ transform: [{ translateX: tx }] }}>{children}</Animated.View>;
}
