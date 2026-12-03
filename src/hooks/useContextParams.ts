// Who a page is for, read from its own router's address. As a page that is the browser's address; as an
// embedded piece it is the address the host seeded (PublicContainer).
import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { usePersistentQueryParams } from '@/hooks/usePersistentQueryParams';
import { DEFAULT_APP_ID } from '@/lib/settings';

export function useContextParams() {
  const location = useLocation();
  const { persistentQueryParams } = usePersistentQueryParams();
  return useMemo(() => {
    const params = new URLSearchParams(location.search);
    const get = (key: string): string | undefined => params.get(key) || persistentQueryParams[key] || undefined;
    return {
      collectionId: get('collectionId'),
      /** The asset's type (a product). */
      productId: get('productId'),
      /** The asset itself (a proof): what the tag points at. */
      proofId: get('proofId'),
      appId: get('appId') || DEFAULT_APP_ID,
    };
  }, [location.search, persistentQueryParams]);
}
