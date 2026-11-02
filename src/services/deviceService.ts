import { Platform } from 'react-native';

import { request } from '../core/api/client';

/** Bu telefonun bildirim adresini hesaba bağlar (tekrar çağrılması zararsızdır). */
export const registerDevice = (token: string): Promise<void> =>
  request('POST', '/api/panel/devices', { body: { token, platform: Platform.OS } });

/** Çıkışta: bu telefona artık bildirim gitmesin. */
export const unregisterDevice = (token: string): Promise<void> =>
  request('DELETE', `/api/panel/devices?token=${encodeURIComponent(token)}`);
