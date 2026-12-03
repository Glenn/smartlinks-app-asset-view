// What the admin screens read and save.
//
// Reads (signed in): the asset types (the collection's products), an asset of a type for the preview, the
// business's name, and this app's settings. Saves: this app's own config only, for the collection or on one
// asset type. Nothing here writes to an asset, a type or Core Assets' settings.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import { isAsset, type Asset, type AssetType } from '@/lib/asset';
import type { CollectionConfig, TypeConfig } from '@/lib/settings';
import { isNotFound } from '@/hooks/useAssetPage';

const KEY = 'smartlinks-app-asset-view';

/** The SDK keeps what it reads for a while. A screen that edits reads what is saved now. */
const forget = (pathPart: string) => {
  try {
    SL.invalidateCache(pathPart);
  } catch {
    /* an SDK without the cache: nothing to forget */
  }
};

async function adminConfig<T extends object>(opts: { collectionId: string; appId: string; productId?: string }): Promise<T> {
  forget(`/app/${encodeURIComponent(opts.appId)}`);
  try {
    return ((await SL.appConfiguration.getConfig({ ...opts, admin: true } as never)) ?? {}) as T;
  } catch (e) {
    // Never saved: that is the default, not an error.
    if (isNotFound(e)) return {} as T;
    throw e;
  }
}

/** Every asset type (Core Assets keeps one product per type), by name. The first thousand are plenty here. */
export const useTypes = (collectionId: string | undefined) =>
  useQuery({
    queryKey: [KEY, 'admin', 'types', collectionId],
    queryFn: async (): Promise<AssetType[]> => {
      const types: AssetType[] = [];
      for (let offset = 0; offset < 1000; offset += 200) {
        const res = (await SL.products.query(collectionId!, { page: { limit: 200, offset } } as never, true)) as unknown;
        const items = (Array.isArray(res) ? res : ((res as { items?: unknown[] })?.items ?? [])) as AssetType[];
        types.push(...items);
        const more = !Array.isArray(res) && (res as { page?: { hasMore?: boolean } })?.page?.hasMore;
        if (!more || items.length === 0) break;
      }
      return types.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
    },
    enabled: !!collectionId,
    staleTime: 30_000,
  });

export const useType = (collectionId: string | undefined, productId: string | undefined) =>
  useQuery({
    queryKey: [KEY, 'admin', 'type', collectionId, productId],
    queryFn: async () => {
      forget(`/product/${encodeURIComponent(productId!)}`);
      return (await SL.products.get(collectionId!, productId!, true)) as unknown as AssetType;
    },
    enabled: !!collectionId && !!productId,
    retry: (count, e) => !isNotFound(e) && count < 2,
    staleTime: 30_000,
  });

/** One asset of the type, to preview with: one with a name and a serial number if there is one. */
export const useSampleAsset = (collectionId: string | undefined, productId: string | undefined) =>
  useQuery({
    queryKey: [KEY, 'admin', 'sample', collectionId, productId],
    queryFn: async (): Promise<Asset | null> => {
      try {
        const all = ((await SL.proof.getByProduct(collectionId!, productId!)) as unknown as Asset[]).filter((a) => isAsset(a) && !a.deleted);
        return all.find((a) => a.data?.asset?.name && a.data?.asset?.serial) ?? all[0] ?? null;
      } catch {
        return null; // no asset to show: the preview makes one up
      }
    },
    enabled: !!collectionId && !!productId,
    staleTime: 60_000,
  });

export const useBusinessName = (collectionId: string | undefined) =>
  useQuery({
    queryKey: [KEY, 'admin', 'business', collectionId],
    queryFn: async () => {
      const c = (await SL.collection.get(collectionId!)) as { name?: string; title?: string } | undefined;
      return (c?.name || c?.title || '').trim() || null;
    },
    enabled: !!collectionId,
    staleTime: 10 * 60_000,
  });

// --- This app's settings -------------------------------------------------------------------------------

const collectionKey = (collectionId?: string, appId?: string) => [KEY, 'admin', 'settings', collectionId, appId];
const typeKey = (collectionId?: string, appId?: string, productId?: string) => [KEY, 'admin', 'settings', collectionId, appId, productId];

export const useCollectionSettings = (collectionId: string | undefined, appId: string) =>
  useQuery({
    queryKey: collectionKey(collectionId, appId),
    queryFn: () => adminConfig<CollectionConfig>({ collectionId: collectionId!, appId }),
    enabled: !!collectionId,
    staleTime: 30_000,
  });

export const useSaveCollectionSettings = (collectionId: string | undefined, appId: string) => {
  const qc = useQueryClient();
  return useMutation({
    /** A function of what is saved NOW, so two people editing at once don't undo each other's other changes. */
    mutationFn: async (change: (current: CollectionConfig) => CollectionConfig) => {
      if (!collectionId) throw new Error('No collection');
      const current = await adminConfig<CollectionConfig>({ collectionId, appId });
      const config = change(current);
      await SL.appConfiguration.setConfig({ collectionId, appId, admin: true, config } as never);
      return config;
    },
    onSuccess: (config) => qc.setQueryData(collectionKey(collectionId, appId), config),
  });
};

export const useTypeSettings = (collectionId: string | undefined, appId: string, productId: string | undefined) =>
  useQuery({
    queryKey: typeKey(collectionId, appId, productId),
    queryFn: () => adminConfig<TypeConfig>({ collectionId: collectionId!, appId, productId: productId! }),
    enabled: !!collectionId && !!productId,
    staleTime: 30_000,
  });

export const useSaveTypeSettings = (collectionId: string | undefined, appId: string, productId: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (change: (current: TypeConfig) => TypeConfig) => {
      if (!collectionId || !productId) throw new Error('No asset type');
      const current = await adminConfig<TypeConfig>({ collectionId, appId, productId });
      const config = change(current);
      await SL.appConfiguration.setConfig({ collectionId, appId, productId, admin: true, config } as never);
      return config;
    },
    onSuccess: (config) => qc.setQueryData(typeKey(collectionId, appId, productId), config),
  });
};
