// Sending a report: prove's public route for it (api/public/collection/faults.js). No sign-in needed; when the
// person is signed in, the host's SDK sends who they are and the report is theirs.
//
//   POST /public/collection/:collectionId/faults   { productId, proofId, description, kind?, name?, contact? }
//
// A fault (`kind: 'fault'`, the default) is added to the asset's history in Core Assets and, when the asset was
// working, marks it "fault reported". "I've found it" (`kind: 'found'`, for an asset reported lost) is a note in
// its history and changes nothing else. Limited per person and per asset: too many answers 429.
import * as SL from '@proveanything/smartlinks';

export interface Report {
  collectionId: string;
  productId: string;
  proofId: string;
  description: string;
  kind?: 'fault' | 'found';
  name?: string;
  contact?: string;
}

export type Sent = { ok: true } | { ok: false; why: 'too-many' | 'not-found' | 'failed' };

const statusOf = (e: unknown): number | undefined => {
  const o = e as { statusCode?: number; status?: number; code?: number } | null;
  return o?.statusCode ?? o?.status ?? (typeof o?.code === 'number' ? o.code : undefined);
};

export async function sendReport(r: Report): Promise<Sent> {
  const body: Record<string, string> = { productId: r.productId, proofId: r.proofId, description: r.description.trim() };
  if (r.kind === 'found') body.kind = 'found';
  if (r.name?.trim()) body.name = r.name.trim();
  if (r.contact?.trim()) body.contact = r.contact.trim();
  try {
    await SL.post(`/public/collection/${encodeURIComponent(r.collectionId)}/faults`, body);
    return { ok: true };
  } catch (e) {
    const s = statusOf(e);
    return { ok: false, why: s === 429 ? 'too-many' : s === 404 ? 'not-found' : 'failed' };
  }
}
