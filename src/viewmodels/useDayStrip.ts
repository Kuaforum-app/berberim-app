import { useEffect, useMemo, useState } from 'react';

import { DAY_STEP, MAX_DAYS } from '../core/dayRange';
import { stripCount } from '../core/dayStrip';
import { addDays, todayIso } from '../core/format';

/**
 * Gün şeridi durumu: count, canMore, more ve days üretir.
 * Seçili gün şerit dışına çıkarsa otomatik genişler; "Daha ileri" ile elle de uzatılır.
 */
export function useDayStrip(selected: string) {
  const [count, setCount] = useState(DAY_STEP);

  useEffect(() => {
    setCount((c) => stripCount(c, todayIso(), selected));
  }, [selected]);

  const more = () => setCount((c) => Math.min(MAX_DAYS, c + DAY_STEP));

  const days = useMemo(() => Array.from({ length: count }, (_, i) => addDays(todayIso(), i)), [count]);

  const canMore = count < MAX_DAYS;

  return { days, canMore, more };
}
