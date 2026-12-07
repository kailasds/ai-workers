# UI review: backend-connected console

Branch: `redesign/ui-review`, cut from `redesign/console-data`. Nothing is committed yet.

The 13 screenshots taken after the backend was connected (30 Nov 2026) are in [`before/`](before). The
redesigned pages are in [`after/`](after). They were captured at 1600 px from this branch running on
mock data.

> **Read this first.** The screenshots come from your manager's local version, which has moved past
> this branch: a new menu (Home, Compose, AI Pod, Library, Platform), a "Next step" panel, a
> 6-tab Worker page, and so on. That code was not available, so every page was redesigned in the
> code we have. Where his version had something ours lacked ("Next step", run events in AI Pod), it
> was built here. The `after/` screenshots are the target. Porting them into his code means
> copying the components listed under each page.

Tags: **[UI]** fixed in the frontend · **[DATA]** the backend sends something wrong or missing ·
**[BOTH]** needs both.

---

## 0. Changes on every page

| # | Problem in the screenshots | What changed |
| --- | --- | --- |
| 0.1 | **[UI]** Four tab styles: underline tabs, pill segmented controls (Packaging, Delivery, Compose, Harnesses, Brain), chips, and a blue band with a segmented control. | Page areas and lists now use the shared `TabBar` (icon, label, count, underline). Packaging, Delivery, Harnesses, the Worker page and Brain all switched. Nested tabs use `TabBar variant="sub"`. |
| 0.2 | **[UI]** The blue "Overview" bar is empty when folded, with only "Show" on it. | Folded, `KpiBand` now shows its headline figures in the bar: "63 Workers · 13 need attention · 0 met Definition of Done". |
| 0.3 | **[BOTH]** Unknown values shown as zero: "0 Runs · 0 Memory · None Outcome", "Met 0", "$0.00". | A new `NotMeasured` (a dash with the reason on hover) on cards. "No runs yet" replaces three zero tiles. Money shows "Not measured" when nothing was measured. The backend must send `null` for unmeasured values, not `0`. |
| 0.4 | **[UI]** Same-named Workers cannot be told apart ("Integration modernisation · Payments" six times). | Every card and row has an identifier line: revision, short id and age ("r20 · 28940d6a · composed 14 days ago"). |
| 0.5 | **[UI]** Rows without icons. | Icons added to Next step, knowledge lists, runtimes, memory counts, Sentinel facts and the Skill details. |
| 0.6 | **[DATA]** Test Workers in real lists ("lane-test b3-e984 …", "Accept fullstack BIOS 1128"). | Not fixable in the UI. The backend should filter them out, or flag them (`is_test`) so the UI can hide them. |

New shared pieces: `ProductCard` (rewritten), `NotMeasured`, `Markdown`
(`src/components/platform/markdown.tsx`), `NextStep` (`src/features/registry/next-step.tsx`).
`KpiBand` gained `summary`.

---

## 1. Library › Skill detail

| Before | After |
| --- | --- |
| ![](before/01-skill-detail.png) | ![](after/01-skill-detail.png) |

**Problems:** "Development" under the title repeated the Category. "Revise this Skill" sat below the
title row. The body was a narrower column than the header. Six bordered tiles held one fact each.
"1 Agents". "Converts ? → Spring Boot". SKILL.md was raw markdown in a small scroll box.

**Changes**
- Under the title: the version and status badge only. The category moved to Details.
- Two columns at full page width. The main column holds the description, then **SKILL.md rendered**
  at full height with no inner scroll. The side panel holds Details as one list (Kind, Category,
  Carried by as a link, Loadable by, Provenance, Converts), then the Key with copy, Tags and EVALs.
- "1 Agent" is now singular. An unknown source reads "Any source", not "?" **[DATA]**.
- Provenance no longer repeats itself ("Internal · Internal, no external licence").

Files: `knowledge/skills-tab.tsx` (`SkillDetail`), `knowledge/knowledge-item-page.tsx`,
`components/platform/markdown.tsx`.

## 2. Home › Workers

| Before | After |
| --- | --- |
| ![](before/02-home-workers.png) | ![](after/02-home-workers.png) |

**Problems:** the empty blue bar. "Next step" was a 2 × 2 grid with holes. Its rows had no icons,
three identical outline buttons, and no way to tell Workers apart. An amber "Runtime status: Not
reported" chip sat among the filters. Cards showed "0 / 0 / None".

**Changes**
- The Overview bar shows the figures while folded (0.2).
- **Next step** is one card with tabs: Needs attention · Still composing · Ready to package · Packaged,
  not deployed. It opens on the first tab that has items, attention first. Each row has an icon, the
  name, a short id with revision and age, and one action. Rows are paged at 7.
- "Runtime status not reported" is quiet grey text with an i button, not an amber warning.
- A Worker that never ran shows "No runs yet". "Outcome" is renamed "Last outcome", and "None"
  becomes "Pending".

Files: `registry/next-step.tsx` (new), `registry/registry-page.tsx`, `registry/worker-tiles.tsx`,
`registry/registry-layout.tsx`, `components/platform/hub.tsx`.

## 3. Home › Packaging

| Before | After |
| --- | --- |
| ![](before/03-home-packaging.png) | ![](after/03-home-packaging.png) |

**Problems:** segmented tabs. The stage tab said 6 but the page tab said 23. Every card had a
"Not sealed · Revision N" header band and an amber purpose line above a name repeated on five cards.
"Blocked" sat below the fold.

**Changes**
- One card with four tabs: **Ready to package · Blocked · Packaged · Deployed**, with search on the
  same row. "Ready" is what the Home stage tab counts, so the numbers agree.
- Slim card: a hue tile, the name, and the identifier line. The purpose moved behind an i button. No
  "Not sealed" pill: the tab already says it. A badge shows only for "Building" or "r21 not sealed".
- Blocked cards list their open parts. Grids page at 9.

Files: `packaging/packaging-page.tsx`, `components/platform/product-card.tsx`.

## 4. Home › Customer delivery

| Before | After |
| --- | --- |
| ![](before/04-home-delivery.png) | ![](after/04-home-delivery.png) |

**Problems:** the same heavy cards, with search on its own row. Purpose lines were cut off
mid-word. "Met 0" appeared where nothing was measured. A warning was mixed into the card header.

**Changes**
- Tabs (To prepare · Prepared packages) with search on the tab row, then the slim card.
- Cards with an unsealed newer revision sort first and carry an "r58 not sealed" badge.
- Unmeasured figures show a dash, not 0. "Met" is renamed "Met DoD". Prepared packages show Size,
  Verified ("3 of 3") and Last evidence.
- The source-publication line moved to the card footer, with its detail behind an i button.

Files: `delivery/delivery-page.tsx`.

## 5–7. Worker › Brain (What it knows · What it is learning · How it learns)

Reworked a second time from six later screenshots of his Brain tab (`before/13-brain-14…19.png`).
The after shots use Claims Regression Test Engineer, the Worker with full learning data in the mocks.

| Before | After |
| --- | --- |
| ![](before/13-brain-14.png) | ![](after/05-worker-brain-knows.png) |
| ![](before/13-brain-16.png) | ![](after/06-worker-brain-learned.png) |
| ![](before/13-brain-19.png) | ![](after/07-worker-brain-memory.png) |

**Why it was hard to read**
- Three layers of navigation: the Worker tabs, a purple band with its own toggle, then "Learning so
  far" with tabs, filter chips, a search and a view switch.
- The band's summary was a wall of numbers ("10 facts · 6 open lessons · 0 Skills in use · …").
- What it knows: four equal panels for lists of 1 to 12 rows, "v1.0.0" on every row, and "Hard
  gate" in one panel but "Gating" in the other. Nothing said what each group is for.
- What it learned: the same Skill drawn as 8 full 7-step pipelines, mostly "Not reported" and "Not
  reached". The facts that matter (stuck 13 times at Drafted, waiting for Sentinel) were small text.
  Many lessons repeated the same title.
- How it learns: a "What it knows" panel inside it, three "Not reported" Sentinel facts each with
  the same sentence, and seven link cards with paragraphs.

**Changes**
- **Worker tabs cut from 10 to 6:** Overview · Runs · Brain · Sentinel · Runtimes · Versions and
  customers. Brain holds What it knows, What it is learning and How it learns. Runs
  holds Meetings. Versions holds Delivery. Old `?view=` links still work.
- Header: Open console, Edit Worker and More. All consoles, AI Pod and Identity details moved into
  More. The title stays on one line.
- KPIs: "Completed runs 14 · of 18 started" explains why the Runs tab says 18. Customers no longer
  shows "2 versions delivered" next to 0.
- **Attention strip** above every Brain view: "1 Skill change waits for Sentinel · <skill> stopped
  13 times at Drafted", with Review (opens What it is learning). Hidden when nothing waits.
- **Sub-tabs renamed:** What it knows · What it is learning (count = Skills in progress) · How it
  learns. `TabBar variant="sub"`, no band.
- **What it knows: two panels by purpose instead of four by library.** "How it works" holds Skills
  and domain languages. "How it is judged" holds DoD criteria and EVALs, gates first. Each row
  carries a kind word (Skill, Language, Done when, EVAL) or one "Gate" badge. Paged at 7, and the
  "what is this group" text sits behind the i.
- **What it is learning**
  - **Skills in progress:** one row per Skill version: name, the reason in one line (with attempts),
    a 7-dot mini path, and a status (Waiting for Sentinel, Stuck, Gathering runs, Not approved).
    Ordered with what needs a person first. A row opens a side panel with all seven stages and dates.
  - **What it learned:** one panel, one `TabBar` (Lessons, Knowledge, Model choices, Skill changes)
    and a status badge on every row. No filter chips, search or view switch. Identical lessons fold
    into one row with their run count ("18 runs"), and duplicate Skill changes fold with "×N". Items
    open the existing learned-item side panel.
  - Memory records stay below when the Worker reports them.
- **How it learns**
  - **The learning loop:** Runs → Memory → Lessons → Sentinel → In use, five cards with this
    Worker's figure on each and the explanation behind the i.
  - **Settings:** memory engine, durability, agreeing runs needed, and Sentinel approval. Three "Not
    reported" rows become one, with the reason behind the i.
  - **Open in Learning:** seven link rows with icons, no paragraphs.
- Workers without learning data keep the earlier views (the "Nothing learned yet" line, memory engine
  and held-back cards).

**For the backend**
- `skill_pipeline` is new in `learning-summary-v1` (optional), per Worker: `skill`, `version`,
  `stage` (noticed · due · drafted · checked · handed · sentinel · in_use), `state` (gathering ·
  drafting · stopped · waiting · declined · in_use), a one-line `reason`, `attempts`, `updated_at`,
  and per-stage `at` (ISO, `"unknown"` when not reported, null when not reached).
- Lessons need a real title per finding. Today most are "Generation failed at the Scripts executed
  step", which is why they are grouped.

Files: `worker/brain-section.tsx` (new), `worker/knowledge-tab.tsx`, `worker/worker-page.tsx`,
`learning/learning-so-far.tsx` (exports `ItemSheet`), `lib/api/learning.ts` (`SkillPipeline`),
`data/mock/learning-summary.json` (`skill_pipeline` for fc9e6504).

## 7b. Learning › Worker › Learning so far

| Before | After |
| --- | --- |
| ![](before/14-learning-so-far.png) | ![](after/14-learning-so-far.png) |

**Why it was hard to read**
- The canvas showed 32 items as rings around a hub per kind. Position and lines meant nothing
  beyond "same kind". 16 of the 22 facts carry the same title, so the graph was mostly
  "Generation failed at the Scripts executed step" repeated and overlapping. The bottom rows were
  clipped behind the legend.
- Three layers of controls above it: section tabs, state tabs with search and a layout switch, then
  six kind chips each with its own i.
- The Knowledge tab listed the same items again with five more controls. Two of them ("Include
  replaced", "Show removed") did nothing.
- A Skills tab that was always empty.

**Changes**
- **The canvas is replaced by a board by state.** Three columns, left to right: Gathering evidence
  → Waiting for Sentinel → Approved (see Learning flow below). Each column has a count, and its meaning sits behind the i.
  Where an item sits says how far it has got.
- **Identical items fold into one card** with "×16" and the total source runs. Cards are ordered by
  how many items they hold, then by the newest. Each card shows a coloured kind tile, the title, and
  "kind · N source runs". A card opens the existing item side panel.
- **One filter row of kind tags:** All plus one tag per kind the Worker has (icon, name, count;
  kinds at 0 get no tag). Pick any number of tags to combine kinds; All, or clearing every tag,
  shows everything. The kind's meaning shows on hover. The Board / List switch sits at the right.
  No search box. The list is one row per item with kind, runs and status, 7 a page, newest first.
- **Tabs:** Learned items (32) · Lessons (24) · Context. The Knowledge tab is folded into Learned
  items. Skills appears only when the Worker has Skills in use. Old links to the Knowledge tab open
  Learned items.
- Columns page at 7 cards (`ROW_PAGE`).

**Not changed:** Lessons still lists 24 rows that mostly share one title; it needs real titles from
the backend (see 5–7). The "What it has learned" counts below the section are unchanged.

Files: `learning/learning-so-far.tsx`; `learning/learning-canvas.tsx` deleted.

### Second pass on the Brain tab

- **What it knows carries the manager's data.** A composition can now list its exact parts
  (`contents.skill_names`, `dsl_domain_ids`, `evaluation_ids`); the proposal uses them when present
  and proposes by rule otherwise. Every "Test Script Generation and Execution · Insurance" Worker
  (the manager's Worker) and Claims Regression Test Engineer list the 7 Skills (with DORA and
  EU AI Act), the "Parametric product, policy and payout" language and the 12 EVALs (4 QE, 4 DORA,
  4 AI Act). They show in the manager's four groups, as tabs on one What it knows panel: Skills 7 ·
  Domain languages 1 · EVAL Playbooks 12 · Definition of Done 5, in his order, with each row's
  version or Gate badge, paged at 7. One panel with tabs means a group of one never leaves a
  half-empty box beside a long one.
- **Brain is one page, not two tabs.** What it knows comes first, then a "What it is learning"
  section with Learning so far, Skills in progress and Memory records. The alert's Review button
  scrolls to Skills in progress. Each What it knows tab still pages at 7 (EVAL Playbooks: 7 + 5).
- **Learning so far moved to the top of What it is learning** (the flow, the kind tags and the
  board), with a Skill changes tab when there are any. Skills in progress and Memory records follow.
  The separate Learning status and What it learned panels are gone; they repeated the board.
- **How it learns is no longer a tab.** A "How it learns" button in the Learning so far heading opens
  it as a page (the loop, settings and links). `?view=brain` opens it, so old links and the back
  button still work. Workers without a learning record get the same button over their memory view.
- **No right-hand panels.** A learned item and a Skill in progress now open as pages with a back
  button, like every other detail, and the detail page uses the full content width (it was capped).
  `content-rules.md` drops the canvas exception, since the canvas is gone.
- **Same side margins on every page.** `PageContainer` no longer caps content at 1400px, so every page
  keeps the 32px gutter whatever the screen width (before, pages wider than 1400px got ~65px while
  Home had 32px). A detail page built from panels (`DetailSheet bare`, used by How it learns) no
  longer sits inside an extra padded card.

Files: `compose/proposal.ts`, `lib/types/worker.ts`, `data/mock/packageable.json`,
`worker/brain-section.tsx`, `worker/worker-page.tsx`, `learning/learning-so-far.tsx`,
`components/platform/detail-sheet.tsx`, `.claude/skills/frontend-kit/references/content-rules.md`.

### Learning flow (What it is learning and the board)

![](after/06b-worker-brain-status.png)

Chosen from seven concepts (`concepts/learning-brain/`, A · Learning flow). It replaced the earlier
brain illustration after feedback.

- **Learning status** opens What it is learning: a funnel read left to right. Gathering evidence
  (everything seen, 32) → Sentinel review (what reached it, 18) → **In its brain** (approved, 11).
  Band heights are item counts. What stays behind at each stage drifts off as a fading band
  ("14 still gathering", "7 waiting for Sentinel").
- Small dots travel along the forward bands, driven by `requestAnimationFrame`; with reduced motion
  asked for, one slower dot per band.
- Three cards under the flow (count, a short note, the i inside): Gathering "not used yet", Waiting
  "needs review", Approved "34% of all". The header says "32 items from 25 runs".
- Every node, band and card opens the board at `?focus=<state>#learning-so-far`.
- **The board uses the same flow** above its columns, and the columns follow it left to right:
  Gathering evidence → Waiting for Sentinel → Approved. The focused state is outlined in the
  columns and dimmed elsewhere in the flow.
- On phones the drawing is hidden and the three cards stack.

Files: `learning/learning-flow.tsx` (new; replaces `brain-map.tsx`), `worker/brain-section.tsx`,
`learning/learning-so-far.tsx`.

### Every Worker gets the learning flow

![](after/14b-learning-so-far-any-worker.png)

Only one Worker has a record in the learning summary, but all 25 Workers that have run have learning
items. `learning/detail-from-items.ts` turns those items into the same shape, so the learning flow,
the board and the Brain tab read the same way for every one of them.

- States: agreed → Approved, proposed → Waiting for Sentinel, gathering and recorded → Gathering
  evidence. Kinds: run experiences, facts, techniques and patterns; a proposed Skill change becomes
  a Skill in progress (and raises the attention strip).
- What the items do not carry stays out instead of showing zeros: no Lessons or Context tab, no
  "Agreeing runs needed" row, and What it learned shows only the kinds the Worker has.
- On the Learning page these Workers keep the banner (with Review Skill changes) and Evolution; the
  stage tabs and item lists are replaced by the brain board.
- Workers with no learning items at all keep the "Nothing learned yet" view.

Files: `learning/detail-from-items.ts` (new), `learning/worker-learning-page.tsx`,
`learning/learning-so-far.tsx` (Experience and Skill change kinds), `worker/brain-section.tsx`,
`worker/worker-page.tsx`, `lib/api/learning.ts` (`derived`, new kinds).

## 8. Worker › Runtimes

| Before | After |
| --- | --- |
| ![](before/08-worker-runtimes.png) | ![](after/08-worker-runtimes.png) |
| ![](before/08b-worker-runtimes-lower.png) | |

**Problems:** "$0.00 · 0 of 0 entries measured". "Set by awpadmin" in headline-figure size. 19 rows,
each with two lines of meta and the same "last seen". Up to three action styles per row. The state
summary sat at the bottom. "Parts of this deployment" held one empty row. "Run sample" buttons
didn't say why they were disabled.

**Changes**
- Spending limit: three figures (Per month, This month, Learning this month). "Not measured"
  replaces $0.00. "Set by … since …" is an ordinary line.
- Runtimes: **tabs per state** (Running · Failed · Stopped · Terminated), showing only states that
  have runtimes, and opening on the first. Terminated runtimes are out of the default view.
- Row: icon, provider and slot, "Package r12 · created …", state badges, **one main action**
  (Resume, Deploy again or Configure), and a ⋯ menu for the rest. Created, last reported, image and
  restarts moved behind the i button.
- The deployment card shows only while a runtime is running.
- Run sample: "Needs a running runtime", with disabled buttons and the reason on hover.
- **[DATA]** "last seen" equals the page-load time for every runtime, so it is not a real
  last-seen.

Files: `worker/runtimes-tab.tsx`, `worker/operations.tsx`.

## 9. Compose › Choose a Worker type

| Before | After |
| --- | --- |
| ![](before/09-compose.png) | ![](after/09-compose.png) |

**Changes:** the page was fine. Under the type cards, a **Continue composing** list now shows the
latest drafts with open parts, each with Continue, plus a link to all drafts. It fills the empty half
of the page with the thing people usually come back for.

Files: `compose/work-type-page.tsx`.

## 10. AI Pod › conversation

| Before | After |
| --- | --- |
| ![](before/10-pod-conversation.png) | ![](after/10-pod-conversation.png) |

**Problems:** about 11 px text in a 500 px column. "Run started" and "Run finished" were full chat
bubbles. Proposals said "Press Start" with no Start button. "Spending limit Not reported". A
terminated Worker gave no explanation.

**Changes**
- Standard type scale and page width, with members and channels on the right.
- **Run events are compact centred lines** with an icon (started, met, not met), a time and an
  "Open run" link.
- **Proposals are cards** with a title, a status ("Waiting for you", "Started"), the cost limit
  ("No per-run cost limit set" when null), and **Start / Decline**. When the Worker isn't running,
  they are disabled with the reason.
- A banner at the top when the Worker isn't running: you can read its history, but it can't start
  new work.
- **[DATA]** This needs `kind: 'message' | 'event' | 'proposal'` on each message, with `event`
  and `proposal` objects (see `src/lib/api/pod.ts`). In his screenshot these all arrive as plain
  text. The mock pod got five example messages to show the pattern.

Files: `pod/pod-pages.tsx`, `lib/api/pod.ts`, `data/mock/ai-pod.json`.

## 11. Platform › Harnesses › SDK reference

| Before | After |
| --- | --- |
| ![](before/11-harness-sdk.png) | ![](after/11-harness-sdk.png) |

**Changes:** the segmented control became `TabBar` with icons. Side-nav group labels are no longer
uppercase, as the design rules require.

Files: `harnesses/harness-pages.tsx`.

## 12. Platform › Sentinel › Decision detail

| Before | After |
| --- | --- |
| ![](before/12-sentinel-decision.png) | ![](after/12-sentinel-decision.png) |

**Problems:** the Outcome table repeated the title (Outcome, About) and the subtitle (When) in
full-width rows. The Worker's receipt had been "Pending" for 40 days with no highlight.

**Changes**
- **Attention first:** a warning when a Worker hasn't confirmed for more than a day ("… has not
  confirmed this stop for 37 days").
- The summary is one row (status, sentence, Resume Worker), then a four-fact strip: Decided by,
  When, Applied, Decision id and type. Rows that repeated the header are gone.
- Two columns: Reasoning, Evidence and Integrity on the left; Affected Workers with receipt badges
  and Related decisions on the right.

Files: `sentinel/decisions-page.tsx`.

---

## Backend checklist (for the manager)

1. Send `null` for values that were not measured, not `0` (runs, met DoD, monthly spend).
2. Hide or flag test Workers (`lane-test …`, `Accept … 1128`).
3. Memory count equals run count on every Worker card (69/69, 46/46, …). Check the field.
4. A runtime's `last_seen` equals the observation time for all runtimes.
5. A Skill's "converts from" arrives as `?` or empty.
6. "Certified runs 0 of 1" and "Distinct inputs Not reported of 1" on Brain don't add up.
7. Learning counts disagree between the filter chips and the summary cards (Facts 6 vs 10).
8. Memory record `text` is a template sentence. Send a summary of the record's own content.
9. AI Pod messages need `kind`, plus `event` / `proposal` objects (§10).

## Checks run

- `npm run lint`: no errors. The warnings are the same kind as before (fast-refresh exports).
- `npx vitest run`: 35 of 35 pass.
- `npm run build`: passes.
- Every `after/` screenshot was taken from the running dev server.

### Brain as one loop

- **Brain map first.** Four tiles read left to right: Learns from runs (30 runs, 14 notes gathering) →
  Sentinel checks (7 waiting) → It knows (8 Skills and languages, +11 learned) → Judged by (17 checks
  and rules, 13 must pass). Each has an i and jumps to its section; the two learning tiles also focus
  that board column.
- **Plain names for the manager's groups.** What it knows is two equal cards: "How to do the work"
  (Skills · Domain languages) and "How work is judged" (EVAL Playbooks · Definition of Done), each
  paged at 7.
- **Skills in progress live behind the alert.** The alert counts every Skill improving and what waits
  or is stuck; Review opens them as a page, a row swaps to that Skill's path, Back steps out.
- **Learning trimmed.** The panel is titled What it is learning; the three summary cards show only on
  a phone (the board columns carry the counts); the kind tags sit behind a Kind button.
