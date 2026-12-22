import { useCallback, useEffect, useMemo, useState } from 'react';
import { attendanceRepository } from '../data/attendanceRepository';
import {
  calculerTauxPresence,
  determinerStatutAssiduite,
  type DashboardStats,
  type Etudiant,
  type HistoriqueEtudiantItem,
  type Presence,
  type RuleTestCase,
  type Seance,
  type StatutAssiduite,
} from '../models/types';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

const EMPTY_STATS: DashboardStats = {
  totalEtudiants: 0,
  totalSeances: 0,
  seancesAppelees: 0,
  tauxMoyenGlobal: 0,
  totalPresences: 0,
  totalAbsences: 0,
  nbAssidus: 0,
  nbASurveiller: 0,
  nbCritiques: 0,
  statsEtudiants: [],
  statsSeances: [],
  statsMatieres: [],
  etudiantsARisque: [],
};

export function runDefaultRuleTests(): RuleTestCase[] {
  const specs: Array<{
    id: string;
    nom: string;
    description: string;
    nbPresents: number;
    totalSeances: number;
    tauxAttendu: number;
    statutAttendu: StatutAssiduite;
  }> = [
    {
      id: 'TC-01',
      nom: 'Assiduité parfaite (100%)',
      description: 'Étudiant présent à toutes les séances appelées.',
      nbPresents: 8,
      totalSeances: 8,
      tauxAttendu: 100,
      statutAttendu: 'assidu',
    },
    {
      id: 'TC-02',
      nom: 'Absence totale (0%)',
      description: 'Aucune présence enregistrée malgré 6 séances.',
      nbPresents: 0,
      totalSeances: 6,
      tauxAttendu: 0,
      statutAttendu: 'critique',
    },
    {
      id: 'TC-03',
      nom: 'Aucune séance (division par zéro)',
      description: 'Protection lorsque le nombre de séances vaut 0.',
      nbPresents: 0,
      totalSeances: 0,
      tauxAttendu: 0,
      statutAttendu: 'aucune_seance',
    },
    {
      id: 'TC-04',
      nom: 'Seuil critique exact (75%)',
      description: '6 présences sur 8 séances : exactement 75.0%, statut À surveiller.',
      nbPresents: 6,
      totalSeances: 8,
      tauxAttendu: 75,
      statutAttendu: 'surveiller',
    },
    {
      id: 'TC-05',
      nom: 'Sous le seuil critique (74.9% / 5/7)',
      description: '5 présences sur 7 séances : 71.4%, déclenche l’alerte Critique.',
      nbPresents: 5,
      totalSeances: 7,
      tauxAttendu: 71.4,
      statutAttendu: 'critique',
    },
    {
      id: 'TC-06',
      nom: 'Seuil assidu franchi (87.5%)',
      description: '7 présences sur 8 séances : 87.5%, statut Assidu.',
      nbPresents: 7,
      totalSeances: 8,
      tauxAttendu: 87.5,
      statutAttendu: 'assidu',
    },
    {
      id: 'TC-07',
      nom: 'Arrondi à une décimale (2/3)',
      description: '2 présences sur 3 séances : arrondi mathématique à 66.7%.',
      nbPresents: 2,
      totalSeances: 3,
      tauxAttendu: 66.7,
      statutAttendu: 'critique',
    },
    {
      id: 'TC-08',
      nom: 'Protection borne supérieure',
      description: 'Valeur aberrante nbPresents > totalSeances bornée à 100%.',
      nbPresents: 10,
      totalSeances: 8,
      tauxAttendu: 100,
      statutAttendu: 'assidu',
    },
  ];

  return specs.map((spec) => {
    const tauxObtenu = calculerTauxPresence(spec.nbPresents, spec.totalSeances);
    const statutObtenu = determinerStatutAssiduite(tauxObtenu, spec.totalSeances);
    return {
      ...spec,
      tauxObtenu,
      statutObtenu,
      reussi: tauxObtenu === spec.tauxAttendu && statutObtenu === spec.statutAttendu,
    };
  });
}

export function useEduPresenceViewModel() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [etudiants, setEtudiants] = useState<Etudiant[]>([]);
  const [seances, setSeances] = useState<Seance[]>([]);
  const [presences, setPresences] = useState<Presence[]>([]);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [selectedSeanceId, setSelectedSeanceId] = useState<number | null>(null);
  const [storageSizeBytes, setStorageSizeBytes] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      setError(null);
      const [eList, sList, pList, dashboard] = await Promise.all([
        attendanceRepository.getAllEtudiants(),
        attendanceRepository.getAllSeances(),
        attendanceRepository.getAllPresences(),
        attendanceRepository.getDashboardStats(),
      ]);
      setEtudiants(eList);
      setSeances(sList);
      setPresences(pList);
      setStats(dashboard);
      setStorageSizeBytes(attendanceRepository.getStorageSizeBytes());
      setSelectedSeanceId((prev) => {
        if (prev && sList.some((s) => s.id === prev)) return prev;
        const pending = sList.find((s) => !s.appelEffectue);
        return pending ? pending.id : sList[0]?.id ?? null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible d’initialiser la base de données SQLite locale.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const addEtudiant = useCallback(
    async (input: Omit<Etudiant, 'id' | 'createdAt'>) => {
      try {
        await attendanceRepository.createEtudiant(input);
        await refreshAll();
        showToast(`Étudiant ${input.prenom} ${input.nom} ajouté dans SQLite.`);
      } catch (err) {
        const msg =
          err instanceof Error && err.message.includes('UNIQUE')
            ? 'Ce matricule existe déjà dans la base SQLite.'
            : 'Erreur lors de l’ajout de l’étudiant.';
        showToast(msg, 'error');
        throw err;
      }
    },
    [refreshAll, showToast]
  );

  const updateEtudiant = useCallback(
    async (etudiant: Omit<Etudiant, 'createdAt'>) => {
      try {
        await attendanceRepository.updateEtudiant(etudiant);
        await refreshAll();
        showToast(`Fiche de ${etudiant.prenom} ${etudiant.nom} mise à jour.`);
      } catch (err) {
        const msg =
          err instanceof Error && err.message.includes('UNIQUE')
            ? 'Ce matricule est déjà attribué à un autre étudiant.'
            : 'Erreur lors de la mise à jour.';
        showToast(msg, 'error');
        throw err;
      }
    },
    [refreshAll, showToast]
  );

  const deleteEtudiant = useCallback(
    async (etudiant: Etudiant) => {
      await attendanceRepository.deleteEtudiant(etudiant.id);
      await refreshAll();
      showToast(`${etudiant.prenom} ${etudiant.nom} supprimé.`, 'info');
    },
    [refreshAll, showToast]
  );

  const addSeance = useCallback(
    async (input: Omit<Seance, 'id' | 'createdAt' | 'appelEffectue'>): Promise<number> => {
      const newId = await attendanceRepository.createSeance(input);
      await refreshAll();
      setSelectedSeanceId(newId);
      showToast(`Séance « ${input.titre} » créée.`);
      return newId;
    },
    [refreshAll, showToast]
  );

  const updateSeance = useCallback(
    async (seance: Omit<Seance, 'createdAt'>) => {
      await attendanceRepository.updateSeance(seance);
      await refreshAll();
      showToast(`Séance « ${seance.titre} » modifiée.`);
    },
    [refreshAll, showToast]
  );

  const deleteSeance = useCallback(
    async (seance: Seance) => {
      await attendanceRepository.deleteSeance(seance.id);
      await refreshAll();
      showToast(`Séance « ${seance.titre} » supprimée.`, 'info');
    },
    [refreshAll, showToast]
  );

  const saveAppel = useCallback(
    async (
      seanceId: number,
      records: Array<{ etudiantId: number; present: boolean; remarque: string }>
    ) => {
      await attendanceRepository.saveAppelSeance(seanceId, records);
      await refreshAll();
      const nbPresents = records.filter((r) => r.present).length;
      showToast(`Appel enregistré dans SQLite (${nbPresents}/${records.length} présents).`);
    },
    [refreshAll, showToast]
  );

  const getHistoriqueEtudiant = useCallback(
    (etudiantId: number): Promise<HistoriqueEtudiantItem[]> => {
      return attendanceRepository.getHistoriqueEtudiant(etudiantId);
    },
    []
  );

  const exportSqliteFile = useCallback(() => {
    attendanceRepository.exportSqliteFile();
    showToast('Base SQLite exportée (edu_presence.db).');
  }, [showToast]);

  const resetDemoDatabase = useCallback(async () => {
    setLoading(true);
    await attendanceRepository.resetDemoDatabase();
    await refreshAll();
    showToast('Données de démonstration réinitialisées dans SQLite.', 'info');
  }, [refreshAll, showToast]);

  const groupes = useMemo(
    () => Array.from(new Set(etudiants.map((e) => e.groupe))).sort(),
    [etudiants]
  );

  const matieres = useMemo(
    () => Array.from(new Set(seances.map((s) => s.matiere))).sort(),
    [seances]
  );

  const ruleTestCases = useMemo(() => runDefaultRuleTests(), []);

  return {
    loading,
    error,
    etudiants,
    seances,
    presences,
    stats,
    groupes,
    matieres,
    selectedSeanceId,
    setSelectedSeanceId,
    storageSizeBytes,
    toast,
    dismissToast: () => setToast(null),
    ruleTestCases,
    addEtudiant,
    updateEtudiant,
    deleteEtudiant,
    addSeance,
    updateSeance,
    deleteSeance,
    saveAppel,
    getHistoriqueEtudiant,
    exportSqliteFile,
    resetDemoDatabase,
  };
}
