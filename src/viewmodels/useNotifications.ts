import { useState, useMemo } from 'react';

import { todayIso, addDays } from '../core/format';
import { useResource } from './useResource';
import { getNotifications } from '../services/panelService';

export function useNotifications() {
  const [date, setDate] = useState(todayIso());

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(todayIso(), i - 6));
  }, []);

  const res = useResource(() => getNotifications(date), [date]);

  return { ...res, date, setDate, days };
}
