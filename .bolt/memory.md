# Project memory

## Product intent & audience

- App manages a catalog of **articles** and **prestations** (services) with **prices per article×prestation combination**, backed by Supabase.
- Admin-facing management UI in tabs: « Articles », « Prestations », « Tarifs & catalogue » (French UI).
- Tarifs page supports exporting the price matrix as **CSV or PDF** from the page header.
- Article creation uses a **matrix-style price input**: one price field per prestation; all filled prices saved in one go.
- **Order/deposit creation page** (« Nouveau dépôt ») with a section « 2. Articles & prestations » where each order line pairs an article with a prestation; price auto-updates from the selected combination.
- Order lines capture **colors** per article; colors show on the printed ticket and in order detail (« Couleur : Blanc »).
- **Persistent custom colors**: users can add frequently used clothing colors to a permanent list (Supabase-backed).
- **Multi-color selection tied to quantity**: an order line with quantity N allows selecting up to N different colors (e.g. « 2/3 couleurs : Blanc, Bleu »); ticket/detail list colors comma-separated.
- Catalog includes Moroccan/North-African garments (Jalaba femme/homme, Kaftan, Jabadore, Dara3iya homme, Labssa 2 pièces) alongside standard items (Chemise, Costume, Manteau, Jacket doudoune, Foulard…).

## Brand personality & voice

- French-language interface; practical, professional tone in UI copy and empty states.

## Visual design & UX direction

- Tarifs tab is a **price matrix**: articles as rows (sticky left column on horizontal scroll), prestations as columns.
- Inline cell editing: click cell to enter price; Enter validates, Escape cancels; clearing a cell deletes the price. Defined prices = light green background, empty = gray with dash; legend + search above.
- Empty states offer a button opening the corresponding creation form (custom event listener).
- Export menu: « Exporter » opens CSV/PDF menu, closes on outside click/Escape, disabled when no data. CSV: Excel-compatible, French number formatting. PDF: print view via browser "Save as PDF", auto landscape if >6 prestations.
- **Article selection is a clickable photo grid** per order line: green highlight + checkmark, fallback clothing icon, responsive ~3 thumbnails mobile → 6 large screens, hover lift + zoom.
- **Color palette per order line**: 16 standard colors as **square swatches, 2 rows × 8**; multi-selection capped at line quantity, excess swatches disabled, auto-trim on quantity decrease; counter « 2/3 couleurs : Blanc, Bleu » below.
- Custom colors as swatches below the standard grid; **×** removes from persistent list; adding an existing name updates its tint.
- Buttons component supports a `sm` size variant.

## Decisions, constraints & rationale

- Prices stored as article+prestation pairs in Supabase; matrix and forms are presentational/input layers over the same data.
- **Seeded catalog prices** (user-requested / indicative): original seeds — repassage 5 / lavage 10 for Chemise, Jupe, Pantalon, T-shirt; Costume 2 pièces 10/20; Manteau 6/15; Robe 6/15; Couverture lavage 25. Later added 8 articles with photos via migration — Jalaba femme, Jalaba homme, Dara3iya homme: Lavage 15 / Repassage 8 / Sec 30; Kaftan: Sec 60 / Repassage 15; Jabadore: Lavage 20 / Sec 50; Jacket doudoune: Lavage 25 / Sec 40; Foulard: Lavage 5 / Repassage 3; Labssa 2 pièces: Lavage 20 / Repassage 10 / Sec 40. Users can adjust in the matrix.
- New articles added **purely via DB migration** — no code change needed; matrix and photo grid read from Supabase.
- Multi-color selection capped at line quantity; ticket and detail show comma-separated colors.
- Custom colors persisted in a **dedicated Supabase table**; line colors via a Supabase column (migration added).
- User prefers **visual/grid or per-item patterns over dropdowns** and **square** color swatches.
- Modal-based article picker removed as redundant once the inline grid was added.
- Exports implemented without new dependencies (per `.bolt/prompt`); PDF relies on browser print.
- Custom colors are additive alongside the 16 standard ones.

## Open questions & assumptions

- **Article editing (existing articles + prices) does not exist yet** — proposed; pending confirmation.
- Multi-color behavior applies per line; per-article color assignment (which color maps to which physical item) is not distinguished.
- Auto-trim on quantity change assumed handled — not explicitly validated with user.
- Forms/order page communicate via custom event listeners — naming/flow to confirm if extended.
- PDF via print depends on browser; a real PDF library may be needed for finer control.
- Seeded prices for the 8 new articles are indicative; user may adjust.
- Foulard has no Nettoyage à sec price — omission intentional or oversight unconfirmed.
- Color selection remains optional (no enforcement) — not explicitly confirmed.
- Custom colors assumed global (not per-user/per-location) — not confirmed.