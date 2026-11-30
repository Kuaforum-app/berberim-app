import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { PickedFile } from '../models/types';

/**
 * Seçilen dosyaları çok parçalı forma ekler.
 * Telefonda bytes() veren parça (Expo fetch biçimi), webde gerçek Blob kullanılır.
 * Backend dosya türünü uzantıdan da kontrol ettiği için adın uzantısı mutlaka doğru olmalıdır.
 */
export async function buildForm(field: string, files: PickedFile[]): Promise<FormData> {
  const form = new FormData();
  for (const f of files) {
    if (Platform.OS === 'web') {
      const blob = await (await fetch(f.uri)).blob();
      form.append(field, blob, f.name);
    } else {
      // Expo'nun fetch'i (SDK 58) RN'in {uri,name,type} parçasını göndermez ("Unsupported FormDataPart");
      // bytes() veren nesne ister. Ad ve tür bizden (uzantı backend için önemli), baytlar dosyadan.
      const part = { name: f.name, type: f.mimeType, bytes: () => new File(f.uri).bytes() };
      form.append(field, part as unknown as Blob);
    }
  }
  return form;
}

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-m4v': 'm4v',
};

/** expo-image-picker varlığından yüklenebilir dosya üretir (uzantıyı garantiler). */
export function toPickedFile(asset: { uri: string; fileName?: string | null; mimeType?: string | null; type?: string | null }, index: number): PickedFile {
  const isVideo = asset.type === 'video';
  const mime = asset.mimeType ?? (isVideo ? 'video/mp4' : 'image/jpeg');
  const ext = EXT_BY_MIME[mime.toLowerCase()] ?? (isVideo ? 'mp4' : 'jpg');
  const base = (asset.fileName ?? `dosya-${Date.now()}-${index}`).replace(/\.[A-Za-z0-9]+$/, '');
  return { uri: asset.uri, name: `${base}.${ext}`, mimeType: mime };
}
