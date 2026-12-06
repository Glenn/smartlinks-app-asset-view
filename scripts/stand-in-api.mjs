#!/usr/bin/env node
// =============================================================================
// A stand-in SmartLinks API for checking this app in a browser with no account and no network.
//
//   npm run stand-in                      (port 5320, or PORT=…)
//   VITE_API_BASE=http://127.0.0.1:5320/api/v1  in .env.development.local, then  npm run dev
//
// It answers only the routes this app calls, and copies their rules as far as they matter here:
//   - a config nobody has saved answers 404; saving one replaces it whole; only admin may save;
//   - a report (POST /faults) works only on an asset, marks a working one "fault reported", leaves any other
//     status alone, and answers 429 after five from the same person.
// Everything is kept in memory: restart it to get the sample collection back.
//
// The sample collection ("demo-care", Hartley Care Equipment) hires out care equipment:
//   wheelchair  chair-7 working (checked), chair-12 a problem reported, chair-15 working, never checked,
//               chair-20 working but its inspection is overdue, chair-21 on loan, chair-22 on loan and late back
//   bed         bed-3 being repaired, bed-9 the business's own status "awaiting clean" (out of service)
//   hoist       hoist-2 reported lost
//   mattress    a type with no assets yet
//   plain       a proof that isn't an asset
//   "broken"    a type that always fails to read
// Pictures are drawn here as SVG, so nothing is fetched from anywhere.
//
// Zero dependencies: Node built-ins only.
// =============================================================================
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 5320);
const COLLECTION = 'demo-care';
const pic = (name) => ({ url: `http://127.0.0.1:${PORT}/pictures/${name}.svg`, alt: '' });

function picture(seed) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const hue = Math.floor(rnd() * 360);
  const shapes = [];
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(rnd() * 1200), y = Math.floor(rnd() * 900), r = Math.floor((0.08 + rnd() * 0.2) * 900);
    shapes.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="hsl(${(hue + i * 41) % 360} 45% ${40 + Math.floor(rnd() * 30)}%)" opacity="0.8"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900"><rect width="1200" height="900" fill="hsl(${hue} 25% 22%)"/>${shapes.join('')}</svg>`;
}

const collection = { id: COLLECTION, name: 'Hartley Care Equipment' };

const products = new Map([
  ['wheelchair', {
    id: 'wheelchair', name: 'Wheelchair', heroImage: pic('wheelchair'),
    description: 'Self-propelled, folding. **Put both brakes on** before getting in or out.\n\n- Seat width 46 cm\n- Maximum user weight 125 kg\n- Folds flat for a car boot',
    data: { manualUrl: 'https://example.com/manuals/wheelchair.pdf', serviceIntervalMonths: 6 },
    facets: { category: ['mobility'] },
  }],
  ['bed', {
    id: 'bed', name: 'Hospital bed',
    description: 'Electric profiling bed. Use the handset to raise the head or knee section. Keep the side rails up when the bed is occupied.',
    data: { manualUrl: 'example.com/manuals/bed', serviceIntervalMonths: 12 },
  }],
  ['hoist', { id: 'hoist', name: 'Mobile hoist', description: 'Only to be used by trained staff.', data: {} }],
  ['mattress', { id: 'mattress', name: 'Pressure mattress', description: 'Alternating air mattress.', data: {} }],
]);

const asset = (id, productId, fields) => ({ id, productId, collectionId: COLLECTION, data: { asset: fields } });
const proofs = new Map([
  ['chair-7', asset('chair-7', 'wheelchair', { name: 'Chair 7', serial: 'WC-2291-07', status: 'in_service', statusKind: 'in_service', lastServiceAt: '2026-10-02', nextServiceDue: '2027-04-02' })],
  ['chair-12', asset('chair-12', 'wheelchair', { name: 'Chair 12', serial: 'WC-2291-12', status: 'fault_reported', statusKind: 'fault_reported', lastServiceAt: '2026-04-10', nextServiceDue: '2026-10-10' })],
  ['chair-15', asset('chair-15', 'wheelchair', { name: 'Chair 15', serial: 'WC-2291-15' })],
  ['chair-20', asset('chair-20', 'wheelchair', { name: 'Chair 20', serial: 'WC-2291-20', status: 'in_service', statusKind: 'in_service', lastInspectedAt: '2026-05-02', lastInspectionResult: 'advisory', nextInspectionDue: '2026-11-02', lastServiceAt: '2026-05-02', nextServiceDue: '2027-05-02' })],
  ['chair-21', asset('chair-21', 'wheelchair', { name: 'Chair 21', serial: 'WC-2291-21', status: 'in_service', statusKind: 'in_service', loanDueBack: '2099-01-31', lastInspectedAt: '2026-10-01', lastInspectionResult: 'pass', nextInspectionDue: '2099-04-01' })],
  ['chair-22', asset('chair-22', 'wheelchair', { name: 'Chair 22', serial: 'WC-2291-22', status: 'in_service', statusKind: 'in_service', loanDueBack: '2026-11-30' })],
  ['bed-3', asset('bed-3', 'bed', { name: 'Bed 3', serial: 'HB-88-003', status: 'under_repair', statusKind: 'under_repair' })],
  ['bed-9', asset('bed-9', 'bed', { name: 'Bed 9', serial: 'HB-88-009', status: 'awaiting_clean', statusKind: 'out_of_service' })],
  ['hoist-2', asset('hoist-2', 'hoist', { name: 'Hoist 2', serial: 'MH-14-002', status: 'lost', statusKind: 'lost' })],
  ['plain', { id: 'plain', productId: 'wheelchair', data: { colour: 'red' } }],
]);

/** Saved app configs: "<appId>" for the collection, "<appId>/<productId>" for one product. */
const configs = new Map();
/** What reports have come in, for checking: printed to the console too. */
const reports = [];
const perPerson = new Map();

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, {
    'Content-Type': type,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Cache-Control': 'no-store',
  });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const notFound = (res, what) => send(res, 404, { code: 404, errorCode: 'NOT_FOUND', message: `${what} not found` });
const readBody = (req) => new Promise((resolve) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
});

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = decodeURIComponent(url.pathname);
  if (req.method === 'OPTIONS') return send(res, 204, '');
  console.log(`${req.method} ${path}${url.search}`);

  const p = path.match(/^\/pictures\/([\w-]+)\.svg$/);
  if (p) return send(res, 200, picture(p[1]), 'image/svg+xml');
  if (path === '/reports') return send(res, 200, reports);

  const m = path.match(/^\/api\/v1\/(public|admin)\/collection\/([^/]+)(\/.*)?$/);
  if (!m) return notFound(res, 'Route');
  const [, zone, collectionId, rest = ''] = m;
  const admin = zone === 'admin';
  if (collectionId !== COLLECTION) return notFound(res, 'Collection');

  if (rest === '' && req.method === 'GET') return send(res, 200, collection);

  let r = rest.match(/^\/products\/query$/);
  if (r && req.method === 'POST') {
    const items = [...products.values()];
    return send(res, 200, { items, page: { limit: 200, offset: 0, returned: items.length, total: items.length, hasMore: false } });
  }
  r = rest.match(/^\/products?\/([^/]+)$/);
  if (r && req.method === 'GET') {
    if (r[1] === 'broken') return send(res, 500, { code: 500, message: 'Stand-in: this one always fails' });
    const x = products.get(r[1]);
    return x ? send(res, 200, x) : notFound(res, 'Product');
  }
  r = rest.match(/^\/product\/([^/]+)\/proof$/);
  if (r && req.method === 'GET') {
    if (!admin) return send(res, 403, { errorCode: 'NOT_AUTHORIZED' });
    return send(res, 200, [...proofs.values()].filter((x) => x.productId === r[1]));
  }
  r = rest.match(/^\/product\/([^/]+)\/proof\/([^/]+)$/);
  if (r && req.method === 'GET') {
    const x = proofs.get(r[2]);
    return x && x.productId === r[1] ? send(res, 200, x) : notFound(res, 'Proof');
  }

  // Report a problem / I've found it (prove api/public/collection/faults.js)
  if (rest === '/faults' && req.method === 'POST') {
    const b = await readBody(req);
    if (!b.productId || !b.proofId || !String(b.description ?? '').trim()) return send(res, 400, { errorCode: 'INVALID_REQUEST', errorText: 'description is required' });
    const who = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const n = (perPerson.get(who) ?? 0) + 1;
    perPerson.set(who, n);
    if (n > 5) return send(res, 429, { errorCode: 'RATE_LIMITED', errorText: 'Too many reports just now.' });
    const x = proofs.get(b.proofId);
    if (!x || x.productId !== b.productId || !x.data?.asset) return notFound(res, 'Asset');
    const a = x.data.asset;
    const kind = a.statusKind ?? a.status ?? 'in_service';
    const flag = b.kind !== 'found' && kind === 'in_service';
    if (flag) x.data.asset = { ...a, status: 'fault_reported', statusKind: 'fault_reported' };
    const line = { at: new Date().toISOString(), proofId: b.proofId, kind: b.kind ?? 'fault', description: b.description, name: b.name, contact: b.contact, statusChanged: flag };
    reports.push(line);
    console.log('REPORT', JSON.stringify(line));
    return send(res, 201, { reported: true, statusChanged: flag });
  }

  // App config: the collection's, or one product's
  r = rest.match(/^(?:\/product\/([^/]+))?\/app\/([^/]+)$/);
  if (r) {
    const key = r[1] ? `${r[2]}/${r[1]}` : r[2];
    if (req.method === 'GET') return configs.has(key) ? send(res, 200, configs.get(key)) : notFound(res, 'Config');
    if (req.method === 'POST') {
      if (!admin) return send(res, 403, { code: 403, errorCode: 'NOT_AUTHORIZED', message: 'Only an admin can save settings' });
      const body = await readBody(req);
      configs.set(key, body);
      return send(res, 200, body);
    }
  }

  return notFound(res, 'Route');
}).listen(PORT, '127.0.0.1', () => console.log(`Stand-in SmartLinks API on http://127.0.0.1:${PORT}/api/v1  (collection "${COLLECTION}")`));
