# Asset page

What someone sees when they scan the tag on one of a business's assets: a wheelchair, a hospital bed, a
machine, a laptop, a tool. In Portal it is an asset type's start screen: the tag opens the asset (a proof) and
Portal hands this app the collection, the type (productId) and the asset (proofId).

The assets themselves (name, serial number, status, service dates, places, tags, history) are kept in Core
Assets (data id `assets`). This app only shows them, and never writes to them, except through the one public
route below.

## What the page shows

- The type's picture, the type's name, the asset's name and serial number.
- Whether it can be used, in plain words for each status *kind*: Ready to use, A problem has been reported,
  Being repaired, Out of service, No longer in use, Reported lost. A business's own status names
  ("Awaiting decontamination") are never shown: the public sees what the kind means for them.
- When it was last checked and when the next check is due (off unless switched on).
- How to use it (the type's description) and a button to its manual (the type's `data.manualUrl`).
- **Report a problem**: a few words, and optionally a name and a way to reply. It goes to
  `POST /public/collection/:collectionId/faults` (prove): an `asset.fault` line in the asset's history, and a
  working asset is marked "fault reported". On an asset reported lost it is **I've found it** instead: a note
  in its history, nothing else changed. Limited per person and per asset.
- Who it belongs to (the business's name, or a name of its own) and how to reach them.
- A small "Staff: open in Sidekick" link.

## Settings

Saved as this app's config. Nothing private goes in: it is read without sign-in.

- For every type: `{ defaults: Choices }` on the collection.
- For one type: `{ display: Choices }` on the product (the asset type).

```ts
interface Choices {
  showPicture?: boolean;   // default true
  showType?: boolean;      // default true
  showSerial?: boolean;    // default true
  status?: 'always' | 'problems' | 'never'; // default 'problems'
  showChecks?: boolean;    // default false
  showAbout?: boolean;     // default true
  showManual?: boolean;    // default true
  report?: boolean;        // default true
  askContact?: boolean;    // default true
  reportIntro?: string;    // up to 300 characters
  owner?: boolean;         // default true
  ownerName?: string;      // up to 120; empty = the business's name
  ownerContact?: string;   // up to 200: phone, email or web address
  staffLink?: boolean;     // default true
}
```

Each level saves only what it sets; the nearest level that says something wins, choice by choice.
