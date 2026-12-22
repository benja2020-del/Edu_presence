import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import {
  formatDateCourteFr,
  libelleStatut,
  SEUIL_CRITIQUE,
  type DashboardStats,
  type NavSection,
  type StatEtudiant,
} from '../models/types';

interface DashboardViewProps {
  stats: DashboardStats;
  storageSizeBytes: number;
  onNavigate: (section: NavSection) => void;
  onSelectEtudiant: (stat: StatEtudiant) => void;
  onOpenSeanceAppel: (seanceId: number) => void;
}

const PIE_COLORS = ['#15803D', '#B45309', '#B91C1C'];

export function DashboardView({
  stats,
  storageSizeBytes,
  onNavigate,
  onSelectEtudiant,
  onOpenSeanceAppel,
}: DashboardViewProps) {
  const sessionChartData = stats.statsSeances
    .filter((s) => s.seance.appelEffectue)
    .map((s) => ({
      id: s.seance.id,
      date: formatDateCourteFr(s.seance.dateSeance),
      titre: s.seance.titre,
      matiere: s.seance.matiere,
      taux: s.tauxPresence,
      presents: s.nbPresents,
      absents: s.nbAbsents,
    }));

  const studentChartData = [...stats.statsEtudiants]
    .filter((s) => s.totalSeances > 0)
    .sort((a, b) => a.tauxPresence - b.tauxPresence)
    .map((s) => ({
      nom: `${s.etudiant.nom} ${s.etudiant.prenom.charAt(0)}.`,
      nomComplet: `${s.etudiant.prenom} ${s.etudiant.nom}`,
      taux: s.tauxPresence,
      detail: `${s.nbPresents}/${s.totalSeances}`,
      statut: s.statut,
    }));

  const distributionData = [
    { name: 'Assidus (≥ 85%)', value: stats.nbAssidus },
    { name: 'À surveiller (75–84%)', value: stats.nbASurveiller },
    { name: 'Critiques (< 75%)', value: stats.nbCritiques },
  ].filter((d) => d.value > 0);

  const pendingSeances = stats.statsSeances.filter((s) => !s.seance.appelEffectue);
  const storageKb = (storageSizeBytes / 1024).toFixed(1);

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <section aria-label="Indicateurs clés">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Taux de présence global</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {stats.tauxMoyenGlobal.toFixed(1)}%
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {stats.totalPresences} présences · {stats.totalAbsences} absences
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Étudiants inscrits</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {stats.totalEtudiants}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {stats.nbAssidus} assidus · {stats.nbASurveiller} à surveiller
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Séances enregistrées</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {stats.seancesAppelees}
              <span className="text-lg font-normal text-slate-400"> / {stats.totalSeances}</span>
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {pendingSeances.length > 0
                ? `${pendingSeances.length} appel en attente`
                : 'Tous les appels effectués'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Étudiants sous 75%</p>
            <p
              className={`mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums ${
                stats.nbCritiques > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {stats.nbCritiques}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              SQLite local · {storageKb} Ko persistés
            </p>
          </div>
        </div>
      </section>

      {/* Primary charts row */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Évolution du taux de présence par séance
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Seuil réglementaire fixé à {SEUIL_CRITIQUE}% (ligne en pointillés)
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {sessionChartData.length} séances appelées
            </span>
          </div>

          {sessionChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
              Effectuez un premier appel pour afficher la courbe d’évolution.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sessionChartData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <ReferenceLine
                    y={SEUIL_CRITIQUE}
                    stroke="#B91C1C"
                    strokeDasharray="4 4"
                    strokeWidth={1.2}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Taux']}
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as { titre?: string; date?: string } | undefined;
                      return row ? `${row.date} — ${row.titre}` : '';
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="taux"
                    stroke="#1D4ED8"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#1D4ED8', stroke: '#FFFFFF', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#1D4ED8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Répartition par statut d’assiduité
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Calcul basé sur les séances avec appel effectué
          </p>

          {distributionData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              Aucune donnée statistique disponible.
            </div>
          ) : (
            <div className="mt-2 flex flex-col items-center">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {distributionData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={
                            entry.name.startsWith('Assidus')
                              ? PIE_COLORS[0]
                              : entry.name.startsWith('À surveiller')
                                ? PIE_COLORS[1]
                                : PIE_COLORS[2]
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value} étudiant(s)`, 'Effectif']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 w-full divide-y divide-slate-100 text-sm">
                <li className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#15803D]" aria-hidden="true" />
                    Assidus (≥ 85%)
                  </span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {stats.nbAssidus}
                  </span>
                </li>
                <li className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#B45309]" aria-hidden="true" />
                    À surveiller (75–84%)
                  </span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {stats.nbASurveiller}
                  </span>
                </li>
                <li className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#B91C1C]" aria-hidden="true" />
                    Critiques (&lt; 75%)
                  </span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {stats.nbCritiques}
                  </span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Secondary chart: per-student rate */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Taux de présence individuel par étudiant
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Trié du taux le plus faible au plus élevé pour repérer rapidement les alertes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tests')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Vérifier la règle de calcul
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={studentChartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="nom"
                  angle={-32}
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <ReferenceLine y={SEUIL_CRITIQUE} stroke="#B91C1C" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value, _name, item) => {
                    const row = item.payload as { detail?: string };
                    return [`${Number(value).toFixed(1)}% (${row.detail})`, 'Taux'];
                  }}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { nomComplet?: string } | undefined;
                    return row?.nomComplet ?? '';
                  }}
                />
                <Bar dataKey="taux" radius={[4, 4, 0, 0]} maxBarSize={36}>
                  {studentChartData.map((entry) => (
                    <Cell
                      key={entry.nomComplet}
                      fill={
                        entry.statut === 'assidu'
                          ? '#15803D'
                          : entry.statut === 'surveiller'
                            ? '#D97706'
                            : '#B91C1C'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {/* At-risk students table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Étudiants à risque</h2>
              <span className="text-xs text-slate-500">Seuil &lt; 75%</span>
            </div>

            {stats.etudiantsARisque.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">
                Aucun étudiant sous le seuil critique de 75%.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.etudiantsARisque.map((s) => (
                  <button
                    key={s.etudiant.id}
                    type="button"
                    onClick={() => onSelectEtudiant(s)}
                    className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:bg-slate-50 -mx-2 px-2 rounded-lg"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {s.etudiant.prenom} {s.etudiant.nom}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.etudiant.groupe} · {s.nbPresents}/{s.totalSeances} présences ·{' '}
                        {libelleStatut(s.statut)}
                      </p>
                    </div>
                    <span className="ml-3 shrink-0 font-mono text-sm font-semibold text-red-700 tabular-nums">
                      {s.tauxPresence.toFixed(1)}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pending sessions */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-base font-semibold text-slate-900">
              Prochaines séances à appeler
            </h2>
            {pendingSeances.length === 0 ? (
              <p className="py-2 text-sm text-slate-500">
                Toutes les séances enregistrées ont déjà leur appel.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingSeances.slice(0, 3).map((s) => (
                  <div key={s.seance.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {s.seance.titre}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {s.seance.matiere} · {formatDateCourteFr(s.seance.dateSeance)} ·{' '}
                        {s.seance.heureDebut}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSeanceAppel(s.seance.id)}
                      className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] whitespace-nowrap"
                    >
                      Appeler
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Course breakdown table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Synthèse de présence par matière
          </h2>
          <span className="text-xs text-slate-500">
            Calcul SQL agrégé depuis les tables seances et presences
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Matière</th>
                <th className="px-5 py-3 text-right">Séances</th>
                <th className="px-5 py-3 text-right">Présences</th>
                <th className="px-5 py-3 text-right">Absences</th>
                <th className="px-5 py-3 text-right">Taux moyen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.statsMatieres.map((m) => (
                <tr key={m.matiere} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-medium text-slate-900">{m.matiere}</td>
                  <td className="px-5 py-3 text-right font-mono text-slate-600 tabular-nums">
                    {m.nbSeances}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-emerald-700 tabular-nums">
                    {m.nbPresents}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-red-700 tabular-nums">
                    {m.nbAbsents}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 sm:block">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${m.tauxPresence}%`,
                            backgroundColor:
                              m.tauxPresence >= 85
                                ? '#15803D'
                                : m.tauxPresence >= 75
                                  ? '#D97706'
                                  : '#B91C1C',
                          }}
                        />
                      </div>
                      <span className="w-14 font-mono font-semibold text-slate-900 tabular-nums">
                        {m.tauxPresence.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
