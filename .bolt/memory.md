# Project memory

## Product intent & audience

- App manages a catalog of **articles** and **prestations** (services) with **prices per article×prestation combination**, backed by Supabase.
- Admin-facing management UI in tabs: « Articles », « Prestations », « Tarifs & catalogue » (French UI).
- Tarifs page supports exporting the price matrix as **CSV or PDF** from the page header.
- Article creation uses a **matrix-style price input**: one price field per prestation; all filled prices saved in one go.
- Also has an **order/deposit creation page** (« Nouveau dépôt ») with a section « 2. Articles & prestations » where each order line pairs an article with a prestation; price auto-updates from the selected combination.
- Order lines capture an optional **color** per article, stored on the order line in Supabase; color shows on the printed ticket (« 2x Chemise (Lavage-repassage) - Blanc ») and in order detail (« Couleur : Blanc »).
- **Persistent custom colors**: users can add frequently used clothing colors to a permanent list (Supabase-backed) so they don't need re-entry per order.

## Brand personality & voice

- French-language interface; practical, professional tone in UI copy and empty states.

## Visual design & UX direction

- Tarifs tab is a **price matrix**: articles as rows (sticky left column on horizontal scroll), prestations as columns.
- Inline cell editing: click cell to enter price; Enter validates (create/update), Escape cancels; clearing a cell and validating deletes the price.
- Visual cues: defined prices with light green background, empty cells gray with dash; legend above table. Search filters articles by name.
- Empty states offer a button opening the corresponding creation form (custom event listener).
- Article form: name + photo, then « Prix par prestation (MAD) » block with one labeled input per prestation; empty fields ignored; submit disabled until ≥1 price.
- Export menu: « Exporter » opens small CSV/PDF menu, closes on outside click/Escape, disabled when no data. CSV: immediate Excel-compatible download, French number formatting. PDF: print-optimized view via browser "Save as PDF", auto landscape if >6 prestations, popup-blocked message if needed.
- **Order page article selection is a clickable photo grid** per order line: article thumbnails, click to select; selected shows green highlight with checkmark; article name above the line. Fallback clothing icon when no photo. Responsive: ~3 thumbnails mobile → up to 6 on large screens; hover lift + photo zoom.
- **Color palette per order line** (below the article grid, left side; prestation list on the right): 16 standard pressing colors as **square swatches, 2 rows × 8**. Click to select (green border + checkmark), click again to deselect; color name displayed below. Optional choice. On large screens palette sits under the article list.
- **Custom colors** appear as swatches (square tint + name) below the standard grid; same select/deselect behavior; an **×** on each swatch removes it from the persistent list immediately. Adding a color with an existing name updates its tint instead of duplicating.
- Buttons component supports a `sm` size variant.

## Decisions, constraints & rationale

- Prices stored as article+prestation pairs in Supabase; matrix and forms are presentational/input layers over the same data.
- Custom colors persisted in a **dedicated Supabase table**; data layer has read/save/delete functions; palette loads them and saves adds/deletes.
- Order line color persisted via a Supabase column (schema migration added).
- User prefers **visual/grid or per-item patterns over dropdown-based selection** (Tarifs matrix, article form, article grid, color palette) and **square** color swatch shape.
- Modal-based article picker on the order page was removed as redundant once the inline grid was added.
- Exports implemented without new dependencies (per `.bolt/prompt` global instructions); PDF relies on browser print.
- Color is echoed in ticket and order detail so the choice is visible everywhere in the flow.
- Custom colors are additive alongside the 16 standard ones (standard grid always shown).

## Open questions & assumptions

- **Article editing (existing articles + prices) does not exist yet** — proposed to the user; pending confirmation.
- Forms/order page communicate via custom event listeners — naming/flow to confirm if extended.
- Assumed no bulk-edit or copy-column need yet.
- PDF via print depends on user/browser cooperation; a real PDF library may be needed for finer control.
- Users should add article photos for the selection grid to render optimally; fallback icon behavior untested against real catalog.
- Assumed color selection remains optional (no enforcement) — not explicitly confirmed.
- Assumed custom colors are shared across the app (global list, not per-user/per-location) — not explicitly confirmed.