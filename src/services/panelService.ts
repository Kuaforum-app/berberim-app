import { request } from '../core/api/client';
import { collectDays } from '../core/dayRange';
import type {
  PanelNotification,
  Appointment,
  AppointmentStatus,
  ApprovePayload,
  BusinessReviews,
  CustomerDetail,
  CustomerDirectoryItem,
  CustomerFilter,
  CustomerSummary,
  CreateSessionPackagePayload,
  Dashboard,
  DayAvailability,
  ManualAppointmentPayload,
  PickedFile,
  Service,
  SessionPackage,
  SessionPackageDetail,
  SessionPackageStatus,
  StaffBrief,
  StaffProfile,
  Stats,
  TimeBlock,
  UpdateMyProfilePayload,
  UpdateSessionPackagePayload,
  UpsertCustomerPayload,
  UseSessionPayload,
} from '../models/types';
import { buildForm } from './upload';

/** Personel paneli uçları (/api/panel). STAFF kendi takvimini, OWNER tüm işletmeyi görür. */

export const getDashboard = (date?: string): Promise<Dashboard> => request('GET', `/api/panel/dashboard${date ? `?date=${date}` : ''}`);

export function getAppointments(from: string, to: string, staffId?: number | null): Promise<Appointment[]> {
  const q = new URLSearchParams({ from, to });
  if (staffId != null) q.set('staffId', String(staffId));
  return request('GET', `/api/panel/appointments?${q}`);
}

export const createManualAppointment = (p: ManualAppointmentPayload): Promise<Appointment> => request('POST', '/api/panel/appointments', { body: p });

export const approveAppointment = (id: number, p: ApprovePayload): Promise<Appointment> => request('PATCH', `/api/panel/appointments/${id}/approve`, { body: p });

export const rejectAppointment = (id: number, reason: string | null): Promise<Appointment> =>
  request('PATCH', `/api/panel/appointments/${id}/reject`, { body: { reason } });

export const setAppointmentStatus = (id: number, status: AppointmentStatus): Promise<Appointment> =>
  request('PATCH', `/api/panel/appointments/${id}/status`, { body: { status } });

export const rescheduleAppointment = (id: number, startTime: string, staffId?: number | null): Promise<Appointment> =>
  request('PATCH', `/api/panel/appointments/${id}/reschedule`, { body: { startTime, staffId: staffId ?? null } });

/** Müşteriye gönderilen saat önerisini geri çeker. */
export const cancelProposal = (id: number): Promise<Appointment> => request('DELETE', `/api/panel/appointments/${id}/proposal`);

/** Manuel ekleme / taşıma ekranı için o günün boş saatleri ("HH:mm:ss"). */
/** Müşteriye WhatsApp'tan hatırlatıldı olarak işaretle (yalnız onaylı randevu). */
export const markReminded = (id: number): Promise<Appointment> => request('POST', `/api/panel/appointments/${id}/reminded`);

export function getFreeSlots(date: string, durationMinutes: number, staffId?: number | null): Promise<string[]> {
  const q = new URLSearchParams({ date, durationMinutes: String(durationMinutes) });
  if (staffId != null) q.set('staffId', String(staffId));
  return request('GET', `/api/panel/availability?${q}`);
}

/** Manuel ekleme gün şeridi: önümüzdeki günlerde bu süreye boş yer var mı (kapalı/dolu günler soluk gösterilir). */
export function getFreeDays(durationMinutes: number, staffId?: number | null, days = 14): Promise<DayAvailability[]> {
  return collectDays<DayAvailability>((count, from) => {
    const q = new URLSearchParams({ durationMinutes: String(durationMinutes), days: String(count) });
    if (staffId != null) q.set('staffId', String(staffId));
    if (from) q.set('from', from);
    return request('GET', `/api/panel/availability/days?${q}`);
  }, days);
}

export const searchCustomers = (q: string): Promise<CustomerSummary[]> => request('GET', `/api/panel/customers?q=${encodeURIComponent(q)}`);

export function getCustomerDirectory(params?: { q?: string; filter?: CustomerFilter; staffId?: number | null }): Promise<CustomerDirectoryItem[]> {
  const sp = new URLSearchParams();
  if (params?.q?.trim()) sp.set('q', params.q.trim());
  if (params?.filter && params.filter !== 'ALL') sp.set('filter', params.filter);
  if (params?.staffId != null) sp.set('staffId', String(params.staffId));
  const qs = sp.toString();
  return request('GET', `/api/panel/customers/directory${qs ? `?${qs}` : ''}`);
}

export const getCustomerDetail = (phone: string): Promise<CustomerDetail> =>
  request('GET', `/api/panel/customers/detail?phone=${encodeURIComponent(phone)}`);

export const upsertCustomer = (p: UpsertCustomerPayload): Promise<CustomerDirectoryItem> =>
  request('PUT', '/api/panel/customers', { body: p });

export const deleteCustomer = (phone: string): Promise<void> =>
  request('DELETE', `/api/panel/customers?phone=${encodeURIComponent(phone)}`);

export const getReviews = (): Promise<BusinessReviews> => request('GET', '/api/panel/reviews');

export function getSessionPackages(params?: {
  status?: SessionPackageStatus | 'ALL';
  phone?: string;
  q?: string;
}): Promise<SessionPackage[]> {
  const sp = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
  if (params?.phone?.trim()) sp.set('phone', params.phone.trim());
  if (params?.q?.trim()) sp.set('q', params.q.trim());
  const qs = sp.toString();
  return request('GET', `/api/panel/packages${qs ? `?${qs}` : ''}`);
}

export const getSessionPackageDetail = (id: number): Promise<SessionPackageDetail> =>
  request('GET', `/api/panel/packages/${id}`);

export const createSessionPackage = (p: CreateSessionPackagePayload): Promise<SessionPackage> =>
  request('POST', '/api/panel/packages', { body: p });

export const updateSessionPackage = (id: number, p: UpdateSessionPackagePayload): Promise<SessionPackage> =>
  request('PATCH', `/api/panel/packages/${id}`, { body: p });

export const useSessionPackage = (id: number, p?: UseSessionPayload): Promise<SessionPackageDetail> =>
  request('POST', `/api/panel/packages/${id}/use`, { body: p ?? {} });

export const undoSessionUsage = (packageId: number, usageId: number): Promise<SessionPackageDetail> =>
  request('DELETE', `/api/panel/packages/${packageId}/usages/${usageId}`);

export const deleteSessionPackage = (id: number): Promise<void> =>
  request('DELETE', `/api/panel/packages/${id}`);

export function getBlocks(from: string, to: string, staffId?: number | null): Promise<TimeBlock[]> {
  const q = new URLSearchParams({ from, to });
  if (staffId != null) q.set('staffId', String(staffId));
  return request('GET', `/api/panel/blocks?${q}`);
}

export const createBlock = (p: { staffId: number | null; startTime: string; endTime: string; reason: string | null; force?: boolean }): Promise<TimeBlock> =>
  request('POST', '/api/panel/blocks', { body: p });

/** Yalnız gönderilen alanlar değişir; `reason: ""` açıklamayı siler. Randevu çakışmasında 400, `force` ile geçer. */
export const updateBlock = (
  id: number,
  p: { startTime?: string; endTime?: string; reason?: string; force?: boolean },
): Promise<TimeBlock> => request('PATCH', `/api/panel/blocks/${id}`, { body: p });

export const deleteBlock =(id: number): Promise<void> => request('DELETE', `/api/panel/blocks/${id}`);

export const getMyProfile = (): Promise<StaffProfile> => request('GET', '/api/panel/me');
export const updateMyProfile = (p: UpdateMyProfilePayload): Promise<StaffProfile> => request('PUT', '/api/panel/me', { body: p });
export const updateMyServices = (serviceIds: number[]): Promise<StaffProfile> => request('PUT', '/api/panel/me/services', { body: { serviceIds } });

export async function addPortfolio(files: PickedFile[]): Promise<StaffProfile> {
  return request('POST', '/api/panel/me/portfolio', { form: await buildForm('files', files) });
}
/** Portföydeki işe hizmet ve kısa başlık bağlar; ikisi de boşsa etiket kalkar. */
export const tagPortfolio = (url: string, serviceId: number | null, caption: string | null): Promise<StaffProfile> =>
  request('PUT', '/api/panel/me/portfolio/tag', { body: { url, serviceId, caption } });
export const removePortfolio = (url: string): Promise<StaffProfile> => request('DELETE', `/api/panel/me/portfolio?url=${encodeURIComponent(url)}`);

/** Tek dosya yükler (örn. profil fotoğrafı); dönen url profil alanına yazılır. */
export async function uploadFile(file: PickedFile): Promise<{ url: string; type: 'IMAGE' | 'VIDEO' }> {
  return request('POST', '/api/panel/uploads', { form: await buildForm('file', [file]) });
}

export const getServices = (): Promise<Service[]> => request('GET', '/api/panel/services');
export const getStaff = (): Promise<StaffBrief[]> => request('GET', '/api/panel/staff');

/** Hesabı sil (şifreyle onay). Sahipse işletme bütünüyle silinir. */
/** Şifreyle ya da Google/Apple'dan o an alınmış kimlik jetonuyla hesap silme. */
/** Hesap silmeden önce: silinince müşteriye haber gitmeyen ileri tarihli randevu sayısı (sahip: işletme, çalışan: kendi). */
export const getDeletionPreview = (): Promise<{ upcomingAppointments: number }> => request('GET', '/api/panel/me/delete-account');

export const deleteAccount = (auth: { password: string } | { provider: 'GOOGLE' | 'APPLE'; idToken: string }): Promise<void> =>
  request('POST', '/api/panel/me/delete-account', { body: auth });

/** Bekleyen: son 7 günün hâlâ iş bekleyen (ACTION) bildirimleri, en yenisi önce. */
export const getPendingNotifications = (): Promise<PanelNotification[]> => request('GET', '/api/panel/notifications?state=ACTION&days=7');

/** Geçmiş: ACTION olmayanlar, son 30 gün, en yenisi önce; `before` = önceki sayfanın son createdAt'i. */
export const getNotificationHistory = (before?: string): Promise<PanelNotification[]> =>
  request('GET', `/api/panel/notifications?history=true&days=30&limit=${HISTORY_PAGE}${before ? `&before=${encodeURIComponent(before)}` : ''}`);
export const HISTORY_PAGE = 50;


/** `to` gönderilmez: sunucu bugünü kullanır. */
export function getStats(from: string, staffId: number | null): Promise<Stats> {
  return request<Stats>('GET', `/api/panel/stats?from=${from}${staffId != null ? `&staffId=${staffId}` : ''}`);
}

