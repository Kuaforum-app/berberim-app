import { useSession } from '../context/SessionContext';
import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { useResource } from './useResource';

/** İşletmenin müşteriye açık linki ve adı. Sahip işletme bilgisinden, çalışan kendi profilinden okur. */
export function useBusinessLink() {
  const { isOwner } = useSession();
  const res = useResource(async () => {
    if (isOwner) {
      const b = await owner.getBusiness();
      return { url: b.publicUrl, name: b.name };
    }
    const me = await panel.getMyProfile();
    return { url: me.business.publicUrl, name: me.business.name };
  }, [isOwner], 'profile');
  return { loading: res.loading, error: res.error, reload: res.reload, url: res.data?.url ?? null, name: res.data?.name ?? '' };
}
