import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { dayLong, isValidPhone, suggestDuration, todayIso } from '../core/format';
import { mergeIntoPackages } from '../core/combo';
import { notify } from '../core/dialog';
import { buildRecurrenceDates, type RecurrenceKind } from '../core/recurrence';
import { chooseTime, timePart } from '../core/slotChoice';
import { toast } from '../core/toast';
import { parseVoiceAppointment } from '../core/voiceParse';
import type { CustomerSummary, DayAvailability } from '../models/types';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useDayStrip } from './useDayStrip';
import { useFreeDays } from './useFreeDays';
import { useResource } from './useResource';

/**
 * Personelin kendi müşterisini elle randevuya yazması. Hızlı olsun diye yalnız hizmet ve saat gerekir:
 * ilk boş saat kendiliğinden seçili gelir, müşteri adı/telefonu/not isteğe bağlı (ad boşsa sunucu "Müşteri" yazar).
 */
export function useManualAppointment(
  initialDate?: string,
  onDone?: () => void,
  initialTime?: string,
  initialStaffId?: number | null,
  initialCustomer?: { name?: string; phone?: string },
) {
  const { isOwner, session } = useSession();
  const { bump } = useBadge();
  const { busy, run } = useAction();

  const services = useResource(() => panel.getServices(), [], 'appointments');
  const staff = useResource(() => (isOwner ? panel.getStaff() : Promise.resolve([])), [isOwner], 'staff');

  // Sahip de bir berber: varsayılan olarak kendi takvimi seçili gelir, isterse başka çalışanı seçer.
  const [staffId, setStaffId] = useState<number | null>(initialStaffId !== undefined && initialStaffId !== null ? initialStaffId : (session?.staffId ?? null));
  const [serviceIds, setServiceIds] = useState<number[]>([]);
  const fromRoute = !!initialDate && initialDate >= todayIso();
  const [date, setDateState] = useState(fromRoute ? initialDate! : todayIso());
  // Kullanıcı (veya takvimden gelen tarih) bir gün seçtiyse otomatik gün değiştirme yapılmaz
  const [dateTouched, setDateTouched] = useState(fromRoute);
  const [slotsError, setSlotsError] = useState(false);
  // Listede olmayan bir saat (mesai dışı, kapalı gün): berber elle yazar
  const [customOpen, setCustomOpen] = useState(!!initialTime);
  const [customTime, setCustomTime] = useState(initialTime ?? '');
  const [duration, setDuration] = useState(30);
  const [durationTouched, setDurationTouched] = useState(false);
  const [slot, setSlot] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [name, setName] = useState(initialCustomer?.name ?? '');
  const [phone, setPhone] = useState(initialCustomer?.phone ?? '');
  const [note, setNote] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceKind>('NONE');
  const [recurrenceCount, setRecurrenceCount] = useState<number>(4);
  const recurrenceDates = useMemo(
    () => buildRecurrenceDates(date, recurrence, recurrenceCount),
    [date, recurrence, recurrenceCount],
  );
  // Kaydedilmemiş giriş var mı (geri tuşu sorsun diye). Kaydedince temiz sayılır.
  const savedRef = useRef(false);
  const touchedRef = useRef(false);
  touchedRef.current = serviceIds.length > 0 || !!name.trim() || !!phone.trim() || !!note.trim();
  const isDirty = useCallback(() => !savedRef.current && touchedRef.current, []);
  const [customerOpen, setCustomerOpen] = useState(!!(initialCustomer?.name || initialCustomer?.phone));
  const [suggestions, setSuggestions] = useState<CustomerSummary[]>([]);

  // Owner için çalışan seçilmeden boş saat sorulamaz (hangi takvim?). Tek çalışan varsa otomatik seç.
  useEffect(() => {
    if (isOwner && staffId == null && staff.data && staff.data.length === 1) setStaffId(staff.data[0].id);
  }, [isOwner, staffId, staff.data]);

  const chosen = useMemo(() => (services.data ?? []).filter((s) => serviceIds.includes(s.id)), [services.data, serviceIds]);
  const price = chosen.reduce((sum, s) => sum + s.price, 0);

  // Hizmet seçimi değişince, süreye henüz dokunulmadıysa öneriyi uygula.
  useEffect(() => {
    if (!durationTouched) setDuration(suggestDuration(chosen.map((s) => s.durationMinutes)));
  }, [chosen, durationTouched]);

  // Gün şeridi: hangi günlerde bu süreye boş yer var. Gün seçilmediyse ilk uygun güne geç.
  // Kapalı gün bilgisi ortak kaynaktan (useFreeDays) gelir: "Saati değiştir" ve "Mola ekle" de aynısını kullanır.
  const { days, canMore: canMoreDays, more: moreDays } = useDayStrip(date);
  const freeDays = useFreeDays(duration, staffId, days.length);
  const dayInfo = freeDays.list;
  useEffect(() => {
    if (staffId == null || !dayInfo || dateTouched) return;
    const current = dayInfo.find((d) => d.date === date);
    if (current && !current.available) {
      const first = dayInfo.find((d) => d.available);
      if (first) setDateState(first.date);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayInfo, staffId]);

  /** Sesle söylenen saat: gün ya da süre değişip liste yeniden gelse de, kullanıcı saate dokunana kadar korunur. */
  const wantedTime = useRef<string | null>(null);
  const applyList = (l: string[]) => {
    const pick = chooseTime(l, wantedTime.current);
    if (pick.customTime) {
      setSlot(null);
      setCustomTime(pick.customTime);
      setCustomOpen(true);
    } else {
      setSlot(pick.slot); // istek yoksa ilk boş saat seçili gelir: çoğu zaman tek dokunuşla eklenir
      if (wantedTime.current) setCustomOpen(false);
    }
  };

  const [slotsReload, setSlotsReload] = useState(0);
  useEffect(() => {
    if (staffId == null) {
      setSlots(null);
      return;
    }
    let alive = true;
    setSlots(null);
    setSlot(null);
    setSlotsError(false);
    panel
      .getFreeSlots(date, duration, staffId)
      .then((l) => {
        if (!alive) return;
        setSlots(l);
      })
      .catch(() => {
        if (!alive) return;
        setSlots([]);
        setSlotsError(true);
      });
    return () => {
      alive = false;
    };
  }, [date, duration, staffId, slotsReload]);

  useEffect(() => {
    if (slots !== null) applyList(slots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots]);

  // Müşteri adı yazılırken eski müşterilerden öneri.
  useEffect(() => {
    const q = name.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    let alive = true;
    const t = setTimeout(() => {
      panel
        .searchCustomers(q)
        .then((l) => alive && setSuggestions(l.slice(0, 4)))
        .catch(() => alive && setSuggestions([]));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [name]);

  // Paketin parçaları tek tek seçilince pakete çevrilir (ör. saç + sakal → "Saç + sakal" paketi)
  const toggleService = (id: number) =>
    setServiceIds((c) => (c.includes(id) ? c.filter((x) => x !== id) : mergeIntoPackages(services.data ?? [], [...c, id])));

  const pickCustomer = (c: CustomerSummary) => {
    setName(c.name);
    setPhone(c.phone);
    setSuggestions([]);
  };

  const availableByDate = useMemo(() => {
    const m = new Map<string, boolean>();
    (dayInfo ?? []).forEach((d) => m.set(d.date, d.available));
    return m;
  }, [dayInfo]);
  /** null: bilinmiyor (yükleniyor) */
  const isDayAvailable = (d: string): boolean | null => (availableByDate.has(d) ? availableByDate.get(d)! : null);

  const reasonByDate = useMemo(() => {
    const m = new Map<string, DayAvailability['reason']>();
    (dayInfo ?? []).forEach((d) => m.set(d.date, d.reason));
    return m;
  }, [dayInfo]);
  /** Gün listesindeki kaydın reason alanı; kayıt yoksa undefined. */
  const dayReason = (d: string): DayAvailability['reason'] | undefined => (reasonByDate.has(d) ? reasonByDate.get(d) : undefined);

  /**
   * Sesle doldurma: ayrıştırıcının bulduğu alanları forma yazar. Bulunamayan alanlara DOKUNMAZ;
   * kayıt yine kullanıcının "Randevuyu ekle" dokunuşuyla olur.
   */
  const applyVoice = (text: string) => {
    const parsed = parseVoiceAppointment(text, {
      today: todayIso(),
      services: (services.data ?? []).map((s) => ({ id: s.id, name: s.name })),
      staff: (staff.data ?? []).map((s) => ({ id: s.id, fullName: s.fullName })),
    });
    if (parsed.date) {
      setDateTouched(true);
      setDateState(parsed.date);
    }
    if (parsed.time) {
      wantedTime.current = parsed.time;
      if (slots !== null) applyList(slots);
    }
    if (parsed.serviceIds.length > 0) setServiceIds(parsed.serviceIds);
    if (parsed.staffId != null && isOwner) setStaffId(parsed.staffId);
    if (parsed.customerName) {
      setName(parsed.customerName);
      setCustomerOpen(true);
    }
    if (parsed.phone) {
      setPhone(parsed.phone);
      setCustomerOpen(true);
    }
  };

  const customValid = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.test(customTime.trim());
  const chosenTime = customOpen ? (customValid ? normalizeTime(customTime) : null) : slot ? timePart(slot) : null;
  /** Hizmet ve saat seçilmeden "Randevuyu ekle" pasif görünür (submit yine de ayrıca denetler). */
  const canSubmit = serviceIds.length > 0 && chosenTime != null;

  async function submit() {
    if (staffId == null) return notify('Personel seç', 'Randevunun hangi personele yazılacağını seç.');
    if (serviceIds.length === 0) return notify('Hizmet seç', 'En az bir hizmet seçmelisin.');
    if (phone.trim() && !isValidPhone(phone)) return notify('Telefon', 'Telefon numarası geçersiz; boş bırakabilir veya düzeltebilirsin.');
    if (customOpen && !customValid) return notify('Saat', 'Saati 14:30 biçiminde yaz.');
    if (!chosenTime) return notify('Saat seç', 'Listeden uygun bir saat seç ya da "Başka saat" ile elle yaz.');
    const basePayload = {
      staffId,
      serviceIds,
      customerName: name.trim() || null,
      customerPhone: phone.trim() || null,
      note: note.trim() || null,
      durationMinutes: duration,
      totalPrice: null,
    };

    if (recurrenceDates.length <= 1) {
      const ok = await run(
        () =>
          panel.createManualAppointment({
            ...basePayload,
            startTime: `${date}T${chosenTime}:00`,
          }),
        'Randevu eklenemedi',
      );
      if (ok) {
        savedRef.current = true;
        bump();
        onDone?.();
      }
      return;
    }

    const result = await run(async () => {
      // İlk randevu başarısız olursa (ör. ilk gün dolu) işlemi durdur, yarım bırakma.
      await panel.createManualAppointment({
        ...basePayload,
        startTime: `${recurrenceDates[0]}T${chosenTime}:00`,
      });
      let created = 1;
      const skipped: string[] = [];
      for (const nextDate of recurrenceDates.slice(1)) {
        try {
          await panel.createManualAppointment({
            ...basePayload,
            startTime: `${nextDate}T${chosenTime}:00`,
          });
          created += 1;
        } catch {
          skipped.push(nextDate);
        }
      }
      return { created, skipped };
    }, 'Randevu eklenemedi');

    if (result) {
      savedRef.current = true;
      bump();
      if (result.skipped.length > 0) {
        notify(
          'Tekrarlayan randevu',
          `${result.created} randevu eklendi. Uygun olmadığı için atlanan günler: ${result.skipped.map((d) => dayLong(d)).join(', ')}.`,
        );
      } else {
        toast(`${result.created} tekrarlayan randevu eklendi`);
      }
      onDone?.();
    }
  }

  return {
    isDirty,
    isOwner,
    busy,
    services: services.data ?? [],
    servicesLoading: services.loading,
    staff: staff.data ?? [],
    staffId,
    setStaffId,
    serviceIds,
    toggleService,
    price,
    days,
    canMoreDays,
    moreDays,
    date,
    setDate: (d: string) => {
      setDateTouched(true);
      setDateState(d);
    },
    isDayAvailable,
    dayReason,
    slotsError,
    retrySlots: () => setSlotsReload((n) => n + 1),
    customOpen,
    setCustomOpen: (v: boolean) => {
      wantedTime.current = null;
      setCustomOpen(v);
      if (v) setSlot(null);
    },
    customTime,
    setCustomTime: (v: string) => {
      wantedTime.current = null;
      setCustomTime(v);
    },
    duration,
    setDuration: (v: number) => {
      setDurationTouched(true);
      setDuration(v);
    },
    slots,
    slot,
    setSlot: (v: string | null) => {
      wantedTime.current = null;
      setSlot(v);
    },
    name,
    setName,
    phone,
    setPhone,
    note,
    setNote,
    recurrence,
    setRecurrence,
    recurrenceCount,
    setRecurrenceCount,
    recurrenceDates,
    customerOpen,
    setCustomerOpen,
    suggestions,
    pickCustomer,
    applyVoice,
    canSubmit,
    submit,
  };
}

/** "9:5" gibi değil; "9.30" / "09:30" → "09:30" */
function normalizeTime(raw: string): string {
  const [h, m] = raw.trim().split(/[:.]/);
  return `${h.padStart(2, '0')}:${m}`;
}
