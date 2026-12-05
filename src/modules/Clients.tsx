import { useEffect, useState } from 'react';
import { Users, Plus, Search, Phone, Mail, MapPin, X } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
  EmptyState,
  Badge,
} from '@/components/ui';
import {
  fetchClients,
  searchClients,
  createClient,
  fetchCommandesByClient,
} from '@/lib/api';
import { Client, Commande } from '@/lib/types';
import { formatMAD, formatDateTime, statutLabel, statutColor, isEnRetard } from '@/lib/format';

export function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Client | null>(null);

  async function load() {
    setLoading(true);
    try {
      const data = search.trim()
        ? await searchClients(search.trim())
        : await fetchClients();
      setClients(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Clients</h1>
          <p className="text-sm text-slate-500 mt-1">
            Gérez vos fiches clients et consultez leur historique
          </p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> Nouveau client
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom ou téléphone..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {loading ? (
        <Spinner />
      ) : clients.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="w-12 h-12" />}
            title="Aucun client"
            message="Créez votre premier client pour commencer à enregistrer des dépôts."
            action={
              <Button onClick={() => setShowForm(true)}>
                <Plus className="w-4 h-4" /> Créer un client
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((c) => (
            <Card
              key={c.id}
              className="p-4 hover:shadow-md transition-shadow cursor-pointer"
            >
              <button
                onClick={() => setSelected(c)}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">
                      {c.nom}
                    </div>
                    <Badge
                      className={`mt-1 ${
                        c.type === 'professionnel'
                          ? 'bg-violet-50 text-violet-700 ring-violet-200'
                          : 'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {c.type === 'professionnel' ? 'Professionnel' : 'Particulier'}
                    </Badge>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-slate-500">
                  {c.telephone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5" /> {c.telephone}
                    </div>
                  )}
                  {c.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5" /> <span className="truncate">{c.email}</span>
                    </div>
                  )}
                  {c.adresse && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5" /> <span className="truncate">{c.adresse}</span>
                    </div>
                  )}
                </div>
              </button>
            </Card>
          ))}
        </div>
      )}

      {showForm && (
        <ClientForm
          onClose={() => setShowForm(false)}
          onCreated={(c) => {
            setShowForm(false);
            setSelected(c);
          }}
        />
      )}

      {selected && (
        <ClientDetail
          client={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function ClientForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (c: Client) => void;
}) {
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [adresse, setAdresse] = useState('');
  const [type, setType] = useState<'particulier' | 'professionnel'>('particulier');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nom.trim()) {
      setError('Le nom est obligatoire');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const c = await createClient({
        nom: nom.trim(),
        telephone: telephone.trim() || null,
        email: email.trim() || null,
        adresse: adresse.trim() || null,
        type,
        notes: notes.trim() || null,
      });
      onCreated(c);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Nouveau client">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Nom *"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder="Ex : Dupont Jean"
          autoFocus
        />
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Téléphone"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            placeholder="+225 ..."
          />
          <Input
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="client@email.com"
          />
        </div>
        <Input
          label="Adresse"
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          placeholder="Rue, ville..."
        />
        <Select
          label="Type de client"
          value={type}
          onChange={(e) => setType(e.target.value as any)}
        >
          <option value="particulier">Particulier</option>
          <option value="professionnel">Professionnel (entreprise, hôtel...)</option>
        </Select>
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Informations complémentaires..."
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Enregistrement...' : 'Créer le client'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ClientDetail({ client, onClose }: { client: Client; onClose: () => void }) {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const cs = await fetchCommandesByClient(client.id);
        setCommandes(cs);
      } finally {
        setLoading(false);
      }
    })();
  }, [client.id]);

  const totalDepense = commandes.reduce((s, c) => s + Number(c.montant_total), 0);
  const totalImpayes = commandes
    .filter((c) => !['retire', 'annule'].includes(c.statut))
    .reduce((s, c) => s + (Number(c.montant_total) - Number(c.montant_paye)), 0);

  return (
    <Modal open onClose={onClose} title={client.nom || 'Client de passage'} size="lg">
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Phone className="w-4 h-4 text-slate-400" />
            {client.telephone || '—'}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Mail className="w-4 h-4 text-slate-400" />
            {client.email || '—'}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
            <MapPin className="w-4 h-4 text-slate-400" />
            {client.adresse || '—'}
          </div>
        </div>

        {client.notes && (
          <div className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3">
            {client.notes}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-teal-50 rounded-xl p-3 text-center">
            <div className="text-xs text-teal-600 font-medium">Total dépensé</div>
            <div className="text-sm font-bold text-teal-700 mt-1">
              {formatMAD(totalDepense)}
            </div>
          </div>
          <div className="bg-rose-50 rounded-xl p-3 text-center">
            <div className="text-xs text-rose-600 font-medium">Impayés</div>
            <div className="text-sm font-bold text-rose-700 mt-1">
              {formatMAD(totalImpayes)}
            </div>
          </div>
          <div className="bg-slate-100 rounded-xl p-3 text-center">
            <div className="text-xs text-slate-500 font-medium">Commandes</div>
            <div className="text-sm font-bold text-slate-700 mt-1">
              {commandes.length}
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-slate-800 mb-3">Historique des commandes</h3>
          {loading ? (
            <Spinner />
          ) : commandes.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              Aucune commande pour ce client
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {commandes.map((c) => {
                const reste = Number(c.montant_total) - Number(c.montant_paye);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-700">
                          {c.numero}
                        </span>
                        <Badge className={statutColor(c.statut)}>
                          {statutLabel(c.statut)}
                        </Badge>
                        {isEnRetard(c.date_retrait_prevue, c.statut) && (
                          <Badge className="bg-rose-50 text-rose-700 ring-rose-200">
                            En retard
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Dépôt : {formatDateTime(c.date_depot)} ·{' '}
                        {c.lignes?.length || 0} article(s)
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold text-slate-700">
                        {formatMAD(c.montant_total)}
                      </div>
                      {reste > 0 && (
                        <div className="text-xs text-rose-600">
                          Reste {formatMAD(reste)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
