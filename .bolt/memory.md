# Project memory

## Product intent & audience

- App manages a catalog of **articles** and **prestations** (services) with **prices per article×prestation combination**, backed by Supabase.
- Admin-facing management UI in tabs: « Articles », « Prestations », « Tarifs & catalogue » (French UI).
- Tarifs page supports exporting the price matrix as **CSV or PDF** from the page header.
- Article creation uses a **matrix-style price input**: one price field per prestation; all filled prices saved in one go.
- Also has an **order/deposit creation page** (« Nouveau dépôt ») with a section « 2. Articles & prestations » where each order line pairs an article with a prestation; price auto-updates from the selected combination.

## Brand personality & voice

- French-language interface; practical, professional tone in UI copy and empty states.

## Visual design & UX direction

- Tarifs tab is a **price matrix**: articles as rows (sticky left column on horizontal scroll), prestations as columns.
- Inline cell editing: click cell to enter price; Enter/button validates (create/update), Escape cancels; clearing a cell and validating deletes the price.
- Visual cues: defined prices with light green background, empty cells gray with dash; legend above table. Search filters articles by name.
- Empty states offer a button opening the corresponding creation form (custom event listener).
- Article form: name + photo, then « Prix par prestation (MAD) » block with one labeled input per prestation; empty fields ignored; submit disabled until ≥1 price.
- Export menu: « Exporter » opens small CSV/PDF menu, closes on outside click/Escape, disabled when no data. CSV: immediate Excel-compatible download, French number formatting. PDF: print-optimized view via browser "Save as PDF", auto landscape if >6 prestations, popup-blocked message if needed.
- **Order page article selection is now a clickable photo grid** (replaced a dropdown/modal picker): article thumbnails per order line, click to select; selected shows green highlight with a checkmark; article name shown above the line; prestation still chosen via a list below. Fallback clothing icon for articles without photo. Responsive: ~3 thumbnails mobile → up to 6 on large screens; hover lift + photo zoom.
- Buttons component supports a `sm` size variant.

## Decisions, constraints & rationale

- Prices stored as article+prestation pairs in Supabase; matrix and forms are presentational/input layers over the same data.
- User prefers **visual/grid or per-item patterns over dropdown-based selection** for picking and pricing (Tarifs matrix, article form, and now order-page article selection).
- Modal-based article picker on the order page was removed as redundant once the inline grid was added.
- Exports implemented without new dependencies (per `.bolt/prompt` global instructions); PDF relies on browser print.

## Open questions & assumptions

- **Article editing (existing articles + prices) does not exist yet** — proposed to the user; pending confirmation.
- Forms/order page communicate via custom event listeners — naming/flow to confirm if extended.
- Assumed no bulk-edit or copy-column need yet.
- PDF via print depends on user/browser cooperation; a real PDF library may be needed for finer control.
- Users should add article photos for the new selection grid to render optimally; fallback icon behavior untested against real catalog.