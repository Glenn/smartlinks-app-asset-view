// =============================================================================
// One asset's page, as someone who scans its tag sees it. Drawn from what it's handed: the same component draws
// the real page and the preview beside the settings.
//
//   the picture (the type's), the type, the name, the serial number
//   whether it can be used, in plain words (never the business's own status name)
//   when it was last checked, and when the next check is due
//   how to use it (the type's description) and its manual
//   "Report a problem", or "I've found it" when it's been reported lost
//   who it belongs to, and how to reach them
//   "Staff: open in Sidekick"
// Each part follows the settings, and a part with nothing in it is never drawn.
// =============================================================================
import type { ReactNode } from 'react';
import { AlertTriangle, BookOpen, CalendarCheck, CheckCircle2, CircleSlash, ExternalLink, MapPinned, Smartphone } from 'lucide-react';
import type { T } from '@/i18n';
import {
  TONE, assetName, fieldsOf, formatDate, kindOf, manualUrlOf, overdue, picturesOf, usable,
  type Asset, type AssetType, type StatusKind, type Tone,
} from '@/lib/asset';
import { markdownHtml } from '@/lib/markdown';
import { contactLink, sidekickLink, type Settings } from '@/lib/settings';

interface AssetViewProps {
  /** The business: for the staff link straight to this asset in Sidekick. */
  collectionId?: string;
  type: AssetType;
  /** The asset itself. Absent when the tag (or the address) names only its type. */
  asset?: Asset;
  settings: Settings;
  businessName?: string;
  lang: string;
  t: T;
  /** The report form, put in place by the page (or the preview). */
  report?: ReactNode;
}

const TONE_STYLE: Record<Tone, string> = {
  good: 'border-success/40 bg-success/10',
  warn: 'border-warning/50 bg-warning/10',
  stop: 'border-danger/50 bg-danger/10',
  quiet: 'border-border bg-muted',
};
const TONE_ICON: Record<Tone, string> = { good: 'text-success', warn: 'text-warning', stop: 'text-danger', quiet: 'text-muted-foreground' };

const StatusIcon = ({ kind }: { kind: StatusKind }) => {
  const cls = `mt-0.5 h-5 w-5 shrink-0 ${TONE_ICON[TONE[kind]]}`;
  if (kind === 'in_service') return <CheckCircle2 className={cls} aria-hidden />;
  if (kind === 'lost') return <MapPinned className={cls} aria-hidden />;
  if (kind === 'retired') return <CircleSlash className={cls} aria-hidden />;
  return <AlertTriangle className={cls} aria-hidden />;
};

export const AssetView = ({ collectionId, type, asset, settings: s, businessName, lang, t, report }: AssetViewProps) => {
  const f = fieldsOf(asset);
  const name = assetName(f, type) ?? t('asset.unnamed');
  const typeName = type.name?.trim();
  const picture = s.showPicture ? picturesOf(type)[0] : undefined;
  const kind = kindOf(f);
  const showStatus = !!asset && (s.status === 'always' || (s.status === 'problems' && !usable(kind)));
  const last = s.showChecks ? formatDate(f?.lastServiceAt, lang) : undefined;
  const next = s.showChecks ? formatDate(f?.nextServiceDue, lang) : undefined;
  const late = overdue(f?.nextServiceDue);
  const about = s.showAbout && typeof type.description === 'string' && type.description.trim() ? markdownHtml(type.description) : undefined;
  const manual = s.showManual ? manualUrlOf(type) : undefined;
  const owner = s.owner ? (s.ownerName || businessName) : undefined;
  const reach = s.owner ? contactLink(s.ownerContact) : undefined;

  return (
    <article className="mx-auto w-full max-w-xl space-y-5 px-4 pb-8 pt-4 text-foreground">
      {picture && (
        <img src={picture.url} alt={picture.alt || name} className="aspect-[4/3] w-full rounded-2xl bg-muted object-cover" loading="eager" />
      )}

      <header className="space-y-1">
        {s.showType && typeName && typeName !== name && (
          <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">{typeName}</p>
        )}
        <h1 className="text-2xl font-bold leading-tight">{name}</h1>
        {s.showSerial && f?.serial && <p className="text-sm text-muted-foreground">{t('asset.serial', { serial: f.serial })}</p>}
      </header>

      {showStatus && (
        <div role="status" className={`flex gap-3 rounded-xl border p-4 ${TONE_STYLE[TONE[kind]]}`}>
          <StatusIcon kind={kind} />
          <div>
            <p className="font-semibold">{t(`status.${kind}`)}</p>
            <p className="text-sm opacity-90">{t(`statusMore.${kind}`)}</p>
          </div>
        </div>
      )}

      {(last || next) && (
        <div className="flex gap-3 rounded-xl border border-border bg-card p-4 text-sm">
          <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="space-y-0.5">
            {last && <p>{t('checks.last', { date: last })}</p>}
            {next && <p className={late ? 'font-semibold text-warning' : undefined}>{late ? t('checks.overdue', { date: next }) : t('checks.next', { date: next })}</p>}
          </div>
        </div>
      )}

      {about && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t('asset.about')}</h2>
          <div className="prose prose-sm max-w-none text-foreground dark:prose-invert [&_a]:text-primary" dangerouslySetInnerHTML={{ __html: about }} />
        </section>
      )}

      {manual && (
        <a
          href={manual}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-base font-medium text-primary-foreground hover:opacity-90"
        >
          <BookOpen className="h-5 w-5" aria-hidden />
          {t('asset.manual')}
          <ExternalLink className="h-4 w-4 opacity-80" aria-hidden />
        </a>
      )}

      {report}

      {(owner || reach) && (
        <section className={`space-y-1 rounded-xl border p-4 text-sm ${kind === 'lost' ? 'border-warning/50 bg-warning/10' : 'border-border bg-card'}`}>
          {owner && <p className="font-semibold">{t('owner.belongsTo', { who: owner })}</p>}
          {kind === 'lost' && <p>{t('owner.foundIt')}</p>}
          {reach && (reach.href ? (
            <a href={reach.href} target={reach.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="font-medium text-primary underline-offset-2 hover:underline">
              {reach.text}
            </a>
          ) : (
            <p>{reach.text}</p>
          ))}
        </section>
      )}

      {s.staffLink && (
        <p className="pt-2 text-center text-sm">
          <a href={sidekickLink(collectionId, type.id, f ? asset?.id : undefined)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
            <Smartphone className="h-4 w-4" aria-hidden />
            {t('staff.open')}
          </a>
        </p>
      )}
    </article>
  );
};
