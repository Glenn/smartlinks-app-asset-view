// =============================================================================
// A pretend Portal, for checking the embedded asset page locally (harness.html, dev server only: never built
// or shipped). It mounts PublicContainer the way Portal mounts an asset type's start screen, with the
// collection, the type (productId) and the asset (proofId), and lets you pick which asset was "scanned".
// This is a developer's tool: ids are shown here.
// =============================================================================
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@proveanything/smartlinks/baseline.css';
import '../index.css';
import { initializeAPI } from '../utils/smartlinks/initialization';
import { PublicContainer } from '../containers/PublicContainer';
import { DEFAULT_APP_ID } from '../lib/settings';

initializeAPI();

const query = new URLSearchParams(window.location.search);
const COLLECTION = query.get('collectionId') || 'demo-care';
const LANG = query.get('lang') || undefined;

const SCANS: Array<{ label: string; productId: string; proofId?: string }> = [
  { label: 'Chair 7 (working, checked)', productId: 'wheelchair', proofId: 'chair-7' },
  { label: 'Chair 12 (problem reported)', productId: 'wheelchair', proofId: 'chair-12' },
  { label: 'Chair 15 (working, no checks)', productId: 'wheelchair', proofId: 'chair-15' },
  { label: 'Chair 20 (inspection overdue)', productId: 'wheelchair', proofId: 'chair-20' },
  { label: 'Chair 21 (on loan)', productId: 'wheelchair', proofId: 'chair-21' },
  { label: 'Chair 22 (on loan, late back)', productId: 'wheelchair', proofId: 'chair-22' },
  { label: 'Bed 3 (being repaired)', productId: 'bed', proofId: 'bed-3' },
  { label: 'Bed 9 (own status: awaiting clean)', productId: 'bed', proofId: 'bed-9' },
  { label: 'Hoist 2 (lost)', productId: 'hoist', proofId: 'hoist-2' },
  { label: 'Wheelchair type, no asset', productId: 'wheelchair' },
  { label: 'Not an asset (a plain proof)', productId: 'wheelchair', proofId: 'plain' },
  { label: 'Missing asset', productId: 'wheelchair', proofId: 'nope' },
  { label: 'Type that fails to read', productId: 'broken' },
];

const Harness = () => {
  const start = Number(query.get('scan') ?? 0);
  const [i, setI] = useState(Number.isFinite(start) && SCANS[start] ? start : 0);
  const scan = SCANS[i];
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ padding: 12, borderBottom: '1px solid #ddd', background: '#f6f6f6', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>Pretend Portal</strong>
        <label>
          Scanned:{' '}
          <select value={i} onChange={(e) => setI(Number(e.target.value))}>
            {SCANS.map((s, n) => <option key={n} value={n}>{s.label}</option>)}
          </select>
        </label>
        <code style={{ fontSize: 12 }}>{COLLECTION} / {scan.productId} / {scan.proofId ?? '—'}</code>
      </div>
      <div style={{ maxWidth: 430, margin: '16px auto', border: '1px solid #ddd', borderRadius: 16, overflow: 'hidden' }}>
        <PublicContainer key={i} collectionId={COLLECTION} appId={DEFAULT_APP_ID} productId={scan.productId} proofId={scan.proofId} lang={LANG} />
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<Harness />);
