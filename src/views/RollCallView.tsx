import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Save, Search, X } from 'lucide-react';
import {
  calculerTauxPresence,
  formatDateFr,
  type Etudiant,
  type Presence,
  type Seance,
} from '../models/types';

interface RollCallViewProps {
  etudiants: Etudiant[];
  seances: Seance[];
  presences: Presence[];
  groupes: string[];
  selectedSeanceId: number | null;
  onSelectSeance: (id: number) => void;
  onSaveAppel: (
    seanceId: number,
    records: Array<{ etudiantId: number; present: boolean; remarque: string }>
  ) => Promise<void>;
  onOpenNewSession: () => void;
}

interface DraftState {
  present: boolean;
  remarque: string;
}

export function RollCallView({
  etudiants,
  seances,
  presences,
  groupes,
  selectedSeanceId,
  onSelectSeance,
  onSaveAppel,
  onOpenNewSession,
}: RollCallViewProps) {
  const [draft, setDraft] = useState<Record<number, DraftState>>({});
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('TOUS');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const selectedSeance = useMemo(
    () => seances.find((s) => s.id === selectedSeanceId) ?? null,
    [seances, selectedSeanceId]
  );

  useEffect(() => {
    if (!selectedSeanceId) return;
    const map: Record<number, DraftState> = {};
    for (const e of etudiants) {
      const existing = presences.find(
        (p) => p.seanceId === selectedSeanceId && p.etudiantId === e.id
      );
      map[e.id] = {
        present: existing ? existing.present : true,
        remarque: existing ? existing.remarque : '',
      };
    }
    setDraft(map);
    setDirty(false);
  }, [selectedSeanceId, etudiants, presences]);

  const filteredEtudiants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return etudiants.filter((e) => {
      if (groupFilter !== 'TOUS' && e.groupe !== groupFilter) return false;
      if (!q) return true;
      return (
        e.nom.toLowerCase().includes(q) ||
        e.prenom.toLowerCase().includes(q) ||
        e.matricule.toLowerCase().includes(q)
      );
    });
  }, [etudiants, groupFilter, search]);

  const summary = useMemo(() => {
    let presents = 0;
    for (const e of etudiants) {
      if (draft[e.id]?.present ?? true) presents += 1;
    }
    const total = etudiants.length;
    return {
      presents,
      absents: total - presents,
      total,
      taux: calculerTauxPresence(presents, total),
    };
  }, [draft, etudiants]);

  const setPresence = (etudiantId: number, present: boolean) => {
    setDraft((prev) => ({
      ...prev,
      [etudiantId]: {
        present,
        remarque: prev[etudiantId]?.remarque ?? '',
      },
    }));
    setDirty(true);
  };

  const setRemarque = (etudiantId: number, remarque: string) => {
    setDraft((prev) => ({
      ...prev,
      [etudiantId]: {
        present: prev[etudiantId]?.present ?? true,
        remarque,
      },
    }));
    setDirty(true);
  };

  const markAll = (present: boolean) => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const e of filteredEtudiants) {
        next[e.id] = {
          present,
          remarque: prev[e.id]?.remarque ?? '',
        };
      }
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    if (!selectedSeanceId) return;
    setSaving(true);
    try {
      const records = etudiants.map((e) => ({
        etudiantId: e.id,
        present: draft[e.id]?.present ?? true,
        remarque: draft[e.id]?.remarque ?? '',
      }));
      await onSaveAppel(selectedSeanceId, records);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  if (seances.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">Aucune séance disponible</h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Créez une première séance de cours pour effectuer l’appel des présences.
        </p>
        <button
          type="button"
          onClick={onOpenNewSession}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF]"
        >
          <Plus className="h-4 w-4" />
          Créer une séance
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Session selector & live stats */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1">
            <label htmlFor="select-seance" className="mb-1.5 block text-xs font-medium text-slate-700">
              Séance sélectionnée
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                id="select-seance"
                value={selectedSeanceId ?? ''}
                onChange={(e) => onSelectSeance(Number(e.target.value))}
                className="h-10 min-w-[260px] max-w-full flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              >
                {seances.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateFr(s.dateSeance)} · {s.matiere} — {s.titre}{' '}
                    {s.appelEffectue ? '(appel enregistré)' : '(à appeler)'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onOpenNewSession}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Nouvelle séance
              </button>
            </div>
            {selectedSeance && (
              <p className="mt-2 text-xs text-slate-500">
                {selectedSeance.matiere} · {formatDateFr(selectedSeance.dateSeance)} ·{' '}
                {selectedSeance.heureDebut}–{selectedSeance.heureFin}
                {selectedSeance.salle ? ` · ${selectedSeance.salle}` : ''}
                {' · '}
                {selectedSeance.appelEffectue ? 'Appel déjà saisi' : 'Appel en attente'}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-6 border-t border-slate-100 pt-4 lg:border-t-0 lg:pt-0">
            <div>
              <p className="text-xs text-slate-500">Présents</p>
              <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums">
                {summary.presents}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Absents</p>
              <p className="font-mono text-xl font-semibold text-red-700 tabular-nums">
                {summary.absents}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Taux séance</p>
              <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {summary.taux.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${summary.taux}%`,
              backgroundColor:
                summary.taux >= 85 ? '#15803D' : summary.taux >= 75 ? '#D97706' : '#B91C1C',
            }}
          />
        </div>
      </section>

      {/* Roll call table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un étudiant..."
                className="h-9 w-56 rounded-lg border border-slate-200 pl-9 pr-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setGroupFilter('TOUS')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  groupFilter === 'TOUS'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tous
              </button>
              {groupes.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    groupFilter === g
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => markAll(true)}
              className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
            >
              Tout présent
            </button>
            <button
              type="button"
              onClick={() => markAll(false)}
              className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
            >
              Tout absent
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Enregistrement...' : dirty ? 'Enregistrer l’appel*' : 'Enregistrer l’appel'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Matricule</th>
                <th className="px-5 py-3">Étudiant</th>
                <th className="px-5 py-3">Groupe</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3">Remarque (optionnel)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEtudiants.map((e) => {
                const state = draft[e.id] ?? { present: true, remarque: '' };
                return (
                  <tr
                    key={e.id}
                    className={`transition-colors ${
                      state.present ? 'hover:bg-slate-50/70' : 'bg-red-50/30 hover:bg-red-50/50'
                    }`}
                  >
                    <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {e.matricule}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {e.nom} {e.prenom}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{e.groupe}</td>
                    <td className="px-5 py-3">
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                        <button
                          type="button"
                          onClick={() => setPresence(e.id, true)}
                          className={`inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            state.present
                              ? 'bg-[#15803D] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Présent
                        </button>
                        <button
                          type="button"
                          onClick={() => setPresence(e.id, false)}
                          className={`inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            !state.present
                              ? 'bg-[#B91C1C] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                          Absent
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="text"
                        value={state.remarque}
                        onChange={(ev) => setRemarque(e.id, ev.target.value)}
                        placeholder={state.present ? 'Ex. Retard 10 min' : 'Ex. Justificatif reçu'}
                        className="h-8 w-full max-w-[240px] rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                      />
                    </td>
                  </tr>
                );
              })}
              {filteredEtudiants.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                    Aucun étudiant ne correspond à la recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
