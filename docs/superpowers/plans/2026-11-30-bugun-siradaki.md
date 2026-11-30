# Bugün: "Sıradaki" üstte — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bugün ekranında kişinin sıradaki işi en üstte, boş aralıkları hemen altında; akışta süre; özet en altta tek satır.

**Architecture:** Saf hesaplar (`pickNext`, `mergeSlots`) `src/core/today.ts`'de, Node testiyle. Boş saatler yeni `useMyGaps` hook'u (mevcut `getFreeSlots`, backend değişmez). `TodayScreen` yeniden sıralanır; halka ve 4 kutu kalkar.

**Tech Stack:** Expo / React Native, TypeScript, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-30-bugun-siradaki-design.md` (kullanıcı 30 Kas'ta 3 kararı onayladı)

## Global Constraints
- Dil: "personel", "işletme"; Türkçe tipografik tırnaklara dokunma.
- Renk/ölçü `core/theme.ts` token'larından; bileşene sabit renk gömme (mevcut `TEAL`, `'#17766D'` token'a taşınır).
- Dokunma alanı ≥ 44; erişilebilirlik etiketi her düğmede.
- Ekran servis çağırmaz; hook kullanır.
- `tests/core.test.ts` web ile birebir aynı kalır: yeni testler AYRI dosyada (`tests/today.test.ts`).
- Doğrulama: `npm run typecheck && npm run lint && npm test` (yeni lint uyarısı yok).

## Review Focus
- Sahip çalışmıyor (kendi randevusu yok): şerit "Bugün başka randevun yok", boş saat satırı gizli; ekran bozulmaz.
- Boş saat isteği hata verir / ağ yok: satır sessizce gizlenir, ekranın geri kalanı çalışır.
- Gece yarısı/mesai bitti: availability `[]` → satır gizli; geçmiş saatler hiç görünmez (`mergeSlots` testi).
- Randevu başlamış ama bitmemiş: "ŞU AN · X DK KALDI" (`pickNext` testi).
- Bekleyen istek erken saatte: sıradaki sayılmaz (`pickNext` testi).

---

### Task 1: Saf hesaplar + testler

**Files:**
- Create: `src/core/today.ts`
- Create: `tests/today.test.ts`
- Modify: `package.json` → `"test": "node --test tests/core.test.ts tests/today.test.ts"`

**Interfaces:**
- Produces:
  - `export interface Gap { start: string; end: string }` ("HH:mm")
  - `export function mergeSlots(slots: string[], stepMinutes: number, nowMinutes: number): Gap[]` — `slots` "HH:mm:ss" (sırasız olabilir); başlangıcı `nowMinutes`'tan (gece yarısından dakika) önce olan atılır; ardışık (fark = step) olanlar birleşir; `end = son + step`.
  - `export type NextInfo = { appt: Appointment; inProgress: boolean; minutes: number } | null` — `minutes`: başlamadıysa başlamaya kalan, başladıysa bitişe kalan (yukarı yuvarlanmış dk).
  - `export function pickNext(list: Appointment[], nowMs: number, staffId: number | null): NextInfo` — yalnız `CONFIRMED`, `staffId` null değilse yalnız o personel, `endTime > now`, en erken `startTime`.

- [ ] **Step 1: Testleri yaz** (`tests/today.test.ts`, `import type`/`import` `../src/core/today.ts`; randevu nesneleri için küçük `mk(id, start, end, status, staffId)` yardımcısı, diğer alanlar `as Appointment`)
  - `mergeSlots(['09:00:00','09:15:00','09:30:00','11:00:00','11:15:00'], 15, 0)` → `[{start:'09:00',end:'09:45'},{start:'11:00',end:'11:30'}]`
  - sırasız giriş aynı sonucu verir
  - `nowMinutes = 9*60+20` → ilk aralık `{start:'09:30',end:'09:45'}`
  - `[]` → `[]`
  - `pickNext`: bekleyen 10:00 + onaylı 11:00 → 11:00, `inProgress:false`, now 10:50'de `minutes:10`
  - 11:00–11:30 onaylı, now 11:10 → `inProgress:true, minutes:20`
  - başka personelin 10:00'ı, `staffId=1` iken atlanır; `staffId=null` iken seçilir
  - bitmiş (end ≤ now) ve `COMPLETED` atlanır; hiçbiri yoksa `null`
- [ ] **Step 2:** `npm test` → yeni testler FAIL (modül yok)
- [ ] **Step 3:** `src/core/today.ts`'yi yaz (saat ayrıştırma `startTime` ISO yerel → `new Date(...).getTime()`, ekrandaki mevcut kullanım gibi)
- [ ] **Step 4:** `npm test` → hepsi PASS; `npm run typecheck` temiz
- [ ] **Step 5:** Commit yok (kullanıcı ekranda görünce toplu commit)

### Task 2: `useMyGaps` hook'u

**Files:**
- Create: `src/viewmodels/useMyGaps.ts`

**Interfaces:**
- Consumes: `mergeSlots`, `Gap` (Task 1); `panel.getFreeSlots(date, durationMinutes, staffId?)`; `useSession()` (`session.staffId`, `isOwner`); `useResource`.
- Produces: `export function useMyGaps(): { gaps: Gap[]; silentReload: () => Promise<void> }`

- [ ] **Step 1:** `useResource(() => getFreeSlots(todayIso(), 15, isOwner ? session.staffId : undefined), [isOwner, session?.staffId])` (personelde staffId gönderilmez: API "staffId yalnız sahip için"). Hata → `gaps: []`. `gaps = mergeSlots(data ?? [], 15, şimdikiDakika)`.
- [ ] **Step 2:** `npm run typecheck && npm run lint` temiz

### Task 3: Bugün ekranı yeniden sıralama

**Files:**
- Modify: `src/core/theme.ts` — açık ve koyu palete `teal` (açık `#1F9E92`, koyu `#6FD6C2`), `tealSoft` (açık `#E3F5F2`, koyu `#14332F`), `tealInk` (açık `#17766D`, koyu `#A8EBDD`)
- Create: `src/views/today/NextStrip.tsx`
- Modify: `src/views/today/TodayScreen.tsx`

**Interfaces:**
- Consumes: `pickNext`, `NextInfo` (Task 1); `useMyGaps` (Task 2); `minutesText`, `hm`, `money` (`core/format.ts`).
- Produces: `export function NextStrip({ info, onOpen }: { info: NextInfo; onOpen: (a: Appointment) => void })`

- [ ] **Step 1: NextStrip.** `info` null → tek satır "Bugün başka randevun yok" (caption). Değilse `tealSoft` zemin, gölgesiz, `radius.lg`: üst etiket 11/700 `tealInk` — `SIRADAKİ · {X} SONRA` (dakika `minutesText` büyük harf; 0 ise `ŞİMDİ`) ya da `ŞU AN · {X} KALDI`; büyük satır 24/800 `hm(start)` + müşteri adı; alt satır `Hizmet · minutesText(durationMinutes) · money(totalPrice)`; sağda telefon varsa 44×44 ara düğmesi (`Linking.openURL('tel:…')`, etiket "Müşteriyi ara"). Şeride dokununca `onOpen(appt)`. Ara düğmesi ayrı Pressable, şeridin İÇİNDE değil yanında (iç içe dokunma olmasın: satır `View` > [ana Pressable flex:1, ara Pressable]).
- [ ] **Step 2: TodayScreen sırası:** başlık → `NextStrip` (`pickNext(data.todayAppointments, now, isOwner ? session.staffId : null)` — personel dashboard'u zaten yalnız kendisi) → **BOŞ SAATLERİN** (`gaps` ilk 4 hap "13:45–14:30", fazlası "+N"; `closedNote` "bugün kapalı" ise hap yerine "Bugün kapalı"; gaps boşsa bölüm yok) → mevcut uyarılar (bekleyen, abonelik, SetupCard, profil satırı) aynen → GÜNÜN AKIŞI → EKİP → **özet satırı** (caption: `%{occupancy} dolu · {todayCount} randevu · {money(expected)} beklenen`; "yarın kapalı" notu varsa sonuna ekle) → 72 px boşluk.
- [ ] **Step 3: FlowRow:** sağdaki fiyat → `minutesText(a.durationMinutes)`; fiyat meta satırına (`hm–hm · personel · fiyat · hatırlatıldı ✓`). Sıradaki vurgusu `colors.teal`/`tealInk` (sabit renkler kalkar). `nextId` = `pickNext(...)?.appt.id`.
- [ ] **Step 4:** `Ring`, `Tile`, `TEAL`, `dayLongName` (kullanılmıyorsa), `summary/tiles/tile*` stilleri silinir. Odakta `gaps.silentReload()` de çağrılır; `data` değişince (useEffect) gaps yenilenir.
- [ ] **Step 5:** `npm run typecheck && npm run lint && npm test` temiz, TodayScreen/NextStrip'te yeni uyarı yok
- [ ] **Step 6:** Emülatörde (canlı veri, işlem YAPMADAN) açık + koyu temada ekran görüntüsü; kullanıcı görsün → onaylarsa commit + push (`feat(app): Bugün sıradaki üstte, boş saatler, akışta süre`)
- [ ] **Step 7:** `frontend-devir.md` güncelle
