import { request } from '../core/api/client';
import type {
  Business,
  CreateStaffPayload,
  Dashboard,
  Invite,
  PickedFile,
  Service,
  ServicePayload,
  StaffProfile,
  UpdateBusinessPayload,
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
