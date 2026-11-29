import React from 'react';

import { WorksEditor } from '../../components/PhotoEditor';
import { ErrorView, Loading, Screen } from '../../components/ui';
import { usePhotoSetup } from '../../viewmodels/usePhotoSetup';

/** Gönderiler: işletme sayfasındaki fotoğraf ve videoları ekle/sil (İşletme profili > Gönderiler > Düzenle). */
export function WorksScreen() {
  const photos = usePhotoSetup();
  if (photos.loading && !photos.business) return <Loading />;
  if (photos.error && !photos.business) return <ErrorView message={photos.error} onRetry={photos.reload} />;
  return <Screen>{photos.business ? <WorksEditor vm={photos} numbered={false} /> : null}</Screen>;
}
