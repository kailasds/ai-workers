# Content density rules

Fixed for this project. These rules apply to every screen, new or edited, and they win over any
habit of explaining things on the page. Check every screen against the list at the end before
calling it done.

## 1. No clutter text

- **No subheadings that repeat the heading.** A card titled "Runtimes" does not also carry a line
  saying "The runtimes this Worker runs on". The tab, card or column title already names it.
- **No intro or helper sentences under headings, fields or sections.** Delete "Pick its identity
  and the scope it works in", "What it does", "Read-only to the Sentinel", "as the console reports
  it" and similar lines.
- **No captions that restate the value.** A tile reading "14 · Runs" needs no "Completed so far"
  under it. Keep a caption only when it adds a different fact (a comparison, a limit, a date
  window).
- **One line of meta at most** under a page title or card title, and only for a fact (a date,
  count or state), never for an explanation.
- **Repeated labels go in the column header**, not in every row ("Runs 3", "Runs 5", … becomes a
  "Runs" column).

## 2. Detail goes behind an i button

When an explanation, definition, calculation, rule or long description is useful but not needed
at a glance, put it behind the shared **`InfoTip`** (`src/components/platform/info-tip.tsx`): a
small lucide `Info` button beside the label. The text shows on hover and on keyboard focus.

- Use it for: what a figure means, how a number is calculated, why an item was selected, a
  long description of a row, a policy explanation, a "declared but not applied" note.
- Don't use it for: the item's main data, or an action. Those stay visible.
- One `InfoTip` per label, placed right after the label text, vertically centred with it.
- Longer detail (more than about three sentences, lists or code) goes in the detail panel or sheet
  instead, opened from the row.

## 3. No duplicate sections or figures

- Don't repeat a count that a tab, chip or card already shows in a sub-line beneath it.
- Don't add a section that lists what another section on the same page already lists (a "Skill
  changes" panel above a "Skill changes" tab). Keep the one that does the job.
- Figures use the shared KPI card: `KpiCard` (`src/components/platform/kpi-card.tsx`) on a page,
  `Kpi` inside the blue `KpiBand`. Never a one-off tile, and never a bare number on the page
  background.
- Toolbars sit on one row with what they control: search and view toggles on the tab row, filters
  on the row below. Nothing wraps onto a line by itself.
- Table rows get room: at least `py-3` per cell.
- Tabs nested under another tab bar use `TabBar variant="sub"` (tinted strip, raised pill), so
  the two levels never look alike.
- An item's detail opens as a page with a back button, never a right-hand panel: a routed page
  (breadcrumb + `PageHeader`) for library items, or `DetailSheet`, which now renders as a full page
  in the content area and returns to the same scroll position on Back. Don't use `Sheet` for detail.
  The one exception is the learning canvas, whose item preview stays a right-hand panel
  (`DetailSheet mode="panel"`) so the graph stays in view.
- Overview bands and "More figures" sections start folded; the reader's choice is remembered.

## 4. Every list is paginated

Anything that lists items, whatever the count, uses the shared `Pager`
(`src/components/platform/pager.tsx`) with the sizes in `src/lib/list-sizes.ts`:

| Layout | Page size | Constant |
| --- | --- | --- |
| Rows (tables, list rows, timelines, chat-like logs excepted) | **7** | `ROW_PAGE` |
| Cards (grids, 3 columns × 3 rows) | **9** | `CARD_PAGE` |

- Card grids are 3 columns on desktop so a page is three full rows.
- Hide the pager when everything fits on one page; never show a list unpaged because "it is
  short today". Data from the backend grows.
- A conversation or event log that reads top to bottom may scroll instead, and a zoomable canvas
  (the learning graph) shows every item with pan, zoom and Fit instead of pages; everything else pages.
- Filters and search reset to page 1.

## Checklist

- [ ] No heading carries a sub-line that only restates it.
- [ ] No sentence explains what the layout already shows.
- [ ] Every explanation that stayed is behind an `InfoTip` or in the detail panel.
- [ ] No count, section or list repeats one already on the page.
- [ ] Figures use the shared `Kpi` card; table cells have at least `py-3`.
- [ ] Every list uses `Pager` with `ROW_PAGE` (7) or `CARD_PAGE` (9).
- [ ] Card grids are 3 across on desktop.
