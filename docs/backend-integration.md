# Connecting the backend

The console runs with no backend: every screen reads mock data through one typed data layer. To
connect the real API, you change the transport, not the screens.

## 1. Switch the mode

```bash
VITE_API_MODE=live npm run dev
```

With `live`, every read in `src/lib/api` calls `/api/...` with the session cookie
(`credentials: 'same-origin'`). Anything else serves `src/data/mock/*.json`. The switch is
`USE_MOCK` in `src/lib/api/client.ts`. Point the dev server's `/api` proxy (or the production
reverse proxy) at the console API.

## 2. Where each screen gets its data

Every read has the same shape:

```ts
export function getThing({ signal, scenario } = {}) {
  if (USE_MOCK) return mockRead(scenario, () => capture as Thing, signal)
  return apiGet<Thing>('/the/endpoint', signal)
}
```

The mock JSON files are the backend's responses in its wire format, so a live response with the
same shape drops straight in. `src/data/mock/README.md` lists every file, its endpoint and the
module that reads it.

| Module | Reads |
| --- | --- |
| `workers.ts` | Worker portfolio, runtime records, packageable compositions, customer packages, Worker workspace, brain reads, Worker operations |
| `dashboard.ts` | Executive dashboard (outcomes, run ledger), by period |
| `registry.ts` | Home "More figures" |
| `compose.ts` | Drafts, checkpoints, compose assembly |
| `catalog.ts` | Skills, DSL domains, EVALs, DoD rubrics, models, Worker types, geographies, harnesses, conformance reports, SDK docs, model catalogue, Sentinel overview |
| `learning.ts` | Learning summary and per-Worker learning detail |
| `sentinel.ts` | Platform Sentinel figures |
| `pod.ts` | AI Pod list, pod, send message |
| `presets.ts` | Worker setup presets |
| `admin.ts` | People and groups |

Field types are in `src/lib/types/*` and next to each read. A field the backend has not reported
is `null`, and the screens show "Not reported" for it, never zero.

## 3. Writes

Reads are wired for both modes. Writes are not all wired yet. In mock mode they change an
in-memory copy that a reload resets:

- `admin.ts`: `savePerson`, `setPersonEnabled`, `saveGroup`, `deleteGroup`.
- `compose.ts`: `createDraft`, `acceptCheckpoint`, `reopenCheckpoint`, `archiveDraft`,
  `markPackaged` (the comment at the top names the live endpoints).
- `workers.ts`: `changeIdentity` and `acknowledgeDelivery` already call the live endpoint in live
  mode.
- `pod.ts`: `sendPodMessage` already calls `POST /pods/{id}/messages` in live mode.

## 4. Two areas still computed in the browser

- **Sentinel governance** (stops, shares, the decision log): `src/features/sentinel/demo` replays
  a fixed timeline through validated actions and keeps the result in browser storage. Replace the
  store's state with the governance API's reads, and its actions with its writes. The platform
  figures on the Sentinel pages already come from `sentinel.ts`.
- **Learning items** (`src/features/learning/model.ts`): derived from the portfolio, run ledger and
  brain reads. Where `learning.ts` returns figures, the screens use those instead.

## 5. Reviewing states

Add `?mock=loading`, `?mock=error`, `?mock=empty` or `?mock=slow` to a page URL in mock mode to see
its loading, error, empty and slow states.

## 6. Adding something new

Follow `CLAUDE.md` › "Before you build anything": read the frontend-kit skill and its rules, build
from the shared components, and add a typed read to `src/lib/api` with a mock file and a row in
`src/data/mock/README.md`.
