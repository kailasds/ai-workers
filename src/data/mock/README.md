# Mock data

Everything the console shows in mock mode comes from these files. Each is the backend's own
response for one endpoint, in its wire format, read through the API modules in `src/lib/api`.
Set `VITE_API_MODE=live` and those modules call the endpoint instead; no screen changes.

The values come from the console as it stood on 2026-11-22 (screens read in IST). The Worker
files are written by `scripts/mock-snapshot/build_workers.py`; rerun it after editing the Worker
lists there, rather than editing those JSON files by hand.

| File | Endpoint | Read by |
| --- | --- | --- |
| `worker-portfolio.json` | `GET /worker-portfolio` | `lib/api/workers.ts` (generated) |
| `worker-records.json` | `GET /workers` | `lib/api/workers.ts` (generated) |
| `packageable.json` | `GET /compositions/packageable` | `lib/api/workers.ts`, `lib/api/compose.ts` (generated) |
| `customer-packages.json` | `GET /customer-packages` | `lib/api/workers.ts` (generated) |
| `dashboard-executive.json` | `GET /dashboard/executive` | `lib/api/dashboard.ts` (run ledger generated) |
| `worker-operations.json` | `GET /compositions/{id}/operations` | `lib/api/workers.ts` |
| `worker-brain-a9cb82d0.json` | `GET /compositions/{id}/brain` | `lib/api/workers.ts` |
| `registry-figures.json` | `GET /worker-portfolio/figures` | `lib/api/registry.ts` |
| `worker-types.json` | `GET /compose/worker-types` | `lib/api/catalog.ts` |
| `geographies.json` | `GET /compose/geographies` | `lib/api/catalog.ts` |
| `knowledge-skills.json` | `GET /knowledge-base/skills` | `lib/api/catalog.ts` |
| `dsl-domains.json` | `GET /compose/dsl/domains` | `lib/api/catalog.ts` |
| `compose-evaluations.json` | `GET /compose/catalog?only=evaluations` | `lib/api/catalog.ts` |
| `compose-models.json` | `GET /compose/catalog?only=models` | `lib/api/catalog.ts` |
| `dod-rubrics.json` | `GET /compose/dod-rubrics` | `lib/api/catalog.ts` |
| `model-catalog.json` | `GET /knowledge-base/models` | `lib/api/catalog.ts` |
| `harnesses.json` | `GET /harnesses` | `lib/api/catalog.ts` |
| `harness-conformance.json` | `GET /harnesses/conformance` | `lib/api/catalog.ts` |
| `harness-sdk.json` | `GET /harnesses/sdk` | `lib/api/catalog.ts` |
| `learning-summary.json` | `GET /learning/summary` | `lib/api/learning.ts` |
| `learning-workers.json` | `GET /learning/workers` | `lib/api/catalog.ts` |
| `sentinel-learning.json` | `GET /sentinel/learning` | `lib/api/catalog.ts` |
| `platform-sentinel-overview.json` | `GET /platform/sentinel/overview` | `lib/api/catalog.ts` |
| `source-publication.json` | `GET /source-publication` | `lib/api/catalog.ts` |
| `compose-assembly.json` | `GET /compose/assembly?context=…` | `lib/api/compose.ts` (from `scripts/mock-snapshot/build_compose.py`) |
| `sentinel-platform.json` | `GET /platform/sentinel/figures` | `lib/api/sentinel.ts` |
| `ai-pod.json` | `GET /pods`, `GET /pods/{id}`, `POST /pods/{id}/messages` | `lib/api/pod.ts` |
| `presets.json` | `GET /presets` | `lib/api/presets.ts` |
| `admin-people.json` | `GET /admin/users`, `GET /admin/groups` | `lib/api/admin.ts` |

Two areas still build their figures in the browser rather than reading one endpoint:

- **Sentinel** governance (`features/sentinel/demo`) replays a fixed timeline (`seed.ts`) of the
  stops, shares and decisions on the 2026-11-22 screens through the same validated actions an
  administrator uses. Its state is kept in this browser's storage.
- **Learning** items (`features/learning/model.ts`) are derived from the portfolio, run ledger and
  brain read. Where `learning-summary.json` has figures, the screens show those instead.

Where a list holds only part of a collection (514 Skills, 335 EVALs, 27 benchmarked models),
the file carries a `totals` block with the full counts, and the list shows what the snapshot held.
