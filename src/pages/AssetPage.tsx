// The page someone sees when they scan an asset's tag. Told which collection, asset type and asset by the
// address (as a page) or by the host (Portal, as the product's start screen): the page is the same either way.
import { useQueryClient } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import { ScanLine, SearchX, WifiOff } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { useContextParams } from '@/hooks/useContextParams';
import { useAssetPage } from '@/hooks/useAssetPage';
import { kindOf, fieldsOf } from '@/lib/asset';
import { sendReport } from '@/lib/report';
import { AssetView } from '@/components/asset/AssetView';
import { ReportForm } from '@/components/asset/ReportForm';
import { ActionButton, Message } from '@/components/asset/Message';

const Loading = ({ label }: { label: string }) => (
  <div className="mx-auto max-w-xl animate-pulse space-y-5 px-4 py-6" role="status" aria-label={label}>
    <div className="h-3 w-24 rounded bg-muted" />
    <div className="h-8 w-3/4 rounded bg-muted" />
    <div className="h-20 w-full rounded-xl bg-muted" />
    <div className="space-y-2">
      <div className="h-4 w-full rounded bg-muted" />
      <div className="h-4 w-5/6 rounded bg-muted" />
    </div>
  </div>
);

export const AssetPage = () => {
  const { collectionId, productId, proofId, appId } = useContextParams();
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const page = useAssetPage(collectionId, productId, proofId, appId);

  if (!collectionId || !productId) {
    return <Message icon={<ScanLine className="h-10 w-10" aria-hidden />} title={t('page.scanTitle')} body={t('page.scanBody')} />;
  }
  if (page.status === 'loading') return <Loading label={t('page.loading')} />;
  if (page.status === 'failed') {
    return (
      <Message
        icon={<WifiOff className="h-10 w-10" aria-hidden />}
        title={t('page.failedTitle')}
        body={t('page.failedBody')}
        action={<ActionButton onClick={page.retry}>{t('common.retry')}</ActionButton>}
      />
    );
  }

  if (page.status === 'not-found' || !page.type) {
    return <Message icon={<SearchX className="h-10 w-10" aria-hidden />} title={t('page.notFoundTitle')} body={t('page.notFoundBody')} />;
  }

  const asset = page.asset;
  const kind = kindOf(fieldsOf(asset));
  // A report is about one asset: a page for a type on its own (no asset named) has no form. A retired asset
  // has none either: there's nobody to fix it for.
  const canReport = page.settings.report && !!asset && !!proofId && kind !== 'retired';

  const report = canReport ? (
    <ReportForm
      kind={kind === 'lost' ? 'found' : 'fault'}
      askContact={page.settings.askContact}
      intro={page.settings.reportIntro}
      businessName={page.settings.ownerName || page.businessName}
      t={t}
      onSend={async (r) => {
        const sent = await sendReport({ collectionId, productId, proofId: proofId!, ...r });
        // Its status may have changed ("A problem has been reported"): show it as it is now. The SDK keeps what
        // it reads for a while, so its copy of the asset is dropped first.
        if (sent.ok) {
          try {
            SL.invalidateCache(`/proof/${encodeURIComponent(proofId!)}`);
          } catch {
            /* an SDK without the cache: nothing to drop */
          }
          void qc.invalidateQueries({ queryKey: ['smartlinks-app-asset-view', 'asset', collectionId, productId, proofId] });
        }
        return sent;
      }}
    />
  ) : undefined;

  return <AssetView collectionId={collectionId} type={page.type} asset={asset} settings={page.settings} businessName={page.businessName} lang={lang} t={t} report={report} />;
};
