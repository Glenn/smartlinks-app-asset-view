// The collection's screen: how every asset's page looks, then each type to set differently.
import { useMemo, useState } from 'react';
import { ChevronRight, ScanLine } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPageHeader } from '@proveanything/smartlinks-utils-ui';
import { useAdminContext } from '@/hooks/useAdminContext';
import { useBusinessName, useCollectionSettings, useSaveCollectionSettings, useTypes } from '@/hooks/useSettingsAdmin';
import { clean, resolve, withChoice, type Choices } from '@/lib/settings';
import { LoadFailed, PageLoading, SaveButton, Section } from '@/components/admin/controls';
import { ChoicesForm } from '@/components/admin/ChoicesForm';
import { PreviewPanel } from '@/components/admin/PreviewPanel';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const SettingsPage = () => {
  const { collectionId, appId, go } = useAdminContext();
  const settingsQ = useCollectionSettings(collectionId, appId);
  const typesQ = useTypes(collectionId);
  const businessQ = useBusinessName(collectionId);
  const save = useSaveCollectionSettings(collectionId, appId);

  const saved = useMemo<Choices>(() => clean(settingsQ.data?.defaults), [settingsQ.data]);
  const [draft, setDraft] = useState<Choices | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<string | undefined>();
  const choices = draft ?? saved;
  const dirty = !!draft && !same(clean(draft), saved);

  if (!collectionId) return <LoadFailed what="this screen: it wasn't told which workspace it is for" onRetry={() => window.location.reload()} />;
  if (settingsQ.isPending || typesQ.isPending) return <PageLoading />;
  if (settingsQ.isError || typesQ.isError) {
    return <LoadFailed what="the page settings" onRetry={() => { void settingsQ.refetch(); void typesQ.refetch(); }} />;
  }

  const types = typesQ.data ?? [];
  const shown = resolve(choices);
  const businessName = businessQ.data ?? undefined;
  const previewType = types.find((t) => t.id === previewTypeId) ?? types[0];

  const onSave = () =>
    save.mutate(
      (current) => ({ ...current, defaults: clean(choices) }),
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
      <AdminPageHeader
        title="Asset page"
        subtitle="What someone sees when they scan the tag on one of your assets. Your team does everything else in Assets and Sidekick."
        icon={<ScanLine className="h-5 w-5" />}
        actions={<SaveButton dirty={dirty} saving={save.isPending} onSave={onSave} />}
      />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <ChoicesForm
            level="all"
            choices={choices}
            inherited={shown}
            shown={shown}
            businessName={businessName}
            onChange={(key, value) => setDraft(withChoice(choices, key, value))}
          />

          <Section title="7. Type by type" hint="Every type starts from the settings above. Open one to set it differently: no report form on a type nobody outside should touch, say.">
            {types.length === 0 ? (
              <p className="text-sm text-muted-foreground">There are no asset types yet. Add one in Assets and it appears here.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {types.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => go(`/types/${encodeURIComponent(t.id)}`)}
                      className="flex w-full items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{t.name || 'Untitled type'}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        {previewType ? (
          <PreviewPanel collectionId={collectionId} type={previewType} settings={shown} businessName={businessName} types={types} onPickType={setPreviewTypeId} />
        ) : (
          <aside className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Add your first asset type in Assets and a preview of its page appears here.
          </aside>
        )}
      </div>
    </div>
  );
};
