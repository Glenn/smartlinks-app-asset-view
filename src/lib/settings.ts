// =============================================================================
// How an asset's page looks: this app's own settings. Never the asset's facts (Core Assets keeps those).
//
// Saved as this app's config, at two levels:
//
//   the collection    { defaults: Choices }                 every type of asset
//   one asset type    { display: Choices }                  (config on the product: wheelchairs, beds…)
//
// Each level saves only what it sets. A page is worked out from the built-in choices, then the collection's,
// then the type's: the nearest one that says anything wins, choice by choice.
//
// Both are read without sign-in (the page reads them), so nothing private goes in here.
// =============================================================================

/** This app's id when the host doesn't say (it normally does). */
export const DEFAULT_APP_ID = 'smartlinks-app-asset-view';

/**
 * When the status is shown:
 *   always     "Ready to use" too
 *   problems   only when it shouldn't be used (reported, being repaired, out of service, lost…)
 *   never      not at all
 */
export type StatusShown = 'always' | 'problems' | 'never';
export const STATUS_SHOWN: StatusShown[] = ['always', 'problems', 'never'];

export interface Choices {
  /** The type's picture at the top, where it has one. */
  showPicture?: boolean;
  /** The type's name ("Wheelchair") above the asset's own name ("Chair 7"). */
  showType?: boolean;
  showSerial?: boolean;
  status?: StatusShown;
  /** When it was last checked and when the next check is due (inspections, services). */
  showChecks?: boolean;
  /** The type's description: how to use it. */
  showAbout?: boolean;
  /** A button to the type's manual or instructions, where there is one. */
  showManual?: boolean;
  /** "Report a problem". */
  report?: boolean;
  /** The report also asks (never requires) a name and a way to get back to the person. */
  askContact?: boolean;
  /** A line above the report form, in the business's words. */
  reportIntro?: string;
  /** "This belongs to …": who it belongs to, and how to reach them. */
  owner?: boolean;
  /** Who it belongs to. Empty: the business's name. */
  ownerName?: string;
  /** A phone number, email address or web address shown under it. */
  ownerContact?: string;
  /** "Staff: open in Sidekick", for the business's own people. */
  staffLink?: boolean;
}

export type Settings = Required<Omit<Choices, 'reportIntro' | 'ownerName' | 'ownerContact'>> &
  Pick<Choices, 'reportIntro' | 'ownerName' | 'ownerContact'>;

export const BUILT_IN: Settings = {
  showPicture: true,
  showType: true,
  showSerial: true,
  status: 'problems',
  showChecks: false,
  showAbout: true,
  showManual: true,
  report: true,
  askContact: true,
  owner: true,
  staffLink: true,
};

export const TOGGLES = ['showPicture', 'showType', 'showSerial', 'showChecks', 'showAbout', 'showManual', 'report', 'askContact', 'owner', 'staffLink'] as const;
export type Toggle = (typeof TOGGLES)[number];
export const WORDS = ['reportIntro', 'ownerName', 'ownerContact'] as const;
export type WordsKey = (typeof WORDS)[number];
export const MAX_WORDS: Record<WordsKey, number> = { reportIntro: 300, ownerName: 120, ownerContact: 200 };

export interface CollectionConfig {
  defaults?: Choices;
  [key: string]: unknown;
}
export interface TypeConfig {
  display?: Choices;
  [key: string]: unknown;
}

/** Only what a level really says: anything malformed is left out, so it falls through to the next level. */
export function clean(c: unknown): Choices {
  const o = c && typeof c === 'object' && !Array.isArray(c) ? (c as Record<string, unknown>) : {};
  const out: Choices = {};
  for (const k of TOGGLES) if (typeof o[k] === 'boolean') out[k] = o[k] as boolean;
  if (typeof o.status === 'string' && (STATUS_SHOWN as string[]).includes(o.status)) out.status = o.status as StatusShown;
  for (const k of WORDS) {
    const v = o[k];
    if (typeof v === 'string' && v.trim()) out[k] = v.trim().slice(0, MAX_WORDS[k]);
  }
  return out;
}

/** What a page shows: built-in, then the collection's, then the type's. */
export function resolve(collection?: Choices | null, type?: Choices | null): Settings {
  return { ...BUILT_IN, ...clean(collection), ...clean(type) };
}

/** A level's choices with one changed; set to undefined to go back to what the level above says. */
export function withChoice<K extends keyof Choices>(c: Choices | undefined, key: K, value: Choices[K] | undefined): Choices {
  const next: Choices = { ...clean(c) };
  if (value === undefined || value === '') delete next[key];
  else next[key] = value;
  return next;
}

/** How the owner's contact is offered: a phone to call, an email to write to, a site to open, or just words. */
export function contactLink(raw: string | undefined): { text: string; href?: string } | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { text: s, href: `mailto:${s}` };
  if (/^\+?[\d\s()-]{6,}$/.test(s)) return { text: s, href: `tel:${s.replace(/[^\d+]/g, '')}` };
  if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(s)) {
    try {
      const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
      return { text: s.replace(/^https?:\/\//i, ''), href: url.toString() };
    } catch {
      return { text: s };
    }
  }
  return { text: s };
}

/** Sidekick, the staff app. */
export const SIDEKICK_URL = 'https://sidekick.smartlinks.app/';

/**
 * Where "Staff: open in Sidekick" goes: this asset in Sidekick's Assets home (#/asset, Sidekick asks staff to
 * sign in first), or Sidekick's home when the page has no one asset (a type's page).
 */
export const sidekickLink = (collectionId?: string, productId?: string, proofId?: string): string =>
  collectionId && productId && proofId
    ? `${SIDEKICK_URL}#/asset?${new URLSearchParams({ collectionId, productId, proofId }).toString()}`
    : SIDEKICK_URL;
