// The settings themselves, in numbered steps. For every type (on / off, and the business's own words), or for
// one type (as every type, on, off). Changes are a draft until saved.
import type { ReactNode } from 'react';
import { ChoiceCards, Section, ToggleRow, TriRow } from '@/components/admin/controls';
import { MAX_WORDS, type Choices, type Settings, type StatusShown, type Toggle, type WordsKey } from '@/lib/settings';

const TOGGLE_INFO: Record<Toggle, { label: string; hint?: string }> = {
  showPicture: { label: 'Its picture', hint: "The type's picture at the top, where it has one." },
  showType: { label: 'What type it is', hint: '“Wheelchair” above “Chair 7”.' },
  showSerial: { label: 'Its serial number' },
  showAbout: { label: 'How to use it', hint: "The type's description, as written in Assets." },
  showManual: { label: 'Its manual', hint: "A button to the type's manual or instructions, where Assets has one." },
  showChecks: { label: 'When it was last inspected and serviced', hint: 'How its last inspection went, and when the next inspection and service are due. Useful for medical and safety equipment.' },
  report: {
    label: 'Report a problem',
    hint: 'Anyone who scans it can say what’s wrong. It goes into its history in Assets, and a working asset is marked “Fault reported”. On something marked lost, this becomes “I’ve found it”.',
  },
  askContact: { label: 'Ask for a name and a way to reply', hint: 'Never required: a report can be sent without them.' },
  owner: { label: 'Who it belongs to', hint: 'Your name, and how to reach you. Shown most clearly on something marked lost.' },
  staffLink: { label: 'Staff: open in Sidekick', hint: 'A small link at the bottom, for your own team.' },
};

const STATUS_OPTIONS: Array<{ value: StatusShown; title: string; description: string }> = [
  { value: 'problems', title: 'Only when it shouldn’t be used', description: '“A problem has been reported”, “Being repaired”, “Out of service”, “Reported lost”, or its safety inspection is overdue.' },
  { value: 'always', title: 'Always', description: 'Also “Ready to use” when it’s working.' },
  { value: 'never', title: 'Never', description: 'Nothing about whether it works, or that it’s on loan.' },
];

const WORD_INFO: Record<WordsKey, { label: string; hint: string; placeholder?: string }> = {
  ownerName: { label: 'Your name as shown', hint: 'Left empty, your business’s name.' },
  ownerContact: { label: 'How to reach you', hint: 'A phone number, an email address or a web address. It becomes a link.', placeholder: 'e.g. 01632 960000' },
  reportIntro: { label: 'A line above the report form', hint: 'Optional, in your words.', placeholder: 'e.g. Tell us what’s wrong and we’ll sort it within a day.' },
};

interface Props {
  /** 'all': every type (switches and words). 'type': one type (as every type, on, off). */
  level: 'all' | 'type';
  /** What this level says (the draft). */
  choices: Choices;
  /** What applies without this level: for 'type', what every type has. */
  inherited: Settings;
  /** What's shown, worked out: for 'all', the choices over the built-in ones. */
  shown: Settings;
  businessName?: string;
  onChange: <K extends keyof Choices>(key: K, value: Choices[K] | undefined) => void;
}

const Rows = ({ keys, level, choices, inherited, shown, onChange }: { keys: Toggle[] } & Omit<Props, 'businessName'>) => (
  <div className="divide-y divide-border">
    {keys.map((k) =>
      level === 'all' ? (
        <ToggleRow key={k} id={`all-${k}`} label={TOGGLE_INFO[k].label} hint={TOGGLE_INFO[k].hint} checked={shown[k]} onChange={(v) => onChange(k, v)} />
      ) : (
        <TriRow key={k} label={TOGGLE_INFO[k].label} hint={TOGGLE_INFO[k].hint} value={choices[k]} inherited={inherited[k]} onChange={(v) => onChange(k, v)} />
      ),
    )}
  </div>
);

const Words = ({ k, choices, businessName, onChange }: { k: WordsKey; choices: Choices; businessName?: string; onChange: Props['onChange'] }) => {
  const info = WORD_INFO[k];
  const id = `words-${k}`;
  const Field = k === 'reportIntro' ? 'textarea' : 'input';
  return (
    <div className="space-y-1 py-3">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">{info.label}</label>
      <Field
        id={id}
        value={choices[k] ?? ''}
        maxLength={MAX_WORDS[k]}
        placeholder={k === 'ownerName' ? businessName ?? '' : info.placeholder}
        onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(k, e.target.value)}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        {...(k === 'reportIntro' ? { rows: 2 } : {})}
      />
      <p className="text-xs text-muted-foreground">{info.hint}</p>
    </div>
  );
};

export const ChoicesForm = (props: Props) => {
  const { level, choices, inherited, shown, businessName, onChange } = props;
  const rows = (keys: Toggle[]): ReactNode => <Rows keys={keys} level={level} choices={choices} inherited={inherited} shown={shown} onChange={onChange} />;
  const statusValue = level === 'all' ? shown.status : choices.status ?? 'inherit';
  const statusOptions =
    level === 'all'
      ? STATUS_OPTIONS
      : [{ value: 'inherit', title: 'As every type', description: STATUS_OPTIONS.find((o) => o.value === inherited.status)?.title ?? '' }, ...STATUS_OPTIONS];

  return (
    <div className="space-y-6">
      <Section title="1. What it is" hint="The top of the page.">
        {rows(['showPicture', 'showType', 'showSerial'])}
      </Section>

      <Section title="2. Whether it can be used" hint="Told in plain words. Your own status names stay in Assets: the public sees what they mean for them.">
        <ChoiceCards<string>
          label="When to show whether it can be used"
          value={statusValue}
          options={statusOptions}
          onChange={(v) => onChange('status', v === 'inherit' ? undefined : (v as StatusShown))}
        />
        <div className="mt-2">{rows(['showChecks'])}</div>
      </Section>

      <Section title="3. How to use it">{rows(['showAbout', 'showManual'])}</Section>

      <Section title="4. Report a problem">
        {rows(['report', 'askContact'])}
        {level === 'all' && shown.report && <Words k="reportIntro" choices={choices} onChange={onChange} />}
      </Section>

      <Section title="5. Who it belongs to">
        {rows(['owner'])}
        {level === 'all' && shown.owner && (
          <>
            <Words k="ownerName" choices={choices} businessName={businessName} onChange={onChange} />
            <Words k="ownerContact" choices={choices} onChange={onChange} />
          </>
        )}
      </Section>

      <Section title="6. Your team">{rows(['staffLink'])}</Section>
    </div>
  );
};
