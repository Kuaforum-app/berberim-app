/** Takvim ızgarası için saf hesaplamalar (React bağımlılığı yok). */
import type { Appointment, TimeBlock } from '../models/types';
import { mergeSlots, type Gap } from './today.ts';

/** Izgarada 1 saatin piksel yüksekliği. */
export const HOUR_PX = 72;
/** Bu süreden kısa boş aralıklar gizlenir (dakika). */
export const MIN_GAP_MINUTES = 30;

/** Izgarada gösterilecek olay (randevu veya blok). */
export interface GridEvent {
  /** Olay türü. */
  kind: 'appointment' | 'block';
  /** Benzersiz anahtar: 'a'+id (randevu) veya 'b'+id (blok). */
  key: string;
  /** Başlangıç dakikası (gece yarısından itibaren). */
  startMin: number;
  /** Bitiş dakikası (gece yarısından itibaren). */
  endMin: number;
  /** Atanan şerit indeksi (0 tabanlı). */
  lane: number;
  /** Aynı çakışma kümesindeki toplam şerit sayısı. */
  lanes: number;
  /** Randevu verisi (kind === 'appointment' ise). */
  appointment?: Appointment;
  /** Blok verisi (kind === 'block' ise). */
  block?: TimeBlock;
}

/** Izgara düzeni sonucu. */
export interface GridLayout {
  /** Izgaranın başlangıç dakikası (saat başına yuvarlanmış). */
  startMin: number;
  /** Izgaranın bitiş dakikası (saat başına yuvarlanmış). */
  endMin: number;
  /** Yerleştirilmiş olaylar. */
  events: GridEvent[];
  /** Gösterilecek boş aralıklar (MIN_GAP_MINUTES'ten uzun olanlar). */
  gaps: Gap[];
}

/**
 * ISO saat stringini (YYYY-MM-DDTHH:mm:ss) gece yarısından dakikaya çevirir.
 * @param iso - 'YYYY-MM-DDTHH:mm:ss' formatında string
 * @returns Dakika cinsinden değer
 */
export function minutesOf(iso: string): number {
  const hour = Number(iso.slice(11, 13));
  const minute = Number(iso.slice(14, 16));
  return hour * 60 + minute;
}

/**
 * Randevu ve bloklardan takvim ızgarası düzenini oluşturur.
 * @param appointments - Randevu listesi
 * @param blocks - Blok listesi
 * @param freeSlots - Boş slot başlangıçları ('HH:mm:ss')
 * @param stepMinutes - Slot adım dakikası
 * @param nowMinutes - Şu anki dakika (gece yarısından itibaren)
 * @returns GridLayout veya hiç olay/slot yoksa null
 */
export function buildGrid(
  appointments: Appointment[],
  blocks: TimeBlock[],
  freeSlots: string[],
  stepMinutes: number,
  nowMinutes: number
): GridLayout | null {
  // CANCELED ve REJECTED randevuları at
  const validAppointments = appointments.filter(
    (a) => a.status !== 'CANCELED' && a.status !== 'REJECTED'
  );

  // Olayları birleştir: randevular + bloklar
  const rawEvents: {
    kind: 'appointment' | 'block';
    key: string;
    startMin: number;
    endMin: number;
    appointment?: Appointment;
    block?: TimeBlock;
  }[] = [];

  for (const appt of validAppointments) {
    const startMin = minutesOf(appt.startTime);
    let endMin = minutesOf(appt.endTime);
    if (endMin <= startMin) endMin = startMin + stepMinutes;
    rawEvents.push({
      kind: 'appointment',
      key: 'a' + appt.id,
      startMin,
      endMin,
      appointment: appt,
    });
  }

  for (const block of blocks) {
    const startMin = minutesOf(block.startTime);
    let endMin = minutesOf(block.endTime);
    if (endMin <= startMin) endMin = startMin + stepMinutes;
    rawEvents.push({
      kind: 'block',
      key: 'b' + block.id,
      startMin,
      endMin,
      block,
    });
  }

  if (rawEvents.length === 0 && freeSlots.length === 0) return null;

  // Başlangıç ve bitiş dakikalarını topla (freeSlots ham liste, nowMinutes filtresi YOK)
  const allStarts: number[] = [];
  const allEnds: number[] = [];

  for (const ev of rawEvents) {
    allStarts.push(ev.startMin);
    allEnds.push(ev.endMin);
  }

  for (const slot of freeSlots) {
    const m = Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3, 5));
    allStarts.push(m);
    allEnds.push(m + stepMinutes);
  }

  const minStart = Math.min(...allStarts);
  const maxEnd = Math.max(...allEnds);

  const startMin = Math.floor(minStart / 60) * 60;
  const endMin = Math.ceil(maxEnd / 60) * 60;

  // Olayları sırala: startMin artan, eşitse endMin azalan
  rawEvents.sort((a, b) => {
    if (a.startMin !== b.startMin) return a.startMin - b.startMin;
    return b.endMin - a.endMin;
  });

  // Çakışma kümelerini oluştur ve şerit ata
  const events: GridEvent[] = [];
  const clusters: { events: typeof rawEvents }[] = [];

  for (const ev of rawEvents) {
    // Bu olayla çakışan kümeyi bul (dolaylı çakışma dahil)
    let clusterIndex = -1;
    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i];
      let overlaps = false;
      for (const ce of cluster.events) {
        if (ev.startMin < ce.endMin && ce.startMin < ev.endMin) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) {
        clusterIndex = i;
        break;
      }
    }

    if (clusterIndex === -1) {
      // Yeni küme
      clusters.push({ events: [ev] });
      clusterIndex = clusters.length - 1;
    } else {
      clusters[clusterIndex].events.push(ev);
    }
  }

  // Her küme içinde şerit atama
  for (const cluster of clusters) {
    // Küme içi olayları startMin artan, endMin azalan sırala (zaten genel sıralama bu, ama güvenlik için)
    cluster.events.sort((a, b) => {
      if (a.startMin !== b.startMin) return a.startMin - b.startMin;
      return b.endMin - a.endMin;
    });

    const laneEnds: number[] = []; // her şeritin son bitiş dakikası
    for (const ev of cluster.events) {
      let assignedLane = -1;
      for (let i = 0; i < laneEnds.length; i++) {
        if (ev.startMin >= laneEnds[i]) {
          assignedLane = i;
          laneEnds[i] = ev.endMin;
          break;
        }
      }
      if (assignedLane === -1) {
        assignedLane = laneEnds.length;
        laneEnds.push(ev.endMin);
      }
      events.push({
        kind: ev.kind,
        key: ev.key,
        startMin: ev.startMin,
        endMin: ev.endMin,
        lane: assignedLane,
        lanes: 0, // küme bitince yazılır
        appointment: ev.appointment,
        block: ev.block,
      });
    }
    // Kümedeki her olay kümenin toplam şerit sayısını alır
    for (let i = events.length - cluster.events.length; i < events.length; i++) events[i].lanes = laneEnds.length;
  }

  // Boşlukları hesapla ve filtrele
  const allGaps = mergeSlots(freeSlots, stepMinutes, nowMinutes);
  const gaps = allGaps.filter((g) => {
    const start = Number(g.start.slice(0, 2)) * 60 + Number(g.start.slice(3, 5));
    const end = Number(g.end.slice(0, 2)) * 60 + Number(g.end.slice(3, 5));
    return end - start >= MIN_GAP_MINUTES;
  });

  return { startMin, endMin, events, gaps };
}
