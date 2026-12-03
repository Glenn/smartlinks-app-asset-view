// What someone who scans a tag sees, beside the settings, as they are being changed (before saving). It is the
// same component the real page draws with, in a phone-sized frame. Its report form works but sends nothing.
import type { ReactNode } from 'react';
import { AssetView } from '@/components/asset/AssetView';
import { ReportForm } from '@/components/asset/ReportForm';
import { fieldsOf, kindOf, type Asset, type AssetType } from '@/lib/asset';
import type { Settings } from '@/lib/settings';
import { useLanguage } from '@/i18n';

interface PreviewProps {
  type: AssetType;
  asset: Asset;
  settings: Settings;
  businessName?: string;
  /** A line under the frame: which asset this is, or that it is a made-up one. */
  note?: ReactNode;
}

export const Preview = ({ type, asset, settings, businessName, note }: PreviewProps) => {
  const { t, lang } = useLanguage();
  const kind = kindOf(fieldsOf(asset));
  const report = settings.report && kind !== 'retired' ? (
    <ReportForm
      key={`${kind}-${settings.askContact}`}
      kind={kind === 'lost' ? 'found' : 'fault'}
      askContact={settings.askContact}
      intro={settings.reportIntro}
      businessName={settings.ownerName || businessName}
      t={t}
    />
  ) : undefined;
  return (
    <aside aria-label="What someone who scans the tag sees" className="lg:sticky lg:top-3">
      <p className="mb-2 text-sm font-semibold text-foreground">What someone who scans the tag sees</p>
      <div className="mx-auto w-full max-w-[22rem] overflow-hidden rounded-[1.75rem] border-[6px] border-foreground/80 bg-background shadow-md">
        <div className="max-h-[38rem] overflow-y-auto">
          <AssetView type={type} asset={asset} settings={settings} businessName={businessName} lang={lang} t={t} report={report} />
        </div>
      </div>
      {note && <p className="mx-auto mt-2 max-w-[22rem] text-center text-xs text-muted-foreground">{note}</p>}
    </aside>
  );
};
