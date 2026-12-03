// The preview beside the settings: a type to see it with (on the general screen), and how the asset is doing
// (working, a problem reported, lost), since what the page shows depends on it.
import { useState } from 'react';
import { useSampleAsset } from '@/hooks/useSettingsAdmin';
import { fieldsOf, madeUpAsset, type AssetType, type StatusKind } from '@/lib/asset';
import type { Settings } from '@/lib/settings';
import { Preview } from '@/components/admin/Preview';
import { cn } from '@/lib/utils';

const AS: Array<{ kind: StatusKind | 'own'; label: string }> = [
  { kind: 'own', label: 'As it is' },
  { kind: 'in_service', label: 'Working' },
  { kind: 'fault_reported', label: 'Problem reported' },
  { kind: 'lost', label: 'Lost' },
];

export const PreviewPanel = ({ collectionId, type, settings, businessName, types, onPickType }: {
  collectionId: string;
  type: AssetType;
  settings: Settings;
  businessName?: string;
  /** On the general screen: the types to choose from. */
  types?: AssetType[];
  onPickType?: (id: string) => void;
}) => {
  const sampleQ = useSampleAsset(collectionId, type.id);
  const [as, setAs] = useState<StatusKind | 'own'>('own');
  const real = sampleQ.data ?? undefined;
  const base = real ?? madeUpAsset(type);
  const asset = as === 'own' ? base : { ...base, data: { ...base.data, asset: { ...fieldsOf(base), status: as, statusKind: as } } };

  return (
    <div className="space-y-3">
      {types && types.length > 1 && onPickType && (
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-foreground">See it with</span>
          <select
            value={type.id}
            onChange={(e) => onPickType(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {types.map((t) => <option key={t.id} value={t.id}>{t.name || 'Untitled type'}</option>)}
          </select>
        </label>
      )}
      <div role="radiogroup" aria-label="Show the page as" className="flex flex-wrap gap-1">
        {AS.map((o) => (
          <button
            key={o.kind}
            type="button"
            role="radio"
            aria-checked={as === o.kind}
            onClick={() => setAs(o.kind)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              as === o.kind ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <Preview
        type={type}
        asset={asset}
        settings={settings}
        businessName={businessName}
        note={real ? <>Shown with one of your {type.name ? `“${type.name}”` : ''} assets{as === 'own' ? '' : ', as if it were ' + AS.find((o) => o.kind === as)!.label.toLowerCase()}.</> : <>A made-up {type.name || 'asset'}: add one in Assets to see your own.</>}
      />
    </div>
  );
};
