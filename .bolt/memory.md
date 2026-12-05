# Project memory

## Product intent & audience

- App manages a catalog of **articles** and **prestations** (services) with **prices per article×prestation combination**, backed by Supabase.
- Admin-facing management UI organized in tabs: « Articles », « Prestations », « Tarifs & catalogue » (French UI).
- Tarifs page supports exporting the price matrix as **CSV or PDF** from the page header.
- Article creation now uses a **matrix-style price input**: one price field per prestation (no single prestation dropdown); all filled prices saved in one go with the article.

## Brand personality & voice

- French-language interface; practical, professional tone in UI copy and empty states.

## Visual design & UX direction

- Tarifs tab is a **price matrix**: articles as rows (sticky left column on horizontal scroll), prestations as columns.
- Inline cell editing: click cell to enter price; Enter/button validates (create or update), Escape cancels; clearing a cell and validating deletes the price.
- Visual cues: defined prices shown with light green background, empty cells gray with a dash; legend above the table.
- Search field filters articles by name.
- Empty state (no articles or no prestations) offers a button opening the corresponding creation form.
- **Article creation form**: name + photo, then a "Prix par prestation (MAD)" block listing one labeled price input per prestation; empty fields ignored; submit disabled until at least one price entered.
- Buttons component supports a `sm` size variant.
- **Export**: « Exporter » button in the Tarifs header opens a small menu (CSV / PDF); closes on outside click or Escape; buttons disabled when no data.
- CSV export: immediate download, Excel-compatible, French number formatting.
- PDF export: print-optimized view (title, export date, styled table) relying on browser "Save as PDF"; auto landscape if >6 prestations; popup-blocked message shown if needed.

## Decisions, constraints & rationale

- Prix stored in Supabase as article+prestation pairs; matrix and forms are presentational/input layers over the same data.
- User explicitly prefers **matrix/list-per-prestation patterns over dropdown-based single selection** for price entry (applied to article form; same spirit as Tarifs matrix).
- TarifsTab rebuilt as a matrix replacing a prior list-style view; unused imports cleaned, custom event listener added to open prestation form from empty state.
- Exports implemented without new dependencies (per `.bolt/prompt` global instructions): CSV generated directly from data; PDF via browser print window.

## Open questions & assumptions

- **Article editing (existing articles + their prices) does not exist yet** — offered to the user; pending confirmation.
- Articles/prestations forms communicate via custom event listeners — naming/flow to confirm if extended.
- Assume no bulk-edit or copy-column need yet; not requested.
- PDF via print relies on user/browser cooperation; a real PDF library may be needed if finer control is requested.