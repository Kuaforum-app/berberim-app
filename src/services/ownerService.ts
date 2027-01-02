import { request } from '../core/api/client';
import type {
  Announcement,
  AnnouncementDetail,
  AnnouncementRecipient,
  AnnouncementRecipientStatus,
  AudiencePreview,
  Business,
  CashEntry,
  CashSummary,
  CreateAnnouncementPayload,
  CreateCashEntryPayload,
  CreateStaffPayload,
  Dashboard,
  Invite,
  PickedFile,
  ReviewItem,
  Service,
  ServicePayload,
  StaffProfile,
  UpdateAnnouncementPayload,
  UpdateBusinessPayload,
  UpdateCashEntryPayload,
  UpdateStaffPayload,
} from '../models/types';
import { buildForm } from './upload';

/** İşletme sahibine özel uçlar (/api/owner). */

export const getBusiness = (): Promise<Business> => request('GET', '/api/owner/business');
export const updateBusiness = (p: UpdateBusinessPayload): Promise<Business> => request('PUT', '/api/owner/business', { body: p });

/** Fotoğraflar galeriye, videolar video listesine eklenir; güncel işletmeyi döner. */
export async function addBusinessMedia(files: PickedFile[]): Promise<Business> {
  return request('POST', '/api/owner/business/media', { form: await buildForm('files', files) });
}
/** Galeri fotoğrafına ya da videoya hizmet ve kısa başlık bağlar; ikisi de boşsa etiket kalkar. */
export const tagBusinessMedia = (url: string, serviceId: number | null, caption: string | null): Promise<Business> =>
  request('PUT', '/api/owner/business/media/tag', { body: { url, serviceId, caption } });
export const removeBusinessMedia = (url: string): Promise<Business> => request('DELETE', `/api/owner/business/media?url=${encodeURIComponent(url)}`);

/** Bugün'deki profil tamamlama satırını hesapta kapatır (tekrar çağrı zararsız). */
export const dismissProfileHint = (): Promise<void> => request('POST', '/api/owner/profile-hint/dismiss');

export const getOwnerDashboard = (date?: string): Promise<Dashboard> => request('GET', `/api/owner/dashboard${date ? `?date=${date}` : ''}`);

export const getAllServices = (): Promise<Service[]> => request('GET', '/api/owner/services');
export const createService = (p: ServicePayload): Promise<Service> => request('POST', '/api/owner/services', { body: p });
export const updateService = (id: number, p: ServicePayload): Promise<Service> => request('PUT', `/api/owner/services/${id}`, { body: p });
export const deleteService = (id: number): Promise<void> => request('DELETE', `/api/owner/services/${id}`);

export const getAllStaff = (): Promise<StaffProfile[]> => request('GET', '/api/owner/staff');
export const createStaff = (p: CreateStaffPayload): Promise<StaffProfile> => request('POST', '/api/owner/staff', { body: p });
export const updateStaff = (id: number, p: UpdateStaffPayload): Promise<StaffProfile> => request('PUT', `/api/owner/staff/${id}`, { body: p });

/** Çalışan davetleri: bekleyenler, yeni kod, iptal. */
export const getInvites = (): Promise<Invite[]> => request('GET', '/api/owner/invites');
export const createInvite = (fullName: string | null): Promise<Invite> => request('POST', '/api/owner/invites', { body: { fullName } });
export const cancelInvite = (id: number): Promise<void> => request('DELETE', `/api/owner/invites/${id}`);

/** Kasa / Gelir-Gider (yalnız sahip). */
export function getCashSummary(params?: { from?: string; to?: string }): Promise<CashSummary> {
  const qs = new URLSearchParams();
  if (params?.from) qs.set('from', params.from);
  if (params?.to) qs.set('to', params.to);
  const q = qs.toString();
  return request('GET', `/api/owner/cash${q ? `?${q}` : ''}`);
}
export const createCashEntry = (p: CreateCashEntryPayload): Promise<CashEntry> =>
  request('POST', '/api/owner/cash', { body: p });
export const updateCashEntry = (id: number, p: UpdateCashEntryPayload): Promise<CashEntry> =>
  request('PATCH', `/api/owner/cash/${id}`, { body: p });
export const deleteCashEntry = (id: number): Promise<void> => request('DELETE', `/api/owner/cash/${id}`);

/** Değerlendirmeye işletme sahibi yanıtı yazar veya temizler (reply=null). */
export const replyReview = (id: number, reply: string | null): Promise<ReviewItem> =>
  request('PUT', `/api/owner/reviews/${id}/reply`, { body: { reply } });

/** Toplu duyuru ve müşteri bildirimleri (V34, yalnız sahip). */
export const getAnnouncementAudiencePreview = (): Promise<AudiencePreview> =>
  request('GET', '/api/owner/announcements/audience-preview');

export const getAnnouncements = (): Promise<Announcement[]> =>
  request('GET', '/api/owner/announcements');

export const getAnnouncementDetail = (id: number): Promise<AnnouncementDetail> =>
  request('GET', `/api/owner/announcements/${id}`);

export const createAnnouncement = (p: CreateAnnouncementPayload): Promise<AnnouncementDetail> =>
  request('POST', '/api/owner/announcements', { body: p });

export const updateAnnouncement = (id: number, p: UpdateAnnouncementPayload): Promise<Announcement> =>
  request('PATCH', `/api/owner/announcements/${id}`, { body: p });

export const updateAnnouncementRecipient = (
  announcementId: number,
  recipientId: number,
  status: AnnouncementRecipientStatus,
): Promise<AnnouncementRecipient> =>
  request('PATCH', `/api/owner/announcements/${announcementId}/recipients/${recipientId}`, { body: { status } });

export const deleteAnnouncement = (id: number): Promise<void> =>
  request('DELETE', `/api/owner/announcements/${id}`);
