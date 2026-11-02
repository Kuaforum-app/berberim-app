import * as ImagePicker from 'expo-image-picker';

import { notify } from '../core/dialog';
import type { PickedFile } from '../models/types';
import { toPickedFile } from './upload';

/** Galeriden fotoğraf/video seçtirir. İzin verilmezse kullanıcıya nedenini söyler. */
/** aspect verilirse tek fotoğraf seçilir ve o orana kırpılır (profil 1:1, kapak 16:9). */
export async function pickMedia(opts: { video?: boolean; multiple?: boolean; aspect?: [number, number] } = {}): Promise<PickedFile[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    notify('Galeri izni gerekli', 'Fotoğraf ve video yükleyebilmek için galeriye erişim izni vermelisiniz.');
    return [];
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: opts.video ? ['images', 'videos'] : ['images'],
    allowsMultipleSelection: !!opts.multiple && !opts.aspect,
    allowsEditing: !!opts.aspect,
    aspect: opts.aspect,
    selectionLimit: opts.multiple ? 10 : 1,
    quality: 0.85,
  });
  if (res.canceled) return [];
  return res.assets.map((a, i) => toPickedFile(a, i));
}
