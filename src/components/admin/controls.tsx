// The pieces the two admin screens share: a section, a choice of a few things as cards, the on/off rows (and
// the three-way ones a type uses: as for every type, on, off), and what a screen says while it loads or when
// it can't.
import type { ReactNode } from 'react';
import { ArrowLeft, Check, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export const Section = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => (
  <section className="rounded-lg border border-border bg-card p-4 sm:p-5">
    <h2 className="text-base font-semibold text-foreground">{title}</h2>
    {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

// --- A choice between a few things, each a card you click ----------------------------------------------

interface CardOption<T extends string> {
  value: T;
  title: string;
  description?: ReactNode;
  picture?: ReactNode;
}

export function ChoiceCards<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: CardOption<T>[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex items-start gap-3 rounded-lg border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              on ? 'border-primary bg-primary/5' : 'border-border bg-background hover:border-primary/50',
            )}
          >
            {o.picture && <span className="shrink-0">{o.picture}</span>}
            <span className="min-w-0 flex-1">
              <span className="block pr-6 text-sm font-medium text-foreground">{o.title}</span>
              {o.description && <span className="mt-0.5 block text-sm text-muted-foreground">{o.description}</span>}
            </span>
            <span
              aria-hidden
              className={cn(
                'absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border',
                on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background',
              )}
            >
              {on && <Check className="h-3.5 w-3.5" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// --- On / off ------------------------------------------------------------------------------------------

export const ToggleRow = ({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-start justify-between gap-4 py-3">
    <label htmlFor={id} className="min-w-0 cursor-pointer">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      {hint && <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>}
    </label>
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
  </div>
);

/**
 * For one type: the same as every type (and what that is), or on, or off.
 * `value` undefined = as for every type.
 */
export const TriRow = ({ label, hint, value, inherited, onChange }: { label: string; hint?: string; value: boolean | undefined; inherited: boolean; onChange: (v: boolean | undefined) => void }) => {
  const options: Array<{ v: boolean | undefined; text: string }> = [
    { v: undefined, text: `As every type (${inherited ? 'on' : 'off'})` },
    { v: true, text: 'On' },
    { v: false, text: 'Off' },
  ];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>}
      </span>
      <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-border bg-background p-0.5">
        {options.map((o) => {
          const on = o.v === value;
          return (
            <button
              key={String(o.v)}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.v)}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                on ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {o.text}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// --- Getting about, loading, and when something can't be read ---------------------------------------------

export const BackLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="mb-2 inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <ArrowLeft className="h-4 w-4" aria-hidden />
    {label}
  </button>
);

export const PageLoading = () => (
  <div className="space-y-4 p-1" role="status" aria-label="Loading">
    <Skeleton className="h-10 w-64" />
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  </div>
);

export const LoadFailed = ({ what, onRetry }: { what: string; onRetry: () => void }) => (
  <div className="flex min-h-[320px] items-center justify-center p-6">
    <div className="max-w-sm space-y-3 text-center">
      <TriangleAlert className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden />
      <p className="text-base font-medium text-foreground">We couldn't load {what}</p>
      <p className="text-sm text-muted-foreground">Nothing has been changed. Check your connection, then try again.</p>
      <Button onClick={onRetry}>
        <RefreshCw aria-hidden />
        Try again
      </Button>
    </div>
  </div>
);

export const SaveButton = ({ dirty, saving, onSave }: { dirty: boolean; saving: boolean; onSave: () => void }) => (
  <Button onClick={onSave} disabled={!dirty || saving}>
    {saving ? 'Saving…' : 'Save'}
  </Button>
);
