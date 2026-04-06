# Next + Reatom RSC URL Freeze Repro

Minimal standalone reproduction of the same moving parts used in the main app:

- Next.js App Router
- `ReatomProvider`
- `ReatomUrlSync`
- `withSearchParams`
- `setupUrlAtom`
- `reatomServerComponent`
- SSR-prefetched async data hydrated into the client
- client-side URL-backed filter changes after hydration

## Run locally

```sh
npm install
npm run dev
```

Open `http://localhost:3000`.

## Repro steps

1. Load the page with SSR, for example `/?page=3`.
2. Click different filter buttons quickly.
3. Click `Stress status changes` to fire a burst of URL-backed filter updates.
4. Watch:
   - the current URL
   - Reatom `pending()` count
   - the request log

## Why this is useful

This strips out business logic and styles but keeps the exact class of integration that matters:
server-seeded URL atoms + App Router sync + client updates after hydration.

## Optional toggle

In `lib/model.ts` there is a `FORWARD_ABORT_SIGNAL` constant.

- `false`: matches the current app more closely, where outdated logical runs are aborted by Reatom but underlying async work is still allowed to finish.
- `true`: forwards the Reatom abort signal into the delayed async work so you can compare behavior.

## Upload to CodeSandbox

Create a new Next.js sandbox and replace its contents with the files from this folder.
