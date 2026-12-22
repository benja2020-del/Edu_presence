import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  libelleStatut,
  type Etudiant,
  type StatEtudiant,
  type StatutAssiduite,
} from '../models/types';

interface StudentsViewProps {
  statsEtudiants: StatEtudiant[];
  groupes: string[];
  onAddStudent: () => void;
  onEditStudent: (etudiant: Etudiant) => void;
  onDeleteStudent: (etudiant: Etudiant) => void;
  onSelectStudent: (stat: StatEtudiant) => void;
}

export function StudentsView({
  statsEtudiants,
  groupes,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onSelectStudent,
}: StudentsViewProps) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('TOUS');
  const [statusFilter, setStatusFilter] = useState<'TOUS' | StatutAssiduite>('TOUS');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return statsEtudiants.filter((s) => {
      if (groupFilter !== 'TOUS' && s.etudiant.groupe !== groupFilter) return false;
      if (statusFilter !== 'TOUS' && s.statut !== statusFilter) return false;
      if (!q) return true;
      return (
        s.etudiant.nom.toLowerCase().includes(q) ||
        s.etudiant.prenom.toLowerCase().includes(q) ||
        s.etudiant.matricule.toLowerCase().includes(q) ||
        s.etudiant.email.toLowerCase().includes(q)
      );
    });
  }, [statsEtudiants, groupFilter, statusFilter, search]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nom, matricule, e-mail..."
                className="h-9 w-60 rounded-lg border border-slate-200 pl-9 pr-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <select
              aria-label="Filtrer par groupe"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="TOUS">Tous les groupes</option>
              {groupes.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
              {(
                [
                  ['TOUS', 'Tous'],
                  ['assidu', 'Assidus'],
                  ['surveiller', 'À surveiller'],
                  ['critique', 'Critiques'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    statusFilter === key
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
            onClick={onAddStudent}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Ajouter un étudiant
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Matricule</th>
                <th className="px-5 py-3">Étudiant</th>
                <th className="px-5 py-3">Groupe</th>
                <th className="px-5 py-3 text-right">Présences</th>
                <th className="px-5 py-3 text-right">Taux</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => {
                const statutColor =
                  s.statut === 'assidu'
                    ? 'text-emerald-700'
                    : s.statut === 'surveiller'
                      ? 'text-amber-700'
                      : s.statut === 'critique'
                        ? 'text-red-700'
                        : 'text-slate-400';

                const barColor =
                  s.statut === 'assidu'
                    ? '#15803D'
                    : s.statut === 'surveiller'
                      ? '#D97706'
                      : '#B91C1C';

                return (
                  <tr key={s.etudiant.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {s.etudiant.matricule}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectStudent(s)}
                        className="text-left font-medium text-slate-900 hover:text-[#1D4ED8] hover:underline"
                      >
                        {s.etudiant.nom} {s.etudiant.prenom}
                      </button>
                      {s.etudiant.email && (
                        <p className="text-xs text-slate-500">{s.etudiant.email}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{s.etudiant.groupe}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {s.nbPresents} / {s.totalSeances}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2.5">
                        <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 sm:block">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${s.tauxPresence}%`, backgroundColor: barColor }}
                          />
                        </div>
                        <span className="w-12 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {s.tauxPresence.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className={`px-5 py-3 text-xs font-semibold ${statutColor}`}>
                      {libelleStatut(s.statut)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {confirmDeleteId === s.etudiant.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteStudent(s.etudiant);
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
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditStudent(s.etudiant)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            aria-label={`Modifier ${s.etudiant.prenom} ${s.etudiant.nom}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(s.etudiant.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                            aria-label={`Supprimer ${s.etudiant.prenom} ${s.etudiant.nom}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Aucun étudiant trouvé avec ces critères.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Cliquez sur un étudiant pour afficher le détail du calcul de son taux de présence et son historique.
        </div>
      </section>
    </div>
  );
}
