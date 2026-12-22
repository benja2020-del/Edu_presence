import { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import {
  calculerTauxPresence,
  determinerStatutAssiduite,
  libelleStatut,
  SEUIL_ASSIDU,
  SEUIL_CRITIQUE,
  type RuleTestCase,
  type StatEtudiant,
} from '../models/types';

interface RuleTestViewProps {
  ruleTestCases: RuleTestCase[];
  statsEtudiants: StatEtudiant[];
  onResetDemoData: () => Promise<void>;
}

export function RuleTestView({
  ruleTestCases,
  statsEtudiants,
  onResetDemoData,
}: RuleTestViewProps) {
  const [simPresents, setSimPresents] = useState(6);
  const [simTotal, setSimTotal] = useState(8);
  const [resetting, setResetting] = useState(false);

  const simTaux = calculerTauxPresence(simPresents, simTotal);
  const simStatut = determinerStatutAssiduite(simTaux, simTotal);
  const simColor =
    simStatut === 'assidu'
      ? 'text-emerald-700'
      : simStatut === 'surveiller'
        ? 'text-amber-700'
        : simStatut === 'critique'
          ? 'text-red-700'
          : 'text-slate-500';

  const totalPassed = ruleTestCases.filter((t) => t.reussi).length;

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetDemoData();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Interactive rule simulator */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Règle métier : calcul du taux de présence
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-600">
              taux = (nb_presents / total_seances_appelees) × 100 · arrondi à 1 décimale
            </p>
          </div>
          <p className="text-xs text-slate-500">
            Assidu ≥ {SEUIL_ASSIDU}% · À surveiller {SEUIL_CRITIQUE}–{SEUIL_ASSIDU - 1}% · Critique &lt; {SEUIL_CRITIQUE}%
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="sim-presents" className="font-medium text-slate-700">
                  Séances présentes simulées
                </label>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {simPresents}
                </span>
              </div>
              <input
                id="sim-presents"
                type="range"
                min={0}
                max={20}
                value={simPresents}
                onChange={(e) => setSimPresents(Number(e.target.value))}
                className="w-full accent-[#1D4ED8]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="sim-total" className="font-medium text-slate-700">
                  Nombre total de séances appelées
                </label>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {simTotal}
                </span>
              </div>
              <input
                id="sim-total"
                type="range"
                min={0}
                max={20}
                value={simTotal}
                onChange={(e) => setSimTotal(Number(e.target.value))}
                className="w-full accent-[#1D4ED8]"
              />
            </div>
            {simPresents > simTotal && simTotal > 0 && (
              <p className="text-xs text-amber-700">
                Cas limite testé : nb_presents ({simPresents}) dépasse total_seances ({simTotal}), la règle borne automatiquement à 100.0%.
              </p>
            )}
          </div>

          <div className="flex flex-col justify-center rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs text-slate-500">Résultat calculé</p>
            <p className={`mt-1 font-mono text-3xl font-semibold tabular-nums ${simColor}`}>
              {simTaux.toFixed(1)}%
            </p>
            <p className={`mt-1 text-xs font-semibold ${simColor}`}>
              Statut : {libelleStatut(simStatut)}
            </p>
          </div>
        </div>
      </section>

      {/* Automated unit test table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Suite de tests unitaires (règle métier)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Identique au fichier test/attendance_calculator_test.dart du projet Flutter
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
            {totalPassed} / {ruleTestCases.length} tests réussis
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Cas</th>
                <th className="px-5 py-3">Scénario</th>
                <th className="px-5 py-3 text-right">Entrée</th>
                <th className="px-5 py-3 text-right">Attendu</th>
                <th className="px-5 py-3 text-right">Obtenu</th>
                <th className="px-5 py-3 text-right">Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ruleTestCases.map((tc) => (
                <tr key={tc.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">{tc.id}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{tc.nom}</p>
                    <p className="text-xs text-slate-500">{tc.description}</p>
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {tc.nbPresents} / {tc.totalSeances}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {tc.tauxAttendu.toFixed(1)}% · {libelleStatut(tc.statutAttendu)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {tc.tauxObtenu.toFixed(1)}% · {libelleStatut(tc.statutObtenu)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {tc.reussi ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        OK
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                        <XCircle className="h-4 w-4" />
                        Échec
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Real SQLite data audit */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Vérification en direct sur la base SQLite
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Chaque taux ci-dessous est recalculé dynamiquement à partir des lignes enregistrées.
            </p>
          </div>
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleReset()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser les données de démo
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Étudiant</th>
                <th className="px-5 py-3">Formule appliquée</th>
                <th className="px-5 py-3 text-right">Taux calculé</th>
                <th className="px-5 py-3 text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {statsEtudiants.map((s) => {
                const recomputed = calculerTauxPresence(s.nbPresents, s.totalSeances);
                const statusColor =
                  s.statut === 'assidu'
                    ? 'text-emerald-700'
                    : s.statut === 'surveiller'
                      ? 'text-amber-700'
                      : s.statut === 'critique'
                        ? 'text-red-700'
                        : 'text-slate-400';
                return (
                  <tr key={s.etudiant.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5 font-medium text-slate-900">
                      {s.etudiant.prenom} {s.etudiant.nom}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-xs text-slate-600 tabular-nums">
                      {s.totalSeances > 0
                        ? `(${s.nbPresents} ÷ ${s.totalSeances}) × 100`
                        : 'totalSeances == 0 -> 0.0'}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {recomputed.toFixed(1)}%
                    </td>
                    <td className={`px-5 py-2.5 text-right text-xs font-semibold ${statusColor}`}>
                      {libelleStatut(s.statut)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
