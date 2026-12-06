// =============================================================================
// One asset's page, as someone who scans its tag sees it. Drawn from what it's handed: the same component draws
// the real page and the preview beside the settings.
//
//   the picture (the type's), the type, the name, the serial number
//   whether it can be used, in plain words (never the business's own status name); a working asset whose
//   safety inspection is overdue counts as a problem ("check with staff before you use it")
//   on loan: until when, or that it's late back (never who has it)
//   when it was last inspected (and how it went) and serviced, and when each is next due
//   how to use it (the type's description) and its manual
//   "Report a problem", or "I've found it" when it's been reported lost
//   who it belongs to, and how to reach them
//   "Staff: open in Sidekick"
// Each part follows the settings, and a part with nothing in it is never drawn.
// =============================================================================
import type { ReactNode } from 'react';
import { AlertTriangle, BookOpen, CalendarCheck, CheckCircle2, CircleSlash, ExternalLink, Handshake, MapPinned, Smartphone } from 'lucide-react';
import type { T } from '@/i18n';
import {
  TONE, assetName, fieldsOf, formatDate, kindOf, manualUrlOf, overdue, picturesOf, usable,
  type Asset, type AssetFields, type AssetType, type StatusKind, type Tone,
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

/** The inspection and service lines: last done (with how an inspection went) and next due, late ones marked. */
function checkLines(f: AssetFields | undefined, lang: string, t: T): Array<{ text: string; late?: boolean }> {
  const out: Array<{ text: string; late?: boolean }> = [];
  const inspected = formatDate(f?.lastInspectedAt, lang);
  if (inspected) {
    const r = f?.lastInspectionResult;
    const key = r === 'pass' ? 'checks.inspectedPass' : r === 'advisory' ? 'checks.inspectedAdvisory' : r === 'fail' ? 'checks.inspectedFail' : 'checks.inspected';
    out.push({ text: t(key, { date: inspected }) });
  }
  const inspectBy = formatDate(f?.nextInspectionDue, lang);
  if (inspectBy) {
    const late = overdue(f?.nextInspectionDue);
    out.push({ text: t(late ? 'checks.inspectionOverdue' : 'checks.inspectionNext', { date: inspectBy }), late });
  }
  const serviced = formatDate(f?.lastServiceAt, lang);
  if (serviced) out.push({ text: t('checks.serviced', { date: serviced }) });
  const serviceBy = formatDate(f?.nextServiceDue, lang);
  if (serviceBy) {
    const late = overdue(f?.nextServiceDue);
    out.push({ text: t(late ? 'checks.serviceOverdue' : 'checks.serviceNext', { date: serviceBy }), late });
  }
  return out;
}

export const AssetView = ({ collectionId, type, asset, settings: s, businessName, lang, t, report }: AssetViewProps) => {
  const f = fieldsOf(asset);
  const name = assetName(f, type) ?? t('asset.unnamed');
  const typeName = type.name?.trim();
  const picture = s.showPicture ? picturesOf(type)[0] : undefined;
  const kind = kindOf(f);
  // A working asset past its safety inspection: tell people to ask first. Its own status still rules otherwise.
  const inspectionLate = !!asset && usable(kind) && overdue(f?.nextInspectionDue);
  const problem = !usable(kind) || inspectionLate;
  const showStatus = !!asset && (s.status === 'always' || (s.status === 'problems' && problem));
  const statusKey = inspectionLate ? 'inspection_overdue' : kind;
  const tone: Tone = inspectionLate ? 'warn' : TONE[kind];
  // On loan: shown wherever the status may be; late back speaks up even when the status says nothing.
  const loanDue = asset && kind !== 'retired' && kind !== 'lost' ? f?.loanDueBack : undefined;
  const loanLate = overdue(loanDue);
  const showLoan = !!loanDue && s.status !== 'never';
  const checks = s.showChecks && asset ? checkLines(f, lang, t) : [];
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
        <div role="status" className={`flex gap-3 rounded-xl border p-4 ${TONE_STYLE[tone]}`}>
          {inspectionLate ? <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${TONE_ICON.warn}`} aria-hidden /> : <StatusIcon kind={kind} />}
          <div>
            <p className="font-semibold">{t(`status.${statusKey}`)}</p>
            <p className="text-sm opacity-90">{t(`statusMore.${statusKey}`)}</p>
          </div>
        </div>
      )}

      {showLoan && (
        <div className={`flex gap-3 rounded-xl border p-4 text-sm ${loanLate ? TONE_STYLE.warn : 'border-border bg-card'}`}>
          <Handshake className={`mt-0.5 h-5 w-5 shrink-0 ${loanLate ? TONE_ICON.warn : 'text-muted-foreground'}`} aria-hidden />
          <div className="space-y-0.5">
            <p className={loanLate ? 'font-semibold' : undefined}>{t(loanLate ? 'loan.late' : 'loan.out', { date: formatDate(loanDue, lang) ?? '' })}</p>
            {loanLate && <p className="opacity-90">{t('loan.lateMore')}</p>}
          </div>
        </div>
      )}

      {checks.length > 0 && (
        <div className="flex gap-3 rounded-xl border border-border bg-card p-4 text-sm">
          <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="space-y-0.5">
            {checks.map((c) => <p key={c.text} className={c.late ? 'font-semibold text-warning' : undefined}>{c.text}</p>)}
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
