// Everything the asset's page reads, all without sign-in:
//   the asset (the proof the tag points at), its type (the product), the business's name, and this app's
//   settings (the collection's, then the type's).
// The type is needed to draw a page; the asset when the address names one. If the rest can't be read, the
// page still shows, with the built-in settings and without the business's name.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import { isAsset, type Asset, type AssetType } from '@/lib/asset';
import { resolve, type CollectionConfig, type Settings, type TypeConfig } from '@/lib/settings';

const statusOf = (e: unknown): number | undefined => {
  const o = e as { statusCode?: number; status?: number; code?: number } | null;
  return o?.statusCode ?? o?.status ?? (typeof o?.code === 'number' ? o.code : undefined);
};
export const isNotFound = (e: unknown): boolean => statusOf(e) === 404;

/** A config nobody has saved yet is the default, not an error. */
export async function configOrEmpty<T extends object>(opts: { collectionId: string; appId: string; productId?: string; admin?: boolean }): Promise<T> {
  try {
    return ((await SL.appConfiguration.getConfig(opts as never)) ?? {}) as T;
  } catch (e) {
    if (isNotFound(e)) return {} as T;
    throw e;
  }
}

export interface AssetPage {
  status: 'loading' | 'not-found' | 'failed' | 'ready';
  retry: () => void;
  type?: AssetType;
  /** The asset, when the address named one and it is one. */
  asset?: Asset;
  settings: Settings;
  /** The business's own name, for "This belongs to …". */
  businessName?: string;
}

const KEY = 'smartlinks-app-asset-view';

export function useAssetPage(collectionId: string | undefined, productId: string | undefined, proofId: string | undefined, appId: string): AssetPage {
  const on = !!collectionId && !!productId;

  const typeQ = useQuery({
    queryKey: [KEY, 'type', collectionId, productId],
    queryFn: async () => (await SL.products.get(collectionId!, productId!)) as unknown as AssetType,
    enabled: on,
    retry: (count, e) => !isNotFound(e) && count < 2,
    staleTime: 60_000,
  });
  // The asset is read fresh each time: its status is what matters most, and it changes.
  const assetQ = useQuery({
    queryKey: [KEY, 'asset', collectionId, productId, proofId],
    queryFn: async () => (await SL.proof.get(collectionId!, productId!, proofId!)) as unknown as Asset,
    enabled: on && !!proofId,
    retry: (count, e) => !isNotFound(e) && count < 2,
    staleTime: 0,
  });
  const collectionQ = useQuery({
    queryKey: [KEY, 'settings', collectionId, appId],
    queryFn: () => configOrEmpty<CollectionConfig>({ collectionId: collectionId!, appId }),
    enabled: on,
    retry: 1,
    staleTime: 60_000,
  });
  const ownQ = useQuery({
    queryKey: [KEY, 'settings', collectionId, appId, productId],
    queryFn: () => configOrEmpty<TypeConfig>({ collectionId: collectionId!, appId, productId: productId! }),
    enabled: on,
    retry: 1,
    staleTime: 60_000,
  });
  const businessQ = useQuery({
    queryKey: [KEY, 'business', collectionId],
    queryFn: async () => {
      const c = (await SL.collection.get(collectionId!)) as { name?: string; title?: string } | undefined;
      return (c?.name || c?.title || '').trim() || null;
    },
    enabled: on,
    retry: 1,
    staleTime: 10 * 60_000,
  });

  const settings = useMemo(() => resolve(collectionQ.data?.defaults, ownQ.data?.display), [collectionQ.data, ownQ.data]);
  const asset = assetQ.data && !assetQ.data.deleted && isAsset(assetQ.data) ? assetQ.data : undefined;

  const waiting = typeQ.isPending || collectionQ.isPending || ownQ.isPending || (!!proofId && assetQ.isPending);
  const status: AssetPage['status'] = !on
    ? 'ready'
    : typeQ.isError
      ? isNotFound(typeQ.error) ? 'not-found' : 'failed'
      : assetQ.isError && !isNotFound(assetQ.error)
        ? 'failed'
        : waiting
          ? 'loading'
          : 'ready';

  return {
    status,
    retry: () => {
      void typeQ.refetch();
      if (proofId) void assetQ.refetch();
      if (collectionQ.isError) void collectionQ.refetch();
      if (ownQ.isError) void ownQ.refetch();
    },
    type: typeQ.data,
    asset,
    settings,
    businessName: businessQ.data ?? undefined,
  };
}
