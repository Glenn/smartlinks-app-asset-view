// One asset type's screen: where its page differs from every other type's. Opened from the general screen
// (/types/:productId), or by the host for a product (productId in the address).
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Shapes } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPageHeader } from '@proveanything/smartlinks-utils-ui';
import { useAdminContext } from '@/hooks/useAdminContext';
import { isNotFound } from '@/hooks/useAssetPage';
import { useBusinessName, useCollectionSettings, useSaveTypeSettings, useType, useTypeSettings } from '@/hooks/useSettingsAdmin';
import { clean, resolve, withChoice, type Choices } from '@/lib/settings';
import { BackLink, LoadFailed, PageLoading, SaveButton } from '@/components/admin/controls';
import { ChoicesForm } from '@/components/admin/ChoicesForm';
import { PreviewPanel } from '@/components/admin/PreviewPanel';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const TypePage = () => {
  const params = useParams();
  const { collectionId, productId: hostProductId, appId, go } = useAdminContext();
  const productId = params.productId ?? hostProductId;
  const fromList = !!params.productId;

  const typeQ = useType(collectionId, productId);
  const allQ = useCollectionSettings(collectionId, appId);
  const ownQ = useTypeSettings(collectionId, appId, productId);
  const businessQ = useBusinessName(collectionId);
  const save = useSaveTypeSettings(collectionId, appId, productId);

  const saved = useMemo<Choices>(() => clean(ownQ.data?.display), [ownQ.data]);
  const [draft, setDraft] = useState<Choices | null>(null);
  const choices = draft ?? saved;
  const dirty = !!draft && !same(clean(draft), saved);

  if (!collectionId || !productId) return <LoadFailed what="this screen: it wasn't told which asset type it is for" onRetry={() => window.location.reload()} />;
  if (typeQ.isPending || allQ.isPending || ownQ.isPending) return <PageLoading />;
  if (typeQ.isError && isNotFound(typeQ.error)) {
    return (
      <div className="mx-auto max-w-5xl p-3">
        <BackLink label="All asset types" onClick={() => go('/')} />
        <p className="mt-6 text-sm text-muted-foreground">This asset type isn't here any more. It may have been removed in Assets.</p>
      </div>
    );
  }
  if (typeQ.isError || allQ.isError || ownQ.isError) {
    return <LoadFailed what="this type's page settings" onRetry={() => { void typeQ.refetch(); void allQ.refetch(); void ownQ.refetch(); }} />;
  }

  const type = typeQ.data!;
  const everyType = resolve(allQ.data?.defaults);
  const shown = resolve(allQ.data?.defaults, choices);
  const businessName = businessQ.data ?? undefined;

  const onSave = () =>
    save.mutate(
      (current) => ({ ...current, display: clean(choices) }),
      {
        onSuccess: () => { setDraft(null); toast.success('Saved'); },
        onError: () =>
          toast.error("That didn't save", {
            description: 'Your changes are still here. Check your connection, then try again.',
            action: { label: 'Try again', onClick: onSave },
          }),
      },
    );

  return (
    <div className="mx-auto max-w-5xl p-3">
      {fromList ? <BackLink label="All asset types" onClick={() => go('/')} /> : <BackLink label="Settings for every type" onClick={() => go('/settings')} />}
      <AdminPageHeader
        title={type.name || 'Untitled type'}
        subtitle="Where this type's page differs from every other type's. Anything left “As every type” follows the general settings."
        icon={<Shapes className="h-5 w-5" />}
        actions={<SaveButton dirty={dirty} saving={save.isPending} onSave={onSave} />}
      />
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ChoicesForm
          level="type"
          choices={choices}
          inherited={everyType}
          shown={shown}
          businessName={businessName}
          onChange={(key, value) => setDraft(withChoice(choices, key, value))}
        />
        <PreviewPanel collectionId={collectionId} type={type} settings={shown} businessName={businessName} />
      </div>
    </div>
  );
};
