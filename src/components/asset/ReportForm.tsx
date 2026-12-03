// "Report a problem" (or, on an asset reported lost, "I've found it"): a few words, and optionally a name and a
// way to get back to the person. Nothing is required but the words. In the settings' preview nothing is sent.
import { useId, useState } from 'react';
import { AlertTriangle, CheckCircle2, HandHelping } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { T } from '@/i18n';
import type { Sent } from '@/lib/report';

export type ReportKind = 'fault' | 'found';

interface ReportFormProps {
  kind: ReportKind;
  askContact: boolean;
  intro?: string;
  businessName?: string;
  t: T;
  /** Sends it. Absent in the preview: the form works, but says nothing was sent. */
  onSend?: (r: { kind: ReportKind; description: string; name?: string; contact?: string }) => Promise<Sent>;
}

const MAX = 2000;

export const ReportForm = ({ kind, askContact, intro, businessName, t, onSend }: ReportFormProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'preview' | 'too-many' | 'failed'>('idle');

  const found = kind === 'found';
  const who = businessName || t('owner.them');

  if (state === 'sent' || state === 'preview') {
    return (
      <div role="status" className="flex gap-3 rounded-xl border border-border bg-card p-4 text-sm">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
        <div>
          <p className="font-semibold text-foreground">{t('report.thanks')}</p>
          <p className="text-muted-foreground">{state === 'preview' ? t('report.previewNotSent') : t('report.passedOn', { who })}</p>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <Button variant="outline" className="h-12 w-full justify-center gap-2 text-base" onClick={() => setOpen(true)}>
        {found ? <HandHelping className="h-5 w-5" aria-hidden /> : <AlertTriangle className="h-5 w-5" aria-hidden />}
        {found ? t('report.foundButton') : t('report.button')}
      </Button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || state === 'sending') return;
    if (!onSend) {
      setState('preview');
      return;
    }
    setState('sending');
    const r = await onSend({ kind, description, name: askContact ? name : undefined, contact: askContact ? contact : undefined });
    setState(r.ok === true ? 'sent' : r.why === 'too-many' ? 'too-many' : 'failed');
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <p className="text-base font-semibold text-foreground">{found ? t('report.foundTitle') : t('report.title')}</p>
      {intro && <p className="text-sm text-muted-foreground">{intro}</p>}
      <div className="space-y-1">
        <label htmlFor={`${id}-what`} className="text-sm font-medium text-foreground">{found ? t('report.foundWhat') : t('report.what')}</label>
        <textarea
          id={`${id}-what`}
          required
          maxLength={MAX}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={found ? t('report.foundPlaceholder') : t('report.placeholder')}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      {askContact && (
        <>
          <div className="space-y-1">
            <label htmlFor={`${id}-name`} className="text-sm font-medium text-foreground">{t('report.name')}</label>
            <input
              id={`${id}-name`}
              maxLength={200}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={`${id}-contact`} className="text-sm font-medium text-foreground">{t('report.contact')}</label>
            <input
              id={`${id}-contact`}
              maxLength={200}
              autoComplete="email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={t('report.contactPlaceholder')}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </>
      )}
      {state === 'too-many' && <p role="alert" className="text-sm text-warning">{t('report.tooMany')}</p>}
      {state === 'failed' && <p role="alert" className="text-sm text-danger">{t('report.failed')}</p>}
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1 text-base" disabled={!description.trim() || state === 'sending'}>
          {state === 'sending' ? t('report.sending') : t('report.send')}
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={() => { setOpen(false); setState('idle'); }}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
};
