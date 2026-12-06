# Asset page (asset view)

What someone sees when they scan the tag on one of a business's assets: a wheelchair, a hospital bed, a hoist, a
machine, a laptop. Made for All Tagged businesses, where it is an asset type's start screen in Portal.

The assets themselves (name, serial number, status, service dates, places, tags, history) are kept in Core Assets
(`C:\code\smartlinks-core-assets`, data id `assets`). This app only shows them. Its settings are about how the page
looks, never about the asset. Staff do their work in Assets (Studio) and Sidekick, not here.

Version 0.1.0 (2026-12-03). Started from the exhibit view app's frame (`smartlinks-app-exhibit-view`: build,
embedding, admin shell); the page and settings are its own. GitHub: `Prove-Anything/smartlinks-app-asset-view`
(to be made). Not in Forge yet.

## The page

One page, the same on its own (`index.html#/?collectionId=…&productId=…&proofId=…`) and embedded in Portal
(`PublicContainer`, with `collectionId`, `productId` = the asset's type, `proofId` = the asset).

- The type's picture, the type's name, the asset's own name and serial number.
- **Whether it can be used**, in plain words for each of Core Assets' six status kinds: Ready to use, A problem
  has been reported, Being repaired, Out of service, No longer in use, Reported lost. A business's own status
  name ("Awaiting clean") is never shown; its kind is. By default only shown when it shouldn't be used.
- When it was last checked and when the next check is due (off by default; for medical and safety kit). An
  overdue check is marked.
- **How to use it** (the type's description, plain words or Markdown, cleaned) and **Instructions and manual**
  (the type's `data.manualUrl`, http/https only).
- **Report a problem**: what's wrong, and optionally a name and a way to reply. Sent to prove's public route
  `POST /public/collection/:collectionId/faults` (prove `server/api/public/collection/faults.js`): an
  `asset.fault` line in the asset's history, and a working asset becomes "fault reported" (any other status is
  left as the business set it). The page then reads the asset again and shows its new status.
- On something **reported lost** the form is **I've found it** ("Where is it now?"): a note in its history,
  nothing else changed. The "who it belongs to" box is highlighted.
- A retired asset, and a page for a type with no asset named, have no form.
- **Who it belongs to**: the business's name (or a name of its own) and a phone, email or web address as a link.
- **Staff: open in Sidekick**, small, at the bottom: the asset in Sidekick's Assets home
  (`https://sidekick.smartlinks.app/#/asset?collectionId=…&productId=…&proofId=…`, which signs staff in first), where
  they can change its status, move it, or add a note. A type's page links to Sidekick's home.
- Loading, "We couldn't find this" (no such type) and "This page didn't load, try again" states. A tag whose
  asset has gone shows its type's page. A proof that isn't an asset shows the type's page too.

Everything it reads is public: the product, the proof's `data.asset`, the collection's name, and this app's
settings. It never reads an asset's history.

## Settings (admin.html)

- **Asset page** (`/`): six numbered steps (what it is, whether it can be used, how to use it, report a problem,
  who it belongs to, your team), then **7. Type by type**. A preview beside it shows a real asset of the chosen
  type (or a made-up one), and can be switched to show it as working, with a problem reported, or lost. The
  preview's report form works but sends nothing.
- **One asset type** (`/types/:productId`, or opened for a product): each choice "As every type (on/off)", On
  or Off.

Saved as this app's config: `{ defaults: Choices }` on the collection, `{ display: Choices }` on a type (product).
The shape is in `public/ai-guide.md` and `src/lib/settings.ts`.

## Checking it locally

```
npm ci
npm run stand-in                    # a stand-in API on 5320 with a care-equipment hire business
VITE_API_BASE=http://127.0.0.1:5320/api/v1 npx vite --port 8141
```

- `/#/?collectionId=demo-care&productId=wheelchair&proofId=chair-7` and the other sample assets (chair-12, chair-15,
  bed-3, bed-9, hoist-2, `plain`, `broken`): see the top of `scripts/stand-in-api.mjs`.
- `/admin.html#/?collectionId=demo-care`: the settings.
- `/harness.html?scan=0…9`: a pretend Portal mounting the embedded page.
- `http://127.0.0.1:5320/reports`: what the report form has sent.

`npm run build` builds the page, the admin and the Portal bundle, and runs the SmartLinks doctor.

## Not done

- Core Assets has no picture on an asset type yet, so most pages have none until it does.
- "Staff: open in Sidekick" opens the asset only once Sidekick is published with its `#/asset` address; until then
  it opens Sidekick's home.
- Nothing tells the business at once when a report comes in: it shows in the asset's history and status in
  Assets. A notification (email or inbox) is a next step.
- Portal's guide isn't told what the page shows (the exhibit view does this with `SL.ai.content.provide`).
- English only in the repo; the platform adds the other languages when it publishes.
