import { Client, Commande } from '@/lib/types';
import { formatMAD, formatDateTime, modePaiementLabel, statutLabel } from '@/lib/format';

export function Ticket({
  commande,
  client,
}: {
  commande: Commande;
  client?: Client | null;
}) {
  const reste = Number(commande.montant_total) - Number(commande.montant_paye) - Number(commande.remise || 0);
  const c = client || commande.client;
  const trackingUrl = `${window.location.origin}/suivi?commande=${encodeURIComponent(commande.id)}`;
  const qrCodeUrl = `https://quickchart.io/qr?size=160&text=${encodeURIComponent(trackingUrl)}`;

  return (
    <div className="ticket-print bg-white text-black font-mono text-xs w-[80mm] mx-auto p-4 print:shadow-none">
      <div className="text-center mb-3">
        <img
          src="/images/IMG_2494.png"
          alt="Logo Pressing Elegance"
          className="w-20 h-14 object-contain mx-auto"
        />
        <div className="font-bold text-base text-blue-700">PRESSING ELEGANCE</div>
        <div className="text-[10px]">Votre pressing de confiance</div>
        <div className="border-t border-dashed border-black my-2" />
      </div>

      <div className="space-y-1 mb-3">
        <div className="flex justify-between">
          <span>N° commande</span>
          <span className="font-bold">{commande.numero}</span>
        </div>
        <div className="flex justify-between">
          <span>Date dépôt</span>
          <span>{formatDateTime(commande.date_depot)}</span>
        </div>
        <div className="flex justify-between">
          <span>Retrait prévu</span>
          <span>{formatDateTime(commande.date_retrait_prevue)}</span>
        </div>
        {commande.urgence && (
          <div className="font-bold text-center bg-black text-white py-0.5 my-1">URGENT</div>
        )}
      </div>

      <div className="border-t border-dashed border-black my-2" />

      <div className="mb-2">
        <div className="font-bold">Client</div>
        <div>{c?.nom || 'Client de passage'}</div>
        <div>{c?.telephone || ''}</div>
        {c?.numero_recu && (
          <div className="font-bold">Reçu n° {c.numero_recu}</div>
        )}
      </div>

      <div className="border-t border-dashed border-black my-2" />

      <div className="space-y-1 mb-2">
        {(commande.lignes || []).map((l, i) => (
          <div key={i}>
            <div className="flex justify-between">
              <span className="truncate pr-2">
                {l.quantite}x {l.article?.nom}
                {l.article_option_nom ? ` (${l.article_option_nom})` : ''} ({l.prestation?.nom})
                {l.couleur ? ` - ${l.couleur}` : ''}
              </span>
              <span>{formatMAD(l.prix_unitaire * l.quantite)}</span>
            </div>
            {l.reserves && (
              <div className="text-[10px] italic pl-2">Réserves: {l.reserves}</div>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-dashed border-black my-2" />

      <div className="space-y-1">
        <div className="flex justify-between">
          <span>Sous-total</span>
          <span>{formatMAD(Number(commande.montant_total) + Number(commande.remise || 0))}</span>
        </div>
        {Number(commande.remise) > 0 && (
          <div className="flex justify-between">
            <span>Remise</span>
            <span>-{formatMAD(commande.remise)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm">
          <span>TOTAL</span>
          <span>{formatMAD(commande.montant_total)}</span>
        </div>
        <div className="flex justify-between">
          <span>Payé</span>
          <span>{formatMAD(commande.montant_paye)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Reste à payer</span>
          <span>{formatMAD(Math.max(0, reste))}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-black my-2" />

      <div className="text-center text-[10px] mt-3">
        <div>Statut : {statutLabel(commande.statut)}</div>
        <div className="mt-2">Merci de votre confiance</div>
        <div>Conservez ce ticket pour le retrait</div>
      </div>

      <div className="text-center mt-3">
        <a href={trackingUrl} target="_blank" rel="noreferrer" className="inline-block">
          <img
            src={qrCodeUrl}
            alt="Scanner pour suivre la commande en ligne"
            className="w-28 h-28 object-contain mx-auto"
          />
        </a>
        <div className="text-[9px] mt-1">Scannez pour suivre votre commande</div>
        <div className="text-[9px] opacity-60 mt-1">{commande.numero}</div>
      </div>
    </div>
  );
}
