import type { SqlValue } from 'sql.js';
import { databaseService } from './databaseService';
import {
  calculerTauxPresence,
  determinerStatutAssiduite,
  type DashboardStats,
  type Etudiant,
  type HistoriqueEtudiantItem,
  type Presence,
  type Seance,
  type StatEtudiant,
  type StatMatiere,
  type StatSeance,
} from '../models/types';

function mapEtudiant(row: SqlValue[]): Etudiant {
  return {
    id: Number(row[0]),
    matricule: String(row[1]),
    nom: String(row[2]),
    prenom: String(row[3]),
    groupe: String(row[4]),
    email: String(row[5] ?? ''),
    createdAt: String(row[6]),
  };
}

function mapSeance(row: SqlValue[]): Seance {
  return {
    id: Number(row[0]),
    matiere: String(row[1]),
    titre: String(row[2]),
    dateSeance: String(row[3]),
    heureDebut: String(row[4]),
    heureFin: String(row[5]),
    salle: String(row[6] ?? ''),
    appelEffectue: Number(row[7]) === 1,
    createdAt: String(row[8]),
  };
}

function mapPresence(row: SqlValue[]): Presence {
  return {
    id: Number(row[0]),
    etudiantId: Number(row[1]),
    seanceId: Number(row[2]),
    present: Number(row[3]) === 1,
    remarque: String(row[4] ?? ''),
    updatedAt: String(row[5]),
  };
}

export const attendanceRepository = {
  async getAllEtudiants(): Promise<Etudiant[]> {
    const db = await databaseService.getDatabase();
    const res = db.exec(
      `SELECT id, matricule, nom, prenom, groupe, email, created_at
       FROM etudiants ORDER BY nom ASC, prenom ASC;`
    );
    if (!res[0]) return [];
    return res[0].values.map(mapEtudiant);
  },

  async createEtudiant(input: Omit<Etudiant, 'id' | 'createdAt'>): Promise<void> {
    const db = await databaseService.getDatabase();
    db.run(
      `INSERT INTO etudiants (matricule, nom, prenom, groupe, email, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [
        input.matricule.trim(),
        input.nom.trim(),
        input.prenom.trim(),
        input.groupe.trim(),
        input.email.trim(),
        new Date().toISOString(),
      ]
    );
    databaseService.persist();
  },

  async updateEtudiant(etudiant: Omit<Etudiant, 'createdAt'>): Promise<void> {
    const db = await databaseService.getDatabase();
    db.run(
      `UPDATE etudiants
       SET matricule = ?, nom = ?, prenom = ?, groupe = ?, email = ?
       WHERE id = ?;`,
      [
        etudiant.matricule.trim(),
        etudiant.nom.trim(),
        etudiant.prenom.trim(),
        etudiant.groupe.trim(),
        etudiant.email.trim(),
        etudiant.id,
      ]
    );
    databaseService.persist();
  },

  async deleteEtudiant(id: number): Promise<void> {
    const db = await databaseService.getDatabase();
    db.run(`DELETE FROM etudiants WHERE id = ?;`, [id]);
    databaseService.persist();
  },

  async getAllSeances(): Promise<Seance[]> {
    const db = await databaseService.getDatabase();
    const res = db.exec(
      `SELECT id, matiere, titre, date_seance, heure_debut, heure_fin, salle, appel_effectue, created_at
       FROM seances ORDER BY date_seance DESC, heure_debut DESC;`
    );
    if (!res[0]) return [];
    return res[0].values.map(mapSeance);
  },

  async createSeance(input: Omit<Seance, 'id' | 'createdAt' | 'appelEffectue'>): Promise<number> {
    const db = await databaseService.getDatabase();
    db.run(
      `INSERT INTO seances (matiere, titre, date_seance, heure_debut, heure_fin, salle, appel_effectue, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?);`,
      [
        input.matiere.trim(),
        input.titre.trim(),
        input.dateSeance,
        input.heureDebut,
        input.heureFin,
        input.salle.trim(),
        new Date().toISOString(),
      ]
    );
    const idRes = db.exec(`SELECT last_insert_rowid();`);
    const newId = Number(idRes[0]?.values[0]?.[0] ?? 0);
    databaseService.persist();
    return newId;
  },

  async updateSeance(seance: Omit<Seance, 'createdAt'>): Promise<void> {
    const db = await databaseService.getDatabase();
    db.run(
      `UPDATE seances
       SET matiere = ?, titre = ?, date_seance = ?, heure_debut = ?, heure_fin = ?, salle = ?, appel_effectue = ?
       WHERE id = ?;`,
      [
        seance.matiere.trim(),
        seance.titre.trim(),
        seance.dateSeance,
        seance.heureDebut,
        seance.heureFin,
        seance.salle.trim(),
        seance.appelEffectue ? 1 : 0,
        seance.id,
      ]
    );
    databaseService.persist();
  },

  async deleteSeance(id: number): Promise<void> {
    const db = await databaseService.getDatabase();
    db.run(`DELETE FROM seances WHERE id = ?;`, [id]);
    databaseService.persist();
  },

  async getAllPresences(): Promise<Presence[]> {
    const db = await databaseService.getDatabase();
    const res = db.exec(
      `SELECT id, etudiant_id, seance_id, present, remarque, updated_at FROM presences;`
    );
    if (!res[0]) return [];
    return res[0].values.map(mapPresence);
  },

  async saveAppelSeance(
    seanceId: number,
    records: Array<{ etudiantId: number; present: boolean; remarque: string }>
  ): Promise<void> {
    const db = await databaseService.getDatabase();
    const now = new Date().toISOString();
    db.run('BEGIN TRANSACTION;');
    try {
      const stmt = db.prepare(`
        INSERT INTO presences (etudiant_id, seance_id, present, remarque, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(etudiant_id, seance_id)
        DO UPDATE SET present = excluded.present, remarque = excluded.remarque, updated_at = excluded.updated_at;
      `);
      for (const r of records) {
        stmt.run([r.etudiantId, seanceId, r.present ? 1 : 0, r.remarque.trim(), now]);
      }
      stmt.free();
      db.run(`UPDATE seances SET appel_effectue = 1 WHERE id = ?;`, [seanceId]);
      db.run('COMMIT;');
      databaseService.persist();
    } catch (err) {
      db.run('ROLLBACK;');
      throw err;
    }
  },

  async getHistoriqueEtudiant(etudiantId: number): Promise<HistoriqueEtudiantItem[]> {
    const [seances, presences] = await Promise.all([
      this.getAllSeances(),
      this.getAllPresences(),
    ]);
    const mapBySeance = new Map<number, Presence>();
    for (const p of presences) {
      if (p.etudiantId === etudiantId) {
        mapBySeance.set(p.seanceId, p);
      }
    }
    return seances.map((seance) => {
      const p = mapBySeance.get(seance.id);
      return {
        seance,
        present: p ? p.present : null,
        remarque: p ? p.remarque : '',
      };
    });
  },

  async getDashboardStats(): Promise<DashboardStats> {
    const [etudiants, seances, presences] = await Promise.all([
      this.getAllEtudiants(),
      this.getAllSeances(),
      this.getAllPresences(),
    ]);

    const seancesChrono = [...seances].sort((a, b) =>
      `${a.dateSeance} ${a.heureDebut}`.localeCompare(`${b.dateSeance} ${b.heureDebut}`)
    );

    const seancesAppelees = seancesChrono.filter((s) => s.appelEffectue);
    const idsSeancesAppelees = new Set(seancesAppelees.map((s) => s.id));

    const presencesByEtudiant = new Map<number, Presence[]>();
    const presencesBySeance = new Map<number, Presence[]>();

    for (const p of presences) {
      const listE = presencesByEtudiant.get(p.etudiantId) ?? [];
      listE.push(p);
      presencesByEtudiant.set(p.etudiantId, listE);

      const listS = presencesBySeance.get(p.seanceId) ?? [];
      listS.push(p);
      presencesBySeance.set(p.seanceId, listS);
    }

    const statsEtudiants: StatEtudiant[] = etudiants.map((etudiant) => {
      const recs = (presencesByEtudiant.get(etudiant.id) ?? []).filter((p) =>
        idsSeancesAppelees.has(p.seanceId)
      );
      const total = recs.length;
      const nbPresents = recs.filter((p) => p.present).length;
      const nbAbsents = total - nbPresents;
      const tauxPresence = calculerTauxPresence(nbPresents, total);
      const statut = determinerStatutAssiduite(tauxPresence, total);
      return {
        etudiant,
        totalSeances: total,
        nbPresents,
        nbAbsents,
        tauxPresence,
        statut,
      };
    });

    const statsSeances: StatSeance[] = seancesChrono.map((seance) => {
      const recs = presencesBySeance.get(seance.id) ?? [];
      const nbPresents = recs.filter((p) => p.present).length;
      const nbAbsents = recs.filter((p) => !p.present).length;
      const total = recs.length;
      return {
        seance,
        totalEtudiants: etudiants.length,
        nbPresents,
        nbAbsents,
        nbEnregistres: total,
        tauxPresence: calculerTauxPresence(nbPresents, total),
      };
    });

    const matiereMap = new Map<string, { seances: number; presents: number; absents: number }>();
    for (const st of statsSeances) {
      if (!st.seance.appelEffectue) continue;
      const entry = matiereMap.get(st.seance.matiere) ?? {
        seances: 0,
        presents: 0,
        absents: 0,
      };
      entry.seances += 1;
      entry.presents += st.nbPresents;
      entry.absents += st.nbAbsents;
      matiereMap.set(st.seance.matiere, entry);
    }

    const statsMatieres: StatMatiere[] = Array.from(matiereMap.entries())
      .map(([matiere, data]) => ({
        matiere,
        nbSeances: data.seances,
        nbPresents: data.presents,
        nbAbsents: data.absents,
        tauxPresence: calculerTauxPresence(data.presents, data.presents + data.absents),
      }))
      .sort((a, b) => b.tauxPresence - a.tauxPresence);

    const totalPresences = statsEtudiants.reduce((acc, s) => acc + s.nbPresents, 0);
    const totalAbsences = statsEtudiants.reduce((acc, s) => acc + s.nbAbsents, 0);
    const tauxMoyenGlobal = calculerTauxPresence(
      totalPresences,
      totalPresences + totalAbsences
    );

    const nbAssidus = statsEtudiants.filter((s) => s.statut === 'assidu').length;
    const nbASurveiller = statsEtudiants.filter((s) => s.statut === 'surveiller').length;
    const nbCritiques = statsEtudiants.filter((s) => s.statut === 'critique').length;

    const etudiantsARisque = [...statsEtudiants]
      .filter((s) => s.totalSeances > 0 && s.tauxPresence < 75)
      .sort((a, b) => a.tauxPresence - b.tauxPresence);

    return {
      totalEtudiants: etudiants.length,
      totalSeances: seances.length,
      seancesAppelees: seancesAppelees.length,
      tauxMoyenGlobal,
      totalPresences,
      totalAbsences,
      nbAssidus,
      nbASurveiller,
      nbCritiques,
      statsEtudiants,
      statsSeances,
      statsMatieres,
      etudiantsARisque,
    };
  },

  exportSqliteFile(): void {
    const bytes = databaseService.exportBinary();
    if (!bytes) return;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edu_presence.db';
    a.click();
    URL.revokeObjectURL(url);
  },

  getStorageSizeBytes(): number {
    return databaseService.getStorageSizeBytes();
  },

  async resetDemoDatabase(): Promise<void> {
    await databaseService.resetDemoDatabase();
  },
};
