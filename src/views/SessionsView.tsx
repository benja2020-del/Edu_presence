import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatDateFr, type Seance, type StatSeance } from '../models/types';

interface SessionsViewProps {
  statsSeances: StatSeance[];
  matieres: string[];
  onAddSession: () => void;
  onEditSession: (seance: Seance) => void;
  onDeleteSession: (seance: Seance) => void;
  onOpenAppel: (seanceId: number) => void;
}

export function SessionsView({
  statsSeances,
  matieres,
  onAddSession,
  onEditSession,
  onDeleteSession,
  onOpenAppel,
}: SessionsViewProps) {
  const [matiereFilter, setMatiereFilter] = useState('TOUTES');
  const [stateFilter, setStateFilter] = useState<'TOUTES' | 'APPELEE' | 'ATTENTE'>('TOUTES');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return [...statsSeances]
      .sort((a, b) =>
        `${b.seance.dateSeance} ${b.seance.heureDebut}`.localeCompare(
          `${a.seance.dateSeance} ${a.seance.heureDebut}`
        )
      )
      .filter((s) => {
        if (matiereFilter !== 'TOUTES' && s.seance.matiere !== matiereFilter) return false;
        if (stateFilter === 'APPELEE' && !s.seance.appelEffectue) return false;
        if (stateFilter === 'ATTENTE' && s.seance.appelEffectue) return false;
        return true;
      });
  }, [statsSeances, matiereFilter, stateFilter]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filtrer par matière"
              value={matiereFilter}
              onChange={(e) => setMatiereFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="TOUTES">Toutes les matières</option>
              {matieres.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
              {(
                [
                  ['TOUTES', 'Toutes'],
                  ['APPELEE', 'Appel effectué'],
                  ['ATTENTE', 'En attente'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStateFilter(key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    stateFilter === key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onAddSession}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Nouvelle séance
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Date &amp; horaire</th>
                <th className="px-5 py-3">Séance</th>
                <th className="px-5 py-3">Salle</th>
                <th className="px-5 py-3 text-right">Présents</th>
                <th className="px-5 py-3 text-right">Taux</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.seance.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {formatDateFr(s.seance.dateSeance)}
                    </p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {s.seance.heureDebut}–{s.seance.heureFin}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{s.seance.titre}</p>
                    <p className="text-xs text-slate-500">
                      {s.seance.matiere} ·{' '}
                      <span className={s.seance.appelEffectue ? 'text-emerald-700' : 'text-amber-700'}>
                        {s.seance.appelEffectue ? 'Appel effectué' : 'En attente'}
                      </span>
                    </p>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {s.seance.salle || '—'}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {s.seance.appelEffectue ? `${s.nbPresents} / ${s.nbEnregistres}` : '—'}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                    {s.seance.appelEffectue ? (
                      <span
                        className={
                          s.tauxPresence >= 85
                            ? 'text-emerald-700'
                            : s.tauxPresence >= 75
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }
                      >
                        {s.tauxPresence.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {confirmDeleteId === s.seance.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSession(s.seance);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenAppel(s.seance.id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] whitespace-nowrap"
                        >
                          {s.seance.appelEffectue ? 'Modifier l’appel' : 'Faire l’appel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditSession(s.seance)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label={`Modifier ${s.seance.titre}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(s.seance.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Supprimer ${s.seance.titre}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    Aucune séance trouvée.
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
