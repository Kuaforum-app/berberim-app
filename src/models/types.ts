import type { PlanName } from '../core/plan';
/** Backend (API.md) JSON şekillerinin TypeScript karşılıkları. */

export type Role = 'ADMIN' | 'OWNER' | 'STAFF';
export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELED' | 'REJECTED' | 'NO_SHOW';
export type AppointmentSource = 'ONLINE' | 'MANUAL';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  role: Role;
  staffId: number | null;
  businessId: number | null;
  fullName: string;
  businessName: string | null;
  businessSlug: string | null;
  subscriptionEndsAt: string | null;
  subscriptionActive: boolean;
  trial: boolean;
  /** E-posta doğrulandı mı (uygulamadan kaydolan sahip doğrulayana kadar müşteri sayfası kapalı). */
  emailVerified: boolean;
  /** İşletme sayfası müşterilere açık mı. */
  businessPublished: boolean | null;
  /** Kurulum sihirbazı tamamlandı mı (sunucuda tutulur; eski sunucu bu alanı göndermez). */
  setupCompleted?: boolean | null;
  /** Sahip "profil tamamlama" satırını kapattı mı (hesapta tutulur; eski sunucu göndermez). */
  profileHintDismissed?: boolean | null;
  /** Kart aboneliği yürüyor, süre kendiliğinden uzayacak (eski sunucu göndermez). */
  autoRenew?: boolean;
}

/** Cihazda saklanan oturum (sadece OWNER ve STAFF mobil uygulamayı kullanır). */
export interface Session {
  token: string;
  refreshToken: string;
  role: 'OWNER' | 'STAFF';
  staffId: number;
  businessId: number;
  fullName: string;
  businessName: string;
  businessSlug: string;
  subscriptionEndsAt: string | null;
  subscriptionActive: boolean;
  trial: boolean;
  emailVerified: boolean;
  businessPublished: boolean;
  /** Kurulum sihirbazı tamamlandı mı. null: sunucu bildirmedi. */
  setupCompleted: boolean | null;
  /** Profil tamamlama satırı kapatıldı mı. null: sunucu bildirmedi. */
  profileHintDismissed: boolean | null;
  /** Kart aboneliği yürüyor, süre kendiliğinden uzayacak (eski kayıtlı oturumda yoktur). */
  autoRenew?: boolean;
}

export interface ServiceBrief {
  id: number;
  name: string;
  price: number;
  durationMinutes: number | null;
}

export interface Appointment {
  id: number;
  staffId: number;
  staffName: string;
  customerName: string;
  customerPhone: string | null;
  services: ServiceBrief[];
  startTime: string;
  endTime: string;
  durationMinutes: number;
  suggestedDurationMinutes: number;
  totalPrice: number;
  status: AppointmentStatus;
  source: AppointmentSource;
  note: string | null;
  rejectReason: string | null;
  createdAt: string;
  /** false: müşteri "fark etmez" dedi; berberi sahip onaylarken seçer (staffId geçici olarak sahiptir). */
  staffAssigned: boolean;
  /** İşletme müşteriye WhatsApp'tan hatırlattığında dolar (POST /reminded); yoksa null. */
  customerRemindedAt?: string | null;
  /** Müşteriye gönderilen saat önerisi (onaylı ve telefonlu randevularda PATCH /reschedule ile set edilir). */
  proposedStartTime?: string | null;
  proposedEndTime?: string | null;
  proposedStaffId?: number | null;
  proposedStaffName?: string | null;
  proposalExpiresAt?: string | null;
  /** Müşterinin /r/ yönetim linki (sunucu isteğe bağlı gönderir). */
  manageUrl?: string | null;
  /** Müşterinin bu randevu saati için WhatsApp cevabı (18 Ara); cevap yoksa ya da randevu taşındıysa null. */
  customerReply?: 'GELIYORUM' | 'GELEMIYORUM' | 'BASKA_GUN' | null;
}

/** İşletmeye giden bildirimin kaydı (GET /api/panel/notifications, 90 gün tutulur). */
export interface PanelNotification {
  id: number;
  type: 'REQUEST' | 'CANCELED' | 'REMINDER' | 'STAFF_JOINED' | string;
  title: string;
  body: string | null;
  appointmentId: number | null;
  staffId: number | null;
  createdAt: string;
  /** Sunucu randevunun bugünkü hâline göre hesaplar: ACTION yapılacak, DONE halloldu, INFO bilgi. */
  state?: 'ACTION' | 'DONE' | 'INFO' | null;
  /** "Onay bekliyor", "Müşteriye hatırlat", "Onaylandı" gibi kısa durum yazısı. */
  stateLabel?: string | null;
}

export interface StaffDaySummary {
  staffId: number;
  fullName: string;
  avatarUrl: string | null;
  todayCount: number;
  completedToday: number;
  todayRevenue: number;
  occupancyPercent: number;
}

export interface Dashboard {
  date: string;
  todayCount: number;
  completedToday: number;
  remainingToday: number;
  pendingCount: number;
  nextAppointment: Appointment | null;
  todayRevenue: number;
  expectedTodayRevenue: number;
  weekRevenue: number;
  lastWeekSamePeriodRevenue: number;
  weekChangePercent: number | null;
  weekCompletedCount: number;
  occupancyPercent: number;
  freeSlotsToday: number;
  todayAppointments: Appointment[];
  staffSummaries: StaffDaySummary[] | null;
}

export interface Service {
  id: number;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number | null;
  active: boolean;
  sortOrder: number;
  /** Kombo hizmetin içindeki hizmetler (ör. "Saç + Sakal" → [Saç, Sakal]); kombo değilse [] (eski sunucuda yok). */
  includesServiceIds?: number[];
  /** Uzmanlık fotoğrafı (müşteri sitesinde "Uzmanlık alanlarımız"); yoksa null (eski sunucuda alan yok). */
  imageUrl?: string | null;
}

export interface StaffBrief {
  id: number;
  fullName: string;
  title: string | null;
  bio: string | null;
  avatarUrl: string | null;
  experienceYears: number | null;
  certificates: string[];
  portfolioImages: string[];
  serviceIds: number[];
}

/** Fotoğraf/videoya bağlı hizmet etiketi (8 Ara). Eski sunucuda alan gelmez. */
export interface MediaTag {
  url: string;
  serviceId: number | null;
  caption: string | null;
}

export interface StaffProfile {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  role: string;
  title: string | null;
  bio: string | null;
  avatarUrl: string | null;
  experienceYears: number | null;
  certificates: string[];
  portfolioImages: string[];
  portfolioItems?: MediaTag[];
  workStartTime: string | null;
  workEndTime: string | null;
  offDays: number[];
  serviceIds: number[];
  active: boolean;
  sortOrder: number;
  business: {
    id: number;
    name: string;
    slug: string;
    publicUrl: string;
    subscriptionEndsAt: string | null;
    subscriptionActive: boolean;
    /** İşletmenin açılış–kapanış saati: personelin saat seçicisi bununla sınırlanır.
     *  Eski sunucu göndermez; o zaman vitrin ucundan okunur, o da yoksa sınır uygulanmaz. */
    workStartTime?: string | null;
    workEndTime?: string | null;
    plan?: PlanName;
    maxStaff?: number | null;
    videoAllowed?: boolean;
    statsAllowed?: boolean;
    voiceAllowed?: boolean;
    whatsappAllowed?: boolean;
    whatsappAvailable?: boolean;
    latitude?: number | null;
    longitude?: number | null;
    reminderNote?: string | null;
  };
}

/** İşletme türü ve kitlesi (web'deki "Randevu al" filtreleri). */
export type BusinessCategory = 'KUAFOR' | 'GUZELLIK' | 'MASAJ_SPA' | 'NAIL_ART';
export type BusinessAudience = 'KADIN' | 'ERKEK' | 'KARMA';

export interface Business {
  id: number;
  name: string;
  slug: string;
  publicUrl: string;
  phoneNumber: string | null;
  address: string | null;
  bio: string | null;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  coverColor: string | null;
  instagramUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  category: BusinessCategory | null;
  audience: BusinessAudience | null;
  galleryImages: string[];
  videos: string[];
  galleryItems?: MediaTag[];
  videoItems?: MediaTag[];
  workStartTime: string;
  workEndTime: string;
  closedDays: number[];
  active: boolean;
  subscriptionEndsAt: string | null;
  subscriptionActive: boolean;
  trial: boolean;
  daysUntilExpiry: number | null;
  published: boolean;
  /** Paket ve sınırları (9 Ara); eski sunucu göndermez. */
  plan?: PlanName;
  maxStaff?: number | null;
  videoAllowed?: boolean;
  statsAllowed?: boolean;
  voiceAllowed?: boolean;
  /** HadiBakıma WhatsApp hattı açık mı; kapalıyken ayar gösterilmez. */
  whatsappAvailable?: boolean;
  /** Paket otomatik WhatsApp içeriyor mu (yalnız PRO); false iken ayar yerine kilit. */
  whatsappAllowed?: boolean;
  /** WhatsApp hatırlatma mesajının sonuna eklenecek kısa işletme notu (eski sunucuda yok). */
  reminderNote?: string | null;
}

export interface TimeBlock {
  id: number;
  staffId: number;
  staffName: string;
  startTime: string;
  endTime: string;
  reason: string | null;
}

export interface CustomerSummary {
  name: string;
  phone: string;
  visitCount: number;
  lastVisit: string;
}

export type CustomerFilter = 'ALL' | 'UPCOMING' | 'DUE' | 'NO_SHOW';

export interface CustomerDirectoryItem {
  phone: string;
  name: string;
  note: string | null;
  completedCount: number;
  noShowCount: number;
  canceledCount: number;
  totalAppointments: number;
  totalSpent: number;
  firstVisitAt: string | null;
  lastVisitAt: string | null;
  avgIntervalDays: number | null;
  expectedNextVisitDate: string | null;
  overdueDays: number | null;
  score: number | null;
  segment: 'GUCLU' | 'DUZENLI' | 'GECIKMIS' | 'RISKLI' | 'YENI' | string;
  nextAppointmentId: number | null;
  nextAppointmentStart: string | null;
  nextAppointmentRemindedAt: string | null;
  nextAppointmentManageUrl: string | null;
}

export interface CustomerDetail {
  summary: CustomerDirectoryItem;
  favoriteServices: string[];
  appointments: Appointment[];
}

export interface UpsertCustomerPayload {
  fullName: string;
  phone: string;
  note?: string | null;
}

export type SessionPackageStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELED';

export interface SessionPackage {
  id: number;
  customerName: string;
  customerPhone: string;
  title: string;
  serviceId: number | null;
  serviceName: string | null;
  totalSessions: number;
  completedSessions: number;
  remainingSessions: number;
  totalPrice: number | null;
  paidAmount: number | null;
  remainingAmount: number | null;
  status: SessionPackageStatus;
  expiresOn: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionPackageUsage {
  id: number;
  sessionNumber: number;
  usedAt: string;
  staffId: number | null;
  staffName: string | null;
  appointmentId: number | null;
  note: string | null;
}

export interface SessionPackageDetail {
  summary: SessionPackage;
  usages: SessionPackageUsage[];
}

export interface CreateSessionPackagePayload {
  customerName: string;
  customerPhone: string;
  title: string;
  serviceId?: number | null;
  totalSessions: number;
  totalPrice?: number | null;
  paidAmount?: number | null;
  expiresOn?: string | null;
  note?: string | null;
}

export interface UpdateSessionPackagePayload {
  title?: string;
  totalSessions?: number;
  totalPrice?: number | null;
  paidAmount?: number | null;
  status?: SessionPackageStatus;
  expiresOn?: string | null;
  clearExpiresOn?: boolean;
  note?: string | null;
}

export interface UseSessionPayload {
  usedAt?: string | null;
  appointmentId?: number | null;
  note?: string | null;
}

/* ---------- İstek gövdeleri ---------- */

export type SocialProvider = 'GOOGLE' | 'APPLE';

/** /api/auth/social cevabı: hesap varsa oturum, yoksa registrationRequired + sağlayıcıdan gelen e-posta/ad. */
export interface SocialAuthResponse {
  registrationRequired: boolean;
  session: AuthResponse | null;
  email: string | null;
  fullName: string | null;
}

export interface SocialRegisterPayload {
  provider: SocialProvider;
  idToken: string;
  businessName: string;
  fullName: string;
  phoneNumber: string;
  category: BusinessCategory;
  audience: BusinessAudience;
}

export interface RegisterBusinessPayload {
  businessName: string;
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  category: BusinessCategory;
  audience: BusinessAudience;
}

export interface ManualAppointmentPayload {
  staffId: number | null;
  serviceIds: number[];
  startTime: string;
  /** Boşsa sunucu "Müşteri" yazar (hızlı kayıt). */
  customerName: string | null;
  customerPhone: string | null;
  note: string | null;
  durationMinutes: number;
  totalPrice: number | null;
}

export interface ApprovePayload {
  durationMinutes: number;
  startTime?: string | null;
  staffId?: number | null;
  totalPrice?: number | null;
}

export interface ServicePayload {
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number | null;
  sortOrder?: number | null;
  active?: boolean | null;
  /** Gönderilmezse değişmez; [] kombo olmaktan çıkarır. */
  includesServiceIds?: number[];
  /** Uzmanlık fotoğrafı: gönderilmezse değişmez, "" kaldırır (null kaldırmaz). Yalnız bu işletmenin /uploads adresi. */
  imageUrl?: string;
}

export interface UpdateBusinessPayload {
  name?: string;
  phoneNumber?: string;
  address?: string;
  bio?: string;
  avatarUrl?: string;
  coverImageUrl?: string;
  coverColor?: string;
  instagramUrl?: string;
  workStartTime?: string;
  workEndTime?: string;
  closedDays?: number[];
  latitude?: number;
  longitude?: number;
  category?: BusinessCategory;
  audience?: BusinessAudience;
  reminderNote?: string;
}

export interface UpdateMyProfilePayload {
  fullName?: string;
  phoneNumber?: string;
  title?: string;
  bio?: string;
  avatarUrl?: string;
  experienceYears?: number;
  certificates?: string[];
  workStartTime?: string;
  workEndTime?: string;
  offDays?: number[];
  useBusinessHours?: boolean;
}

export interface CreateStaffPayload {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  title?: string;
  serviceIds?: number[];
}

export interface UpdateStaffPayload {
  active?: boolean;
  newPassword?: string;
  title?: string;
}

/** Galeriden seçilen dosya (expo-image-picker çıktısının sadeleştirilmiş hali). */
export interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
}

/** Gün şeridi: o gün seçilen süreye boş saat var mı. */
export interface DayAvailability {
  date: string;
  available: boolean;
  freeSlotCount: number;
  reason?: 'FULL' | 'CLOSED' | 'ENDED' | 'UNAVAILABLE' | null;
}

/** Sahibin oluşturduğu çalışan daveti. */
export interface Invite {
  id: number;
  code: string;
  /** Okunaklı hâli: K7M-42P */
  displayCode: string;
  fullName: string | null;
  /** PWA'daki davet sayfası */
  link: string;
  createdAt: string;
  expiresAt: string;
}

/** Kodu giren berbere gösterilen: hangi işletmeye katılıyor. */
export interface InvitePreview {
  code: string;
  businessName: string;
  businessAvatarUrl: string | null;
  fullName: string | null;
}

export interface JoinPayload {
  code: string;
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}

/** GET /api/panel/stats */
export interface StatsTotals {
  completedCount: number;
  noShowCount: number;
  canceledCount: number;
  rejectedCount: number;
  revenue: number;
  noShowPercent: number;
}
export interface StatsMonth {
  month: string;
  completedCount: number;
  noShowCount: number;
  revenue: number;
}
export interface StatsStaff {
  staffId: number;
  fullName: string;
  completedCount: number;
  noShowCount: number;
  revenue: number;
}
export interface StatsService {
  serviceId: number;
  name: string;
  count: number;
}
export interface Stats {
  from: string;
  to: string;
  totals: StatsTotals;
  months: StatsMonth[];
  staff: StatsStaff[];
  topServices: StatsService[];
  /** Yoğun günler: her zaman 7 öğe, 1 = Pazartesi … 7 = Pazar (eski sunucuda yok). */
  weekdays?: { dayOfWeek: number; count: number }[];
}

/** Kasa / Gelir-Gider (V32, /api/owner/cash) */
export type CashEntryType = 'INCOME' | 'EXPENSE';

export type CashCategory =
  | 'PRODUCT_SALE'
  | 'PACKAGE_PAYMENT'
  | 'OTHER_INCOME'
  | 'SUPPLIES'
  | 'RENT'
  | 'BILLS'
  | 'SALARY'
  | 'EQUIPMENT'
  | 'OTHER_EXPENSE';

export type CashPaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';

export interface CashEntry {
  id: number;
  entryType: CashEntryType;
  category: CashCategory;
  paymentMethod: CashPaymentMethod;
  amount: number;
  entryDate: string;
  description: string | null;
  staffName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CashMethodSummary {
  paymentMethod: CashPaymentMethod;
  income: number;
  expense: number;
  net: number;
}

export interface CashCategorySummary {
  category: CashCategory;
  total: number;
  count: number;
}

export interface CashSummary {
  from: string;
  to: string;
  appointmentIncome: number;
  completedAppointmentCount: number;
  manualIncome: number;
  totalIncome: number;
  totalExpense: number;
  netCash: number;
  pendingPackageReceivable: number;
  pendingPackageCount: number;
  byPaymentMethod: CashMethodSummary[];
  expenseByCategory: CashCategorySummary[];
  entries: CashEntry[];
}

export interface CreateCashEntryPayload {
  entryType: CashEntryType;
  category: CashCategory;
  paymentMethod: CashPaymentMethod;
  amount: number;
  entryDate?: string;
  description?: string | null;
}

export interface UpdateCashEntryPayload {
  entryType?: CashEntryType;
  category?: CashCategory;
  paymentMethod?: CashPaymentMethod;
  amount?: number;
  entryDate?: string;
  description?: string | null;
}

export interface ReviewItem {
  id: number;
  appointmentId: number;
  rating: number;
  comment: string | null;
  customerDisplayName: string;
  staffName: string | null;
  serviceSummary: string | null;
  ownerReply: string | null;
  ownerRepliedAt: string | null;
  createdAt: string;
}

export interface BusinessReviews {
  averageRating: number | null;
  reviewCount: number;
  /** 1..5 yıldız dağılımı (indeks 0 = 1 yıldız, indeks 4 = 5 yıldız). */
  distribution: number[];
  reviews: ReviewItem[];
}

export type AnnouncementKind = 'HOLIDAY' | 'HOURS' | 'CAMPAIGN' | 'GENERAL';
export type AnnouncementAudience = 'ALL' | 'UPCOMING' | 'OVERDUE' | 'REGULAR' | 'SHOWCASE_ONLY';
export type AnnouncementRecipientStatus = 'PENDING' | 'SENT' | 'SKIPPED';

export interface Announcement {
  id: number;
  title: string;
  message: string;
  kind: AnnouncementKind;
  audience: AnnouncementAudience;
  showOnShowcase: boolean;
  active: boolean;
  expiresAt: string | null;
  createdByName: string | null;
  createdAt: string;
  totalRecipients: number;
  sentCount: number;
  skippedCount: number;
  pendingCount: number;
}

export interface AnnouncementRecipient {
  id: number;
  customerName: string;
  customerPhone: string;
  status: AnnouncementRecipientStatus;
  sentAt: string | null;
}

export interface AnnouncementDetail {
  summary: Announcement;
  bookingUrl: string;
  recipients: AnnouncementRecipient[];
}

export interface AudiencePreview {
  all: number;
  upcoming: number;
  overdue: number;
  regular: number;
}

export interface CreateAnnouncementPayload {
  title: string;
  message: string;
  kind?: AnnouncementKind;
  audience?: AnnouncementAudience;
  showOnShowcase?: boolean;
  expiresInDays?: number | null;
}

export interface UpdateAnnouncementPayload {
  title?: string;
  message?: string;
  kind?: AnnouncementKind;
  showOnShowcase?: boolean;
  active?: boolean;
  expiresInDays?: number | null;
  clearExpiresAt?: boolean;
}
