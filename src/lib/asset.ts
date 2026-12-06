// =============================================================================
// How an asset sits on SmartLinks objects, as Core Assets keeps it (prove server/docs/design/asset-register.md;
// smartlinks-core-assets src/lib/assets.ts and src/lib/statuses.ts). This app only reads them.
//
//   asset type  = product   name, description, heroImage, data.manualUrl, data.serviceIntervalMonths
//   asset       = proof     data.asset = { name, serial, status, statusKind, nextServiceDue, lastServiceAt,
//                                        nextInspectionDue, lastInspectedAt, lastInspectionResult, loanDueBack, … }
//
// Everything read here is public: the proof's `data` and the product. Core Assets keeps internal notes in the
// asset's history (business only), which this app never reads.
// =============================================================================

/** Core Assets' data id: its settings (statuses) are saved under it. */
export const ASSETS_APP_ID = 'assets';

export interface Picture {
  url: string;
  alt?: string;
}

export interface AssetType {
  id: string;
  name?: string;
  description?: string | null;
  heroImage?: unknown;
  additionalImages?: unknown[];
  data?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface AssetFields {
  name?: string;
  serial?: string;
  status?: string;
  statusKind?: string;
  nextServiceDue?: string;
  lastServiceAt?: string;
  /** Inspections (safety checks), kept apart from services by Core Assets. */
  nextInspectionDue?: string;
  lastInspectedAt?: string;
  lastInspectionResult?: 'pass' | 'advisory' | 'fail';
  /** While it's lent out: the day it's due back. Who has it is never on the asset. */
  loanDueBack?: string;
  [key: string]: unknown;
}

export interface Asset {
  id: string;
  productId?: string;
  data?: { asset?: AssetFields; [key: string]: unknown } | null;
  values?: { data?: { asset?: AssetFields } } | null;
  deleted?: boolean;
  [key: string]: unknown;
}

/** The asset's own fields. A proof read may carry its data at the top or under `values` (older reads). */
export const fieldsOf = (a: Asset | undefined | null): AssetFields | undefined => {
  const f = a?.data?.asset ?? a?.values?.data?.asset;
  return f && typeof f === 'object' && !Array.isArray(f) ? f : undefined;
};

/** A proof Core Assets made: it has `data.asset`. Anything else is not an asset (a product's own item, a claim). */
export const isAsset = (a: Asset | undefined | null): boolean => !!fieldsOf(a);

const text = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** What the asset is called on its page: its own name, else its type's, else nothing. */
export const assetName = (f: AssetFields | undefined, type?: AssetType | null): string | undefined => text(f?.name) || text(type?.name);

export const manualUrlOf = (t: AssetType | undefined | null): string | undefined => {
  const v = text(t?.data?.manualUrl);
  if (!v) return undefined;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};

const pictureOf = (v: unknown): Picture | null => {
  if (typeof v === 'string' && /^https?:\/\//.test(v)) return { url: v };
  const o = v as { url?: unknown; alt?: unknown } | null;
  return o && typeof o.url === 'string' && o.url ? { url: o.url, alt: typeof o.alt === 'string' ? o.alt : undefined } : null;
};

/** The type's pictures: the main one first. Core Assets doesn't set one yet; a product edited elsewhere may have one. */
export const picturesOf = (t: AssetType | undefined | null): Picture[] => {
  const all = [pictureOf(t?.heroImage), ...(Array.isArray(t?.additionalImages) ? t!.additionalImages!.map(pictureOf) : [])];
  const seen = new Set<string>();
  return all.filter((x): x is Picture => !!x && !seen.has(x.url) && !!seen.add(x.url));
};

// --- Status, in the words the public sees ---------------------------------------------------------------
//
// The public is told what the status KIND means for them ("Ready to use", "Please don't use it"), never the
// business's own status name ("Awaiting decontamination" may be internal). Six kinds, fixed by Core Assets.

export const STATUS_KINDS = ['in_service', 'fault_reported', 'under_repair', 'out_of_service', 'retired', 'lost'] as const;
export type StatusKind = (typeof STATUS_KINDS)[number];

export const kindOf = (f: AssetFields | undefined): StatusKind => {
  const k = text(f?.statusKind) ?? text(f?.status);
  return (STATUS_KINDS as readonly string[]).includes(k ?? '') ? (k as StatusKind) : 'in_service';
};

/** Can it be used? Only when it's in service. */
export const usable = (kind: StatusKind): boolean => kind === 'in_service';

export type Tone = 'good' | 'warn' | 'stop' | 'quiet';
export const TONE: Record<StatusKind, Tone> = {
  in_service: 'good',
  fault_reported: 'warn',
  under_repair: 'stop',
  out_of_service: 'stop',
  retired: 'quiet',
  lost: 'warn',
};

/** yyyy-mm-dd today, in the visitor's own time. */
export const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The visitor's own region for the page's language ("en-GB" for "en"), so a date reads the way they write it. */
const localeFor = (lang: string): string => {
  const own = typeof navigator !== 'undefined' ? navigator.language : '';
  return own && own.toLowerCase().split('-')[0] === lang.toLowerCase().split('-')[0] ? own : lang;
};

/** A date written out for the visitor ("4 Mar 2027"). Anything that isn't a date comes back as it was. */
export const formatDate = (iso: string | undefined, lang: string): string | undefined => {
  if (!iso) return undefined;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return d.toDateString();
  }
};

/** Is the next check overdue? Only a real date can be. */
export const overdue = (due: string | undefined): boolean => !!due && /^\d{4}-\d{2}-\d{2}/.test(due) && due.slice(0, 10) < today();

/** A made-up asset of a type that has none yet, so the settings can still be seen at work. */
export const madeUpAsset = (type: AssetType): Asset => ({
  id: 'example',
  productId: type.id,
  data: { asset: {
    name: `${type.name || 'Asset'} 1`, serial: 'SN-0001', status: 'in_service', statusKind: 'in_service',
    lastInspectedAt: '2026-09-01', lastInspectionResult: 'pass', nextInspectionDue: '2027-03-01',
    lastServiceAt: '2026-06-01', nextServiceDue: '2027-06-01',
  } },
});
