import { Article, Prestation, Tarif } from '@/lib/types';

export interface MatrixData {
  headers: string[];
  rows: string[][];
}

export function buildTarifsMatrix(
  articles: Article[],
  prestations: Prestation[],
  tarifs: Tarif[]
): MatrixData {
  const prixMap = new Map<string, number>();
  for (const t of tarifs) prixMap.set(`${t.article_id}|${t.prestation_id}`, t.prix);

  const headers = ['Article', ...prestations.map((p) => p.nom)];
  const rows = articles.map((a) => [
    a.nom,
    ...prestations.map((p) => {
      const prix = prixMap.get(`${a.id}|${p.id}`);
      return prix != null ? prix.toFixed(2).replace('.', ',') : '';
    }),
  ]);
  return { headers, rows };
}

function escapeCsvField(value: string): string {
  if (/[;"\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function downloadFile(content: string, mime: string, filename: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function dateSuffix(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportTarifsCsv(articles: Article[], prestations: Prestation[], tarifs: Tarif[]) {
  const { headers, rows } = buildTarifsMatrix(articles, prestations, tarifs);
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvField).join(';'));
  downloadFile('\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8', `tarifs-${dateSuffix()}.csv`);
}

export function exportTarifsPdf(articles: Article[], prestations: Prestation[], tarifs: Tarif[]) {
  const { headers, rows } = buildTarifsMatrix(articles, prestations, tarifs);

  const th = headers
    .map(
      (h, i) =>
        `<th style="${i === 0 ? 'text-align:left;' : 'text-align:center;'}padding:8px 10px;background:#0f766e;color:#ffffff;font-size:11px;letter-spacing:0.05em;text-transform:uppercase;">${h}</th>`
    )
    .join('');

  const trs = rows
    .map((row) => {
      const cells = row
        .map((cell, i) => {
          if (i === 0) {
            return `<td style="padding:7px 10px;font-weight:600;color:#1e293b;border-bottom:1px solid #e2e8f0;white-space:nowrap;">${cell}</td>`;
          }
          if (cell === '') {
            return `<td style="padding:7px 10px;text-align:center;color:#94a3b8;border-bottom:1px solid #e2e8f0;">—</td>`;
          }
          return `<td style="padding:7px 10px;text-align:center;color:#0f766e;font-weight:600;border-bottom:1px solid #e2e8f0;">${cell} MAD</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  const win = window.open('', '_blank', 'width=900,height=650');
  if (!win) {
    alert("Le navigateur a bloqué la fenêtre d'impression. Autorisez les popups pour exporter en PDF.");
    return;
  }
  win.document.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Grille tarifaire</title>
  <style>
    @page { size: A4 ${prestations.length > 6 ? 'landscape' : 'portrait'}; margin: 14mm; }
    body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #0f172a; margin: 0; }
    header { margin-bottom: 18px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    p { margin: 0; font-size: 12px; color: #64748b; }
    table { border-collapse: collapse; width: 100%; font-size: 12px; }
    thead th { position: static; }
    tfoot { margin-top: 14px; font-size: 10px; color: #94a3b8; }
  </style>
</head>
<body>
  <header>
    <h1>Grille tarifaire — Tarifs &amp; catalogue</h1>
    <p>Exportée le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · ${articles.length} articles × ${prestations.length} prestations</p>
  </header>
  <table>
    <thead><tr>${th}</tr></thead>
    <tbody>${trs}</tbody>
  </table>
</body>
</html>`);
  win.document.close();
  win.focus();
  win.print();
}
