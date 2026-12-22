import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  formatDateFr,
  libelleStatut,
  type HistoriqueEtudiantItem,
  type StatEtudiant,
} from '../models/types';

interface StudentDetailDrawerProps {
  stat: StatEtudiant | null;
  onClose: () => void;
  loadHistorique: (etudiantId: number) => Promise<HistoriqueEtudiantItem[]>;
}

export function StudentDetailDrawer({
  stat,
  onClose,
  loadHistorique,
}: StudentDetailDrawerProps) {
  const [historique, setHistorique] = useState<HistoriqueEtudiantItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!stat) return;
    let active = true;
    setLoading(true);
    loadHistorique(stat.etudiant.id)
      .then((items) => {
        if (active) setHistorique(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stat, loadHistorique]);

  if (!stat) return null;

  const statusColor =
    stat.statut === 'assidu'
      ? 'text-emerald-700'
      : stat.statut === 'surveiller'
        ? 'text-amber-700'
        : stat.statut === 'critique'
          ? 'text-red-700'
          : 'text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-drawer-title"
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 id="student-drawer-title" className="text-lg font-semibold text-slate-900">
              {stat.etudiant.prenom} {stat.etudiant.nom}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-mono">{stat.etudiant.matricule}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{stat.etudiant.groupe}</span>
              {stat.etudiant.email && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{stat.etudiant.email}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Fermer la fiche"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-3 gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs text-slate-500">Taux de présence</p>
              <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${statusColor}`}>
                {stat.tauxPresence.toFixed(1)}%
              </p>
              <p className={`mt-0.5 text-xs font-medium ${statusColor}`}>
                {libelleStatut(stat.statut)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Présences</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {stat.nbPresents}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">sur {stat.totalSeances} séances</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Absences</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {stat.nbAbsents}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">enregistrées</p>
            </div>
          </div>

          <div className="border-b border-slate-200 py-4">
            <p className="text-xs font-medium text-slate-700">Détail du calcul (règle métier)</p>
            <p className="mt-1.5 font-mono text-xs text-slate-600 tabular-nums">
              {stat.totalSeances > 0
                ? `(${stat.nbPresents} ÷ ${stat.totalSeances}) × 100 = ${stat.tauxPresence.toFixed(1)}%`
                : 'Aucune séance appelée : taux fixé à 0.0%'}
            </p>
          </div>

          <div className="pt-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Historique des séances
            </h3>

            {loading ? (
              <p className="py-6 text-sm text-slate-500">Chargement depuis SQLite...</p>
            ) : historique.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">Aucune séance enregistrée.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {historique.map((item) => {
                  const label =
                    item.present === null
                      ? 'Non appelé'
                      : item.present
                        ? 'Présent'
                        : 'Absent';
                  const color =
                    item.present === null
                      ? 'text-slate-400'
                      : item.present
                        ? 'text-emerald-700'
                        : 'text-red-700';

                  return (
                    <div key={item.seance.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{item.seance.titre}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.seance.matiere} · {formatDateFr(item.seance.dateSeance)} ·{' '}
                          {item.seance.heureDebut}–{item.seance.heureFin}
                        </p>
                        {item.remarque && (
                          <p className="mt-1 text-xs text-slate-600">Remarque : {item.remarque}</p>
                        )}
                      </div>
                      <span className={`shrink-0 text-xs font-semibold ${color}`}>{label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
