import initSqlJs, { type Database } from 'sql.js';

const STORAGE_KEY = 'edu_presence_sqlite_v1';

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

class DatabaseService {
  private db: Database | null = null;
  private initPromise: Promise<Database> | null = null;
  private storageBytes = 0;

  async getDatabase(): Promise<Database> {
    if (this.db) return this.db;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const SQL = await initSqlJs({
        locateFile: (file: string) => `/${file}`,
      });

      let loaded = false;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const bytes = base64ToUint8(saved);
          this.db = new SQL.Database(bytes);
          this.storageBytes = bytes.length;
          loaded = true;
        }
      } catch {
        // If stored DB is corrupted, recreate cleanly below
        localStorage.removeItem(STORAGE_KEY);
      }

      if (!loaded || !this.db) {
        this.db = new SQL.Database();
      }

      this.db.run('PRAGMA foreign_keys = ON;');
      this.createSchema(this.db);

      const countRes = this.db.exec('SELECT COUNT(*) FROM etudiants;');
      const count = (countRes[0]?.values[0]?.[0] as number) ?? 0;
      if (!loaded && count === 0) {
        this.seedDemoData(this.db);
        this.persist();
      }

      return this.db;
    })();

    return this.initPromise;
  }

  private createSchema(db: Database): void {
    db.run(`
      CREATE TABLE IF NOT EXISTS etudiants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        matricule TEXT NOT NULL UNIQUE,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        groupe TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS seances (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        matiere TEXT NOT NULL,
        titre TEXT NOT NULL,
        date_seance TEXT NOT NULL,
        heure_debut TEXT NOT NULL,
        heure_fin TEXT NOT NULL,
        salle TEXT NOT NULL DEFAULT '',
        appel_effectue INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS presences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        etudiant_id INTEGER NOT NULL,
        seance_id INTEGER NOT NULL,
        present INTEGER NOT NULL,
        remarque TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL,
        UNIQUE(etudiant_id, seance_id),
        FOREIGN KEY (etudiant_id) REFERENCES etudiants(id) ON DELETE CASCADE,
        FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_presences_etudiant ON presences(etudiant_id);
      CREATE INDEX IF NOT EXISTS idx_presences_seance ON presences(seance_id);
    `);
  }

  private seedDemoData(db: Database): void {
    const now = new Date().toISOString();

    const etudiants: Array<[string, string, string, string, string]> = [
      ['ETU-2026-001', 'Benali', 'Amine', 'L3-INFO-A', 'amine.benali@univ.edu'],
      ['ETU-2026-002', 'Martin', 'Camille', 'L3-INFO-A', 'camille.martin@univ.edu'],
      ['ETU-2026-003', 'Diallo', 'Ibrahima', 'L3-INFO-A', 'ibrahima.diallo@univ.edu'],
      ['ETU-2026-004', 'Leroy', 'Chloé', 'L3-INFO-A', 'chloe.leroy@univ.edu'],
      ['ETU-2026-005', 'Nguyen', 'Thomas', 'L3-INFO-A', 'thomas.nguyen@univ.edu'],
      ['ETU-2026-006', 'Haddad', 'Inès', 'L3-INFO-A', 'ines.haddad@univ.edu'],
      ['ETU-2026-007', 'Moreau', 'Lucas', 'L3-INFO-B', 'lucas.moreau@univ.edu'],
      ['ETU-2026-008', 'Bouchard', 'Manon', 'L3-INFO-B', 'manon.bouchard@univ.edu'],
      ['ETU-2026-009', 'Toure', 'Yasmine', 'L3-INFO-B', 'yasmine.toure@univ.edu'],
      ['ETU-2026-010', 'Lefevre', 'Nathan', 'L3-INFO-B', 'nathan.lefevre@univ.edu'],
      ['ETU-2026-011', 'Rahmani', 'Sofiane', 'L3-INFO-B', 'sofiane.rahmani@univ.edu'],
      ['ETU-2026-012', 'Bernard', 'Léa', 'L3-INFO-B', 'lea.bernard@univ.edu'],
    ];

    const insertEtudiant = db.prepare(
      `INSERT INTO etudiants (matricule, nom, prenom, groupe, email, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const e of etudiants) {
      insertEtudiant.run([...e, now]);
    }
    insertEtudiant.free();

    const seances: Array<[string, string, string, string, string, string, number]> = [
      ['Développement Mobile', 'CM Introduction Flutter & Widgets', '2026-11-04', '08:30', '10:30', 'Amphi B', 1],
      ['Architecture Logicielle', 'TD Patron MVVM & Provider', '2026-11-06', '10:45', '12:45', 'Salle 204', 1],
      ['Bases de données', 'TP Persistance locale SQLite', '2026-11-11', '14:00', '16:00', 'Labo 3', 1],
      ['Développement Mobile', 'TP Navigation & Formulaires', '2026-11-13', '08:30', '10:30', 'Labo 1', 1],
      ['Réseaux & Systèmes', 'CM Protocoles HTTP & REST', '2026-11-18', '10:45', '12:45', 'Amphi A', 1],
      ['Architecture Logicielle', 'TP Tests unitaires & règles métier', '2026-11-20', '14:00', '16:00', 'Labo 2', 1],
      ['Bases de données', 'TD Requêtes d’agrégation SQL', '2026-11-25', '08:30', '10:30', 'Salle 108', 1],
      ['Développement Mobile', 'TP Graphiques statistiques fl_chart', '2026-11-27', '14:00', '16:00', 'Labo 1', 1],
      ['Architecture Logicielle', 'Soutenance prototype MVVM', '2026-12-02', '09:00', '12:00', 'Amphi B', 0],
    ];

    const insertSeance = db.prepare(
      `INSERT INTO seances (matiere, titre, date_seance, heure_debut, heure_fin, salle, appel_effectue, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of seances) {
      insertSeance.run([...s, now]);
    }
    insertSeance.free();

    // Matrice de présences (12 étudiants x 8 séances appelées) : mix réaliste Assidu / À surveiller / Critique
    const matrix: number[][] = [
      // S1 S2 S3 S4 S5 S6 S7 S8
      [1, 1, 1, 1, 1, 1, 1, 1], // Benali Amine -> 100% (Assidu)
      [1, 1, 1, 1, 1, 1, 1, 0], // Martin Camille -> 87.5% (Assidu)
      [1, 1, 0, 1, 1, 1, 1, 0], // Diallo Ibrahima -> 75.0% (À surveiller)
      [1, 1, 1, 1, 1, 1, 1, 1], // Leroy Chloé -> 100% (Assidu)
      [1, 0, 0, 1, 0, 1, 1, 0], // Nguyen Thomas -> 50.0% (Critique)
      [1, 1, 1, 1, 0, 1, 1, 1], // Haddad Inès -> 87.5% (Assidu)
      [1, 1, 1, 0, 1, 1, 0, 1], // Moreau Lucas -> 75.0% (À surveiller)
      [1, 1, 1, 1, 1, 1, 1, 1], // Bouchard Manon -> 100% (Assidu)
      [0, 1, 1, 1, 1, 1, 1, 1], // Toure Yasmine -> 87.5% (Assidu)
      [1, 0, 1, 0, 0, 1, 1, 1], // Lefevre Nathan -> 62.5% (Critique)
      [1, 1, 0, 0, 1, 0, 1, 0], // Rahmani Sofiane -> 50.0% (Critique)
      [1, 1, 1, 1, 1, 0, 1, 1], // Bernard Léa -> 87.5% (Assidu)
    ];

    const insertPresence = db.prepare(
      `INSERT INTO presences (etudiant_id, seance_id, present, remarque, updated_at) VALUES (?, ?, ?, ?, ?)`
    );
    for (let eIdx = 0; eIdx < matrix.length; eIdx++) {
      for (let sIdx = 0; sIdx < matrix[eIdx].length; sIdx++) {
        const present = matrix[eIdx][sIdx];
        const remarque =
          present === 0 && (eIdx === 4 || eIdx === 10) && sIdx === 2
            ? 'Absence non justifiée'
            : present === 0 && eIdx === 9 && sIdx === 3
              ? 'Transport retardé'
              : '';
        insertPresence.run([eIdx + 1, sIdx + 1, present, remarque, now]);
      }
    }
    insertPresence.free();
  }

  persist(): void {
    if (!this.db) return;
    const data = this.db.export();
    this.storageBytes = data.length;
    try {
      localStorage.setItem(STORAGE_KEY, uint8ToBase64(data));
    } catch {
      // Storage quota fallback silently skipped
    }
  }

  getStorageSizeBytes(): number {
    return this.storageBytes;
  }

  exportBinary(): Uint8Array | null {
    if (!this.db) return null;
    return this.db.export();
  }

  async resetDemoDatabase(): Promise<void> {
    localStorage.removeItem(STORAGE_KEY);
    if (this.db) {
      this.db.close();
    }
    this.db = null;
    this.initPromise = null;
    await this.getDatabase();
  }
}

export const databaseService = new DatabaseService();
