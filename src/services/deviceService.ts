import { Platform } from 'react-native';

import { request } from '../core/api/client';
import { getInstallationId } from '../core/storage/prefs';

/** Bu telefonun bildirim adresini hesaba bağlar (tekrar çağrılması zararsızdır). */
export const registerDevice = async (token: string): Promise<void> =>
  request('POST', '/api/panel/devices', { body: { token, platform: Platform.OS, installationId: await getInstallationId() } });

/** Çıkışta: bu telefona artık bildirim gitmesin. */
export const unregisterDevice = (token: string): Promise<void> =>
  request('DELETE', `/api/panel/devices?token=${encodeURIComponent(token)}`);
