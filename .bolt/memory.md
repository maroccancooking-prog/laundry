# Project memory

## Product intent & audience

- App manages a catalog of **articles** and **prestations** (services) with **prices per article×prestation combination**, backed by Supabase.
- Admin-facing management UI in tabs: « Articles », « Prestations », « Tarifs & catalogue » (French UI).
- Tarifs page supports exporting the price matrix as **CSV or PDF** from the page header.
- Article creation uses a **matrix-style price input**: one price field per prestation; all filled prices saved in one go.
- **Order/deposit creation page** (« Nouveau dépôt ») with a section « 2. Articles & prestations » where each order line pairs an article with a prestation; price auto-updates from the selected combination.
- Order lines capture **colors** per article; colors show on the printed ticket and in order detail (« Couleur : Blanc »).
- **Persistent custom colors**: users can add frequently used clothing colors to a permanent list (Supabase-backed).
- **Multi-color selection tied to quantity**: an order line with quantity N (e.g. 3 chemises) allows selecting up to N different colors (e.g. « 2/3 couleurs : Blanc, Bleu »); ticket/detail list colors comma-separated.

## Brand personality & voice

- French-language interface; practical, professional tone in UI copy and empty states.

## Visual design & UX direction

- Tarifs tab is a **price matrix**: articles as rows (sticky left column on horizontal scroll), prestations as columns.
- Inline cell editing: click cell to enter price; Enter validates, Escape cancels; clearing a cell deletes the price. Defined prices = light green background, empty = gray with dash; legend + search above.
- Empty states offer a button opening the corresponding creation form (custom event listener).
- Export menu: « Exporter » opens CSV/PDF menu, closes on outside click/Escape, disabled when no data. CSV: Excel-compatible, French number formatting. PDF: print view via browser "Save as PDF", auto landscape if >6 prestations.
- **Article selection is a clickable photo grid** per order line: green highlight + checkmark on selection, fallback clothing icon, responsive ~3 thumbnails mobile → 6 large screens, hover lift + zoom.
- **Color palette per order line**: 16 standard pressing colors as **square swatches, 2 rows × 8**, below the article grid; prestation list on the right. Now supports **multi-selection up to the line quantity**; at max, remaining swatches are grayed/disabled; lowering quantity trims the selection. Counter like « 2/3 couleurs : Blanc, Bleu » shown below.
- Custom colors appear as swatches below the standard grid; same behavior; an **×** removes from persistent list. Adding an existing name updates its tint.
- Buttons component supports a `sm` size variant.

## Decisions, constraints & rationale

- Prices stored as article+prestation pairs in Supabase; matrix and forms are presentational/input layers over the same data.
- **Seed prices set at user request**: repassage 5 / lavage 10 for Chemise, Jupe, Pantalon, T-shirt; Costume 2 pièces 10/20; Manteau 6/15; Robe 6/15; Couverture lavage 25. Pre-existing conflicting prices (Chemise repassage 8, Pantalon repassage 10, Couverture lavage 40) were overwritten to match; other prestations keep existing prices.
- Multi-color selection capped at line quantity; ticket and order detail display comma-separated colors so all choices remain visible.
- Custom colors persisted in a **dedicated Supabase table**; line colors persisted via a Supabase column (migration added).
- User prefers **visual/grid or per-item patterns over dropdowns** and **square** color swatches.
- Modal-based article picker removed as redundant once the inline grid was added.
- Exports implemented without new dependencies (per `.bolt/prompt` global instructions); PDF relies on browser print.
- Custom colors are additive alongside the 16 standard ones.

## Open questions & assumptions

- **Article editing (existing articles + prices) does not exist yet** — proposed; pending confirmation.
- Multi-color behavior assumed to apply per line (not across lines); per-article color assignment (which color goes to which physical item) is not distinguished.
- Behavior when no quantity >1 set or quantity changes mid-selection assumed handled by auto-trim — not explicitly validated with user.
- Forms/order page communicate via custom event listeners — naming/flow to confirm if extended.
- PDF via print depends on user/browser cooperation; a real PDF library may be needed for finer control.
- Users should add article photos for the selection grid; fallback icon behavior untested against real catalog.
- Color selection remains optional (no enforcement) — not explicitly confirmed.
- Custom colors assumed global (not per-user/per-location) — not confirmed.