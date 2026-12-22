export type StatutAssiduite = 'assidu' | 'surveiller' | 'critique' | 'aucune_seance';

export interface Etudiant {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  groupe: string;
  email: string;
  createdAt: string;
}

export interface Seance {
  id: number;
  matiere: string;
  titre: string;
  dateSeance: string; // YYYY-MM-DD
  heureDebut: string; // HH:mm
  heureFin: string; // HH:mm
  salle: string;
  appelEffectue: boolean;
  createdAt: string;
}

export interface Presence {
  id: number;
  etudiantId: number;
  seanceId: number;
  present: boolean;
  remarque: string;
  updatedAt: string;
}

export interface StatEtudiant {
  etudiant: Etudiant;
  totalSeances: number;
  nbPresents: number;
  nbAbsents: number;
  tauxPresence: number; // 0..100 arrondi à 1 décimale
  statut: StatutAssiduite;
}

export interface StatSeance {
  seance: Seance;
  totalEtudiants: number;
  nbPresents: number;
  nbAbsents: number;
  nbEnregistres: number;
  tauxPresence: number;
}

export interface StatMatiere {
  matiere: string;
  nbSeances: number;
  nbPresents: number;
  nbAbsents: number;
  tauxPresence: number;
}

export interface HistoriqueEtudiantItem {
  seance: Seance;
  present: boolean | null; // null si non encore appelé
  remarque: string;
}

export interface DashboardStats {
  totalEtudiants: number;
  totalSeances: number;
  seancesAppelees: number;
  tauxMoyenGlobal: number;
  totalPresences: number;
  totalAbsences: number;
  nbAssidus: number;
  nbASurveiller: number;
  nbCritiques: number;
  statsEtudiants: StatEtudiant[];
  statsSeances: StatSeance[];
  statsMatieres: StatMatiere[];
  etudiantsARisque: StatEtudiant[];
}

export interface RuleTestCase {
  id: string;
  nom: string;
  description: string;
  nbPresents: number;
  totalSeances: number;
  tauxAttendu: number;
  statutAttendu: StatutAssiduite;
  tauxObtenu: number;
  statutObtenu: StatutAssiduite;
  reussi: boolean;
}

export type NavSection =
  | 'dashboard'
  | 'appel'
  | 'etudiants'
  | 'seances'
  | 'tests'
  | 'flutter';

export const SEUIL_ASSIDU = 85;
export const SEUIL_CRITIQUE = 75;

/**
 * Règle métier centrale testable unitairement :
 * taux = (nombre de séances où l'étudiant est présent / nombre total de séances appelées) × 100
 * Si totalSeances <= 0, le taux retourné est 0.
 * Les valeurs hors bornes (nbPresents < 0 ou > totalSeances) sont bornées.
 */
export function calculerTauxPresence(nbPresents: number, totalSeances: number): number {
  if (totalSeances <= 0) return 0;
  const presentsValides = Math.max(0, Math.min(nbPresents, totalSeances));
  return Math.round((presentsValides / totalSeances) * 1000) / 10;
}

export function determinerStatutAssiduite(
  tauxPresence: number,
  totalSeances: number
): StatutAssiduite {
  if (totalSeances <= 0) return 'aucune_seance';
  if (tauxPresence >= SEUIL_ASSIDU) return 'assidu';
  if (tauxPresence >= SEUIL_CRITIQUE) return 'surveiller';
  return 'critique';
}

export function libelleStatut(statut: StatutAssiduite): string {
  switch (statut) {
    case 'assidu':
      return 'Assidu';
    case 'surveiller':
      return 'À surveiller';
    case 'critique':
      return 'Critique';
    case 'aucune_seance':
      return 'Sans séance';
  }
}

export function formatDateFr(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatDateCourteFr(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}
