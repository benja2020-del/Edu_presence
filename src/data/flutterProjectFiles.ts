export interface FlutterProjectFile {
  path: string;
  category: 'Config' | 'Domain & Models' | 'Data (SQLite)' | 'ViewModel' | 'Views' | 'Tests';
  language: 'yaml' | 'dart' | 'markdown';
  content: string;
}

export const FLUTTER_PROJECT_FILES: FlutterProjectFile[] = [
  {
    path: 'pubspec.yaml',
    category: 'Config',
    language: 'yaml',
    content: `name: edu_presence
description: Application Flutter de gestion et d'appel des présences (MVVM + SQLite).
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.3.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  provider: ^6.1.2
  sqflite: ^2.3.3+1
  path: ^1.9.0
  fl_chart: ^0.69.0
  intl: ^0.19.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
`,
  },
  {
    path: 'README.md',
    category: 'Config',
    language: 'markdown',
    content: `# edu_presence (Flutter · MVVM · SQLite)

Application mobile complète de gestion et d'appel des présences universitaires avec persistance locale **SQLite** (\`sqflite\`), architecture **MVVM** (\`provider\`), tableau de bord statistique (\`fl_chart\`) et tests unitaires sur la règle métier du **taux de présence**.

## Architecture MVVM

\`\`\`text
lib/
├── main.dart                                # Thème Material 3, MultiProvider & Navigation
├── domain/
│   └── attendance_calculator.dart           # Règle métier testable (taux de présence & statuts)
├── models/
│   ├── etudiant.dart                        # Modèle Etudiant (+ StatEtudiant)
│   ├── seance.dart                          # Modèle Seance (+ StatSeance)
│   └── presence.dart                        # Modèle Presence
├── data/
│   ├── database_helper.dart                 # Singleton SQLite (sqflite, clés étrangères, seed)
│   └── attendance_repository.dart           # CRUD & agrégations SQL
├── viewmodels/
│   └── edu_presence_viewmodel.dart          # ChangeNotifier MVVM
└── views/
    ├── dashboard_view.dart                  # KPIs, graphiques fl_chart & alertes (< 75%)
    ├── appel_view.dart                      # Feuille d'appel interactive Présent/Absent
    ├── etudiants_view.dart                  # CRUD étudiants + détail du calcul
    └── seances_view.dart                    # CRUD séances + accès rapide à l'appel

test/
└── attendance_calculator_test.dart          # 8 tests unitaires flutter_test
\`\`\`

## Règle métier testée

\`\`\`text
tauxPresence = (nbPresents / totalSeancesAppelees) * 100
\`\`\`

- Arrondi à **1 décimale**
- Si \`totalSeancesAppelees <= 0\`, retourne \`0.0\`
- Bornage automatique entre \`0\` et \`totalSeancesAppelees\`
- Seuils : **Assidu** \`>= 85%\` · **À surveiller** \`75% - 84.9%\` · **Critique** \`< 75%\`

## Démarrer le projet

\`\`\`bash
flutter pub get
flutter test
flutter run
\`\`\`
`,
  },
  {
    path: 'lib/domain/attendance_calculator.dart',
    category: 'Domain & Models',
    language: 'dart',
    content: `enum StatutAssiduite { assidu, surveiller, critique, aucuneSeance }

class AttendanceCalculator {
  static const double seuilAssidu = 85.0;
  static const double seuilCritique = 75.0;

  /// Règle métier centrale testable unitairement :
  /// taux = (nombre de présences / nombre total de séances appelées) * 100
  /// Arrondi à 1 décimale, protégé contre la division par zéro et les bornes.
  static double calculerTauxPresence(int nbPresents, int totalSeances) {
    if (totalSeances <= 0) return 0.0;
    final presentsValides = nbPresents.clamp(0, totalSeances);
    final raw = (presentsValides / totalSeances) * 100.0;
    return (raw * 10).roundToDouble() / 10;
  }

  static StatutAssiduite determinerStatut(double tauxPresence, int totalSeances) {
    if (totalSeances <= 0) return StatutAssiduite.aucuneSeance;
    if (tauxPresence >= seuilAssidu) return StatutAssiduite.assidu;
    if (tauxPresence >= seuilCritique) return StatutAssiduite.surveiller;
    return StatutAssiduite.critique;
  }

  static String libelleStatut(StatutAssiduite statut) {
    switch (statut) {
      case StatutAssiduite.assidu:
        return 'Assidu';
      case StatutAssiduite.surveiller:
        return 'À surveiller';
      case StatutAssiduite.critique:
        return 'Critique';
      case StatutAssiduite.aucuneSeance:
        return 'Sans séance';
    }
  }
}
`,
  },
  {
    path: 'lib/models/etudiant.dart',
    category: 'Domain & Models',
    language: 'dart',
    content: `import '../domain/attendance_calculator.dart';

class Etudiant {
  final int? id;
  final String matricule;
  final String nom;
  final String prenom;
  final String groupe;
  final String email;
  final String createdAt;

  const Etudiant({
    this.id,
    required this.matricule,
    required this.nom,
    required this.prenom,
    required this.groupe,
    this.email = '',
    required this.createdAt,
  });

  String get nomComplet => '$prenom $nom';

  Map<String, Object?> toMap() => {
        'id': id,
        'matricule': matricule,
        'nom': nom,
        'prenom': prenom,
        'groupe': groupe,
        'email': email,
        'created_at': createdAt,
      };

  factory Etudiant.fromMap(Map<String, Object?> map) => Etudiant(
        id: map['id'] as int?,
        matricule: map['matricule'] as String,
        nom: map['nom'] as String,
        prenom: map['prenom'] as String,
        groupe: map['groupe'] as String,
        email: (map['email'] as String?) ?? '',
        createdAt: map['created_at'] as String,
      );
}

class StatEtudiant {
  final Etudiant etudiant;
  final int totalSeances;
  final int nbPresents;
  final int nbAbsents;
  final double tauxPresence;
  final StatutAssiduite statut;

  const StatEtudiant({
    required this.etudiant,
    required this.totalSeances,
    required this.nbPresents,
    required this.nbAbsents,
    required this.tauxPresence,
    required this.statut,
  });
}
`,
  },
  {
    path: 'lib/models/seance.dart',
    category: 'Domain & Models',
    language: 'dart',
    content: `class Seance {
  final int? id;
  final String matiere;
  final String titre;
  final String dateSeance; // YYYY-MM-DD
  final String heureDebut;
  final String heureFin;
  final String salle;
  final bool appelEffectue;
  final String createdAt;

  const Seance({
    this.id,
    required this.matiere,
    required this.titre,
    required this.dateSeance,
    required this.heureDebut,
    required this.heureFin,
    this.salle = '',
    this.appelEffectue = false,
    required this.createdAt,
  });

  Map<String, Object?> toMap() => {
        'id': id,
        'matiere': matiere,
        'titre': titre,
        'date_seance': dateSeance,
        'heure_debut': heureDebut,
        'heure_fin': heureFin,
        'salle': salle,
        'appel_effectue': appelEffectue ? 1 : 0,
        'created_at': createdAt,
      };

  factory Seance.fromMap(Map<String, Object?> map) => Seance(
        id: map['id'] as int?,
        matiere: map['matiere'] as String,
        titre: map['titre'] as String,
        dateSeance: map['date_seance'] as String,
        heureDebut: map['heure_debut'] as String,
        heureFin: map['heure_fin'] as String,
        salle: (map['salle'] as String?) ?? '',
        appelEffectue: (map['appel_effectue'] as int) == 1,
        createdAt: map['created_at'] as String,
      );
}

class StatSeance {
  final Seance seance;
  final int nbPresents;
  final int nbAbsents;
  final int totalEnregistres;
  final double tauxPresence;

  const StatSeance({
    required this.seance,
    required this.nbPresents,
    required this.nbAbsents,
    required this.totalEnregistres,
    required this.tauxPresence,
  });
}
`,
  },
  {
    path: 'lib/models/presence.dart',
    category: 'Domain & Models',
    language: 'dart',
    content: `class Presence {
  final int? id;
  final int etudiantId;
  final int seanceId;
  final bool present;
  final String remarque;
  final String updatedAt;

  const Presence({
    this.id,
    required this.etudiantId,
    required this.seanceId,
    required this.present,
    this.remarque = '',
    required this.updatedAt,
  });

  Map<String, Object?> toMap() => {
        'id': id,
        'etudiant_id': etudiantId,
        'seance_id': seanceId,
        'present': present ? 1 : 0,
        'remarque': remarque,
        'updated_at': updatedAt,
      };

  factory Presence.fromMap(Map<String, Object?> map) => Presence(
        id: map['id'] as int?,
        etudiantId: map['etudiant_id'] as int,
        seanceId: map['seance_id'] as int,
        present: (map['present'] as int) == 1,
        remarque: (map['remarque'] as String?) ?? '',
        updatedAt: map['updated_at'] as String,
      );
}
`,
  },
  {
    path: 'lib/data/database_helper.dart',
    category: 'Data (SQLite)',
    language: 'dart',
    content: `import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

class DatabaseHelper {
  static final DatabaseHelper instance = DatabaseHelper._internal();
  static Database? _database;

  DatabaseHelper._internal();

  Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDatabase();
    return _database!;
  }

  Future<Database> _initDatabase() async {
    final dbPath = await getDatabasesPath();
    final path = p.join(dbPath, 'edu_presence.db');

    return openDatabase(
      path,
      version: 1,
      onConfigure: (db) async {
        await db.execute('PRAGMA foreign_keys = ON');
      },
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE etudiants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            matricule TEXT NOT NULL UNIQUE,
            nom TEXT NOT NULL,
            prenom TEXT NOT NULL,
            groupe TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
          )
        ''');

        await db.execute('''
          CREATE TABLE seances (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            matiere TEXT NOT NULL,
            titre TEXT NOT NULL,
            date_seance TEXT NOT NULL,
            heure_debut TEXT NOT NULL,
            heure_fin TEXT NOT NULL,
            salle TEXT NOT NULL DEFAULT '',
            appel_effectue INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
          )
        ''');

        await db.execute('''
          CREATE TABLE presences (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            etudiant_id INTEGER NOT NULL,
            seance_id INTEGER NOT NULL,
            present INTEGER NOT NULL,
            remarque TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL,
            UNIQUE(etudiant_id, seance_id),
            FOREIGN KEY (etudiant_id) REFERENCES etudiants(id) ON DELETE CASCADE,
            FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE
          )
        ''');

        await db.execute(
          'CREATE INDEX idx_presences_etudiant ON presences(etudiant_id)',
        );
        await db.execute(
          'CREATE INDEX idx_presences_seance ON presences(seance_id)',
        );

        await _seedDemoData(db);
      },
    );
  }

  Future<void> _seedDemoData(Database db) async {
    final now = DateTime.now().toIso8601String();
    final etudiants = [
      ('ETU-2026-001', 'Benali', 'Amine', 'L3-INFO-A', 'amine.benali@univ.edu'),
      ('ETU-2026-002', 'Martin', 'Camille', 'L3-INFO-A', 'camille.martin@univ.edu'),
      ('ETU-2026-003', 'Diallo', 'Ibrahima', 'L3-INFO-A', 'ibrahima.diallo@univ.edu'),
      ('ETU-2026-004', 'Leroy', 'Chloé', 'L3-INFO-A', 'chloe.leroy@univ.edu'),
      ('ETU-2026-005', 'Nguyen', 'Thomas', 'L3-INFO-A', 'thomas.nguyen@univ.edu'),
      ('ETU-2026-006', 'Haddad', 'Inès', 'L3-INFO-A', 'ines.haddad@univ.edu'),
    ];

    for (final e in etudiants) {
      await db.insert('etudiants', {
        'matricule': e.$1,
        'nom': e.$2,
        'prenom': e.$3,
        'groupe': e.$4,
        'email': e.$5,
        'created_at': now,
      });
    }

    final seances = [
      ('Développement Mobile', 'CM Introduction Flutter', '2026-11-04', '08:30', '10:30', 'Amphi B', 1),
      ('Architecture Logicielle', 'TD Patron MVVM', '2026-11-06', '10:45', '12:45', 'Salle 204', 1),
      ('Bases de données', 'TP SQLite sqflite', '2026-11-11', '14:00', '16:00', 'Labo 3', 1),
      ('Développement Mobile', 'TP Graphiques fl_chart', '2026-11-18', '08:30', '10:30', 'Labo 1', 1),
      ('Architecture Logicielle', 'Soutenance prototype', '2026-12-02', '09:00', '12:00', 'Amphi B', 0),
    ];

    for (final s in seances) {
      await db.insert('seances', {
        'matiere': s.$1,
        'titre': s.$2,
        'date_seance': s.$3,
        'heure_debut': s.$4,
        'heure_fin': s.$5,
        'salle': s.$6,
        'appel_effectue': s.$7,
        'created_at': now,
      });
    }

    final matrix = [
      [1, 1, 1, 1], // Amine 100%
      [1, 1, 1, 0], // Camille 75%
      [1, 0, 1, 0], // Ibrahima 50%
      [1, 1, 1, 1], // Chloé 100%
      [1, 0, 0, 1], // Thomas 50%
      [1, 1, 1, 1], // Inès 100%
    ];

    for (var eIdx = 0; eIdx < matrix.length; eIdx++) {
      for (var sIdx = 0; sIdx < matrix[eIdx].length; sIdx++) {
        await db.insert('presences', {
          'etudiant_id': eIdx + 1,
          'seance_id': sIdx + 1,
          'present': matrix[eIdx][sIdx],
          'remarque': '',
          'updated_at': now,
        });
      }
    }
  }
}
`,
  },
  {
    path: 'lib/data/attendance_repository.dart',
    category: 'Data (SQLite)',
    language: 'dart',
    content: `import 'package:sqflite/sqflite.dart';

import '../models/etudiant.dart';
import '../models/presence.dart';
import '../models/seance.dart';
import 'database_helper.dart';

class AttendanceRepository {
  final DatabaseHelper _dbHelper;

  AttendanceRepository({DatabaseHelper? dbHelper})
      : _dbHelper = dbHelper ?? DatabaseHelper.instance;

  Future<List<Etudiant>> getAllEtudiants() async {
    final db = await _dbHelper.database;
    final rows = await db.query('etudiants', orderBy: 'nom ASC, prenom ASC');
    return rows.map(Etudiant.fromMap).toList();
  }

  Future<int> insertEtudiant(Etudiant etudiant) async {
    final db = await _dbHelper.database;
    return db.insert('etudiants', etudiant.toMap()..remove('id'));
  }

  Future<int> updateEtudiant(Etudiant etudiant) async {
    final db = await _dbHelper.database;
    return db.update(
      'etudiants',
      etudiant.toMap()..remove('id'),
      where: 'id = ?',
      whereArgs: [etudiant.id],
    );
  }

  Future<int> deleteEtudiant(int id) async {
    final db = await _dbHelper.database;
    return db.delete('etudiants', where: 'id = ?', whereArgs: [id]);
  }

  Future<List<Seance>> getAllSeances() async {
    final db = await _dbHelper.database;
    final rows = await db.query(
      'seances',
      orderBy: 'date_seance DESC, heure_debut DESC',
    );
    return rows.map(Seance.fromMap).toList();
  }

  Future<int> insertSeance(Seance seance) async {
    final db = await _dbHelper.database;
    return db.insert('seances', seance.toMap()..remove('id'));
  }

  Future<int> updateSeance(Seance seance) async {
    final db = await _dbHelper.database;
    return db.update(
      'seances',
      seance.toMap()..remove('id'),
      where: 'id = ?',
      whereArgs: [seance.id],
    );
  }

  Future<int> deleteSeance(int id) async {
    final db = await _dbHelper.database;
    return db.delete('seances', where: 'id = ?', whereArgs: [id]);
  }

  Future<List<Presence>> getAllPresences() async {
    final db = await _dbHelper.database;
    final rows = await db.query('presences');
    return rows.map(Presence.fromMap).toList();
  }

  Future<void> saveAppelSeance(int seanceId, List<Presence> presences) async {
    final db = await _dbHelper.database;
    await db.transaction((txn) async {
      final batch = txn.batch();
      for (final presence in presences) {
        batch.insert(
          'presences',
          presence.toMap()..remove('id'),
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }
      batch.update(
        'seances',
        {'appel_effectue': 1},
        where: 'id = ?',
        whereArgs: [seanceId],
      );
      await batch.commit(noResult: true);
    });
  }
}
`,
  },
  {
    path: 'lib/viewmodels/edu_presence_viewmodel.dart',
    category: 'ViewModel',
    language: 'dart',
    content: `import 'package:flutter/foundation.dart';

import '../data/attendance_repository.dart';
import '../domain/attendance_calculator.dart';
import '../models/etudiant.dart';
import '../models/presence.dart';
import '../models/seance.dart';

class EduPresenceViewModel extends ChangeNotifier {
  final AttendanceRepository _repository;

  bool isLoading = false;
  String? errorMessage;

  List<Etudiant> etudiants = [];
  List<Seance> seances = [];
  List<Presence> presences = [];

  List<StatEtudiant> statsEtudiants = [];
  List<StatSeance> statsSeances = [];

  int totalPresences = 0;
  int totalAbsences = 0;
  double tauxMoyenGlobal = 0.0;

  EduPresenceViewModel({AttendanceRepository? repository})
      : _repository = repository ?? AttendanceRepository();

  Future<void> loadAll() async {
    isLoading = true;
    errorMessage = null;
    notifyListeners();

    try {
      etudiants = await _repository.getAllEtudiants();
      seances = await _repository.getAllSeances();
      presences = await _repository.getAllPresences();
      _recomputeStats();
    } catch (e) {
      errorMessage = 'Erreur SQLite : $e';
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  void _recomputeStats() {
    final idsAppelees = seances
        .where((s) => s.appelEffectue && s.id != null)
        .map((s) => s.id!)
        .toSet();

    statsEtudiants = etudiants.map((e) {
      final recs = presences
          .where((p) => p.etudiantId == e.id && idsAppelees.contains(p.seanceId))
          .toList();
      final total = recs.length;
      final nbPresents = recs.where((p) => p.present).length;
      final nbAbsents = total - nbPresents;
      final taux = AttendanceCalculator.calculerTauxPresence(nbPresents, total);
      final statut = AttendanceCalculator.determinerStatut(taux, total);

      return StatEtudiant(
        etudiant: e,
        totalSeances: total,
        nbPresents: nbPresents,
        nbAbsents: nbAbsents,
        tauxPresence: taux,
        statut: statut,
      );
    }).toList();

    final seancesChrono = List<Seance>.from(seances)
      ..sort((a, b) => a.dateSeance.compareTo(b.dateSeance));

    statsSeances = seancesChrono.map((s) {
      final recs = presences.where((p) => p.seanceId == s.id).toList();
      final nbPresents = recs.where((p) => p.present).length;
      final nbAbsents = recs.length - nbPresents;
      return StatSeance(
        seance: s,
        nbPresents: nbPresents,
        nbAbsents: nbAbsents,
        totalEnregistres: recs.length,
        tauxPresence: AttendanceCalculator.calculerTauxPresence(nbPresents, recs.length),
      );
    }).toList();

    totalPresences = statsEtudiants.fold(0, (sum, s) => sum + s.nbPresents);
    totalAbsences = statsEtudiants.fold(0, (sum, s) => sum + s.nbAbsents);
    tauxMoyenGlobal = AttendanceCalculator.calculerTauxPresence(
      totalPresences,
      totalPresences + totalAbsences,
    );
  }

  List<StatEtudiant> get etudiantsARisque => statsEtudiants
      .where((s) => s.totalSeances > 0 && s.tauxPresence < AttendanceCalculator.seuilCritique)
      .toList()
    ..sort((a, b) => a.tauxPresence.compareTo(b.tauxPresence));

  Future<void> addEtudiant(Etudiant etudiant) async {
    await _repository.insertEtudiant(etudiant);
    await loadAll();
  }

  Future<void> updateEtudiant(Etudiant etudiant) async {
    await _repository.updateEtudiant(etudiant);
    await loadAll();
  }

  Future<void> deleteEtudiant(int id) async {
    await _repository.deleteEtudiant(id);
    await loadAll();
  }

  Future<void> addSeance(Seance seance) async {
    await _repository.insertSeance(seance);
    await loadAll();
  }

  Future<void> deleteSeance(int id) async {
    await _repository.deleteSeance(id);
    await loadAll();
  }

  Future<void> saveAppel(int seanceId, Map<int, bool> statusByEtudiant) async {
    final now = DateTime.now().toIso8601String();
    final list = statusByEtudiant.entries
        .map(
          (entry) => Presence(
            etudiantId: entry.key,
            seanceId: seanceId,
            present: entry.value,
            updatedAt: now,
          ),
        )
        .toList();
    await _repository.saveAppelSeance(seanceId, list);
    await loadAll();
  }
}
`,
  },
  {
    path: 'lib/main.dart',
    category: 'Views',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'viewmodels/edu_presence_viewmodel.dart';
import 'views/appel_view.dart';
import 'views/dashboard_view.dart';
import 'views/etudiants_view.dart';
import 'views/seances_view.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const EduPresenceApp());
}

class EduPresenceApp extends StatelessWidget {
  const EduPresenceApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => EduPresenceViewModel()..loadAll(),
      child: MaterialApp(
        title: 'edu_presence',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF1D4ED8),
            brightness: Brightness.light,
          ),
          scaffoldBackgroundColor: const Color(0xFFF6F7F9),
          appBarTheme: const AppBarTheme(
            backgroundColor: Colors.white,
            surfaceTintColor: Colors.transparent,
            elevation: 0,
            centerTitle: false,
          ),
        ),
        home: const MainNavigationShell(),
      ),
    );
  }
}

class MainNavigationShell extends StatefulWidget {
  const MainNavigationShell({super.key});

  @override
  State<MainNavigationShell> createState() => _MainNavigationShellState();
}

class _MainNavigationShellState extends State<MainNavigationShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final pages = [
      DashboardView(onNavigate: (i) => setState(() => _index = i)),
      const AppelView(),
      const EtudiantsView(),
      SeancesView(onOpenAppel: () => setState(() => _index = 1)),
    ];

    final titles = [
      'Tableau de bord',
      'Appel des présences',
      'Étudiants',
      'Séances',
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text(
          titles[_index],
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 18),
        ),
      ),
      body: IndexedStack(index: _index, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.bar_chart_outlined),
            selectedIcon: Icon(Icons.bar_chart),
            label: 'Dashboard',
          ),
          NavigationDestination(
            icon: Icon(Icons.fact_check_outlined),
            selectedIcon: Icon(Icons.fact_check),
            label: 'Appel',
          ),
          NavigationDestination(
            icon: Icon(Icons.people_outline),
            selectedIcon: Icon(Icons.people),
            label: 'Étudiants',
          ),
          NavigationDestination(
            icon: Icon(Icons.calendar_today_outlined),
            selectedIcon: Icon(Icons.calendar_today),
            label: 'Séances',
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/views/dashboard_view.dart',
    category: 'Views',
    language: 'dart',
    content: `import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../domain/attendance_calculator.dart';
import '../viewmodels/edu_presence_viewmodel.dart';

class DashboardView extends StatelessWidget {
  final ValueChanged<int> onNavigate;

  const DashboardView({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<EduPresenceViewModel>();

    if (vm.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    final seancesAppelees =
        vm.statsSeances.where((s) => s.seance.appelEffectue).toList();
    final spots = <FlSpot>[
      for (var i = 0; i < seancesAppelees.length; i++)
        FlSpot(i.toDouble(), seancesAppelees[i].tauxPresence),
    ];

    final assidus = vm.statsEtudiants
        .where((s) => s.statut == StatutAssiduite.assidu)
        .length;
    final surveiller = vm.statsEtudiants
        .where((s) => s.statut == StatutAssiduite.surveiller)
        .length;
    final critiques = vm.statsEtudiants
        .where((s) => s.statut == StatutAssiduite.critique)
        .length;

    return RefreshIndicator(
      onRefresh: vm.loadAll,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(
                child: _KpiCard(
                  label: 'Taux global',
                  value: '\${vm.tauxMoyenGlobal.toStringAsFixed(1)}%',
                  subtitle: '\${vm.totalPresences} prés. · \${vm.totalAbsences} abs.',
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _KpiCard(
                  label: 'Sous 75%',
                  value: '$critiques',
                  subtitle: 'Sur \${vm.etudiants.length} étudiants',
                  valueColor: critiques > 0 ? const Color(0xFFB91C1C) : null,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            color: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Évolution du taux par séance',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    height: 200,
                    child: spots.isEmpty
                        ? const Center(child: Text('Aucun appel enregistré'))
                        : LineChart(
                            LineChartData(
                              minY: 0,
                              maxY: 100,
                              gridData: const FlGridData(show: true),
                              titlesData: const FlTitlesData(
                                topTitles: AxisTitles(
                                  sideTitles: SideTitles(showTitles: false),
                                ),
                                rightTitles: AxisTitles(
                                  sideTitles: SideTitles(showTitles: false),
                                ),
                              ),
                              lineBarsData: [
                                LineChartBarData(
                                  spots: spots,
                                  isCurved: true,
                                  color: const Color(0xFF1D4ED8),
                                  barWidth: 3,
                                  dotData: const FlDotData(show: true),
                                ),
                              ],
                            ),
                          ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            color: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Répartition par statut',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 180,
                    child: PieChart(
                      PieChartData(
                        centerSpaceRadius: 42,
                        sections: [
                          if (assidus > 0)
                            PieChartSectionData(
                              value: assidus.toDouble(),
                              title: '$assidus',
                              color: const Color(0xFF15803D),
                              titleStyle: const TextStyle(color: Colors.white),
                            ),
                          if (surveiller > 0)
                            PieChartSectionData(
                              value: surveiller.toDouble(),
                              title: '$surveiller',
                              color: const Color(0xFFD97706),
                              titleStyle: const TextStyle(color: Colors.white),
                            ),
                          if (critiques > 0)
                            PieChartSectionData(
                              value: critiques.toDouble(),
                              title: '$critiques',
                              color: const Color(0xFFB91C1C),
                              titleStyle: const TextStyle(color: Colors.white),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            color: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Étudiants à risque (< 75%)',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                  ),
                  const SizedBox(height: 8),
                  if (vm.etudiantsARisque.isEmpty)
                    const Text('Aucun étudiant sous le seuil critique.')
                  else
                    ...vm.etudiantsARisque.map(
                      (s) => ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(s.etudiant.nomComplet),
                        subtitle: Text(
                          '\${s.nbPresents}/\${s.totalSeances} présences · \${s.etudiant.groupe}',
                        ),
                        trailing: Text(
                          '\${s.tauxPresence.toStringAsFixed(1)}%',
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            color: Color(0xFFB91C1C),
                          ),
                        ),
                      ),
                    ),
                  const SizedBox(height: 8),
                  FilledButton(
                    onPressed: () => onNavigate(1),
                    child: const Text('Faire l’appel'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _KpiCard extends StatelessWidget {
  final String label;
  final String value;
  final String subtitle;
  final Color? valueColor;

  const _KpiCard({
    required this.label,
    required this.value,
    required this.subtitle,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
            const SizedBox(height: 6),
            Text(
              value,
              style: TextStyle(
                fontSize: 26,
                fontWeight: FontWeight.w700,
                color: valueColor ?? const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 4),
            Text(subtitle, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/views/appel_view.dart',
    category: 'Views',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../viewmodels/edu_presence_viewmodel.dart';

class AppelView extends StatefulWidget {
  const AppelView({super.key});

  @override
  State<AppelView> createState() => _AppelViewState();
}

class _AppelViewState extends State<AppelView> {
  int? _selectedSeanceId;
  final Map<int, bool> _draft = {};

  void _syncDraft(EduPresenceViewModel vm, int seanceId) {
    _draft.clear();
    for (final e in vm.etudiants) {
      if (e.id == null) continue;
      final existing = vm.presences
          .where((p) => p.seanceId == seanceId && p.etudiantId == e.id);
      _draft[e.id!] = existing.isNotEmpty ? existing.first.present : true;
    }
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<EduPresenceViewModel>();

    if (vm.seances.isEmpty) {
      return const Center(child: Text('Créez une séance pour démarrer l’appel.'));
    }

    _selectedSeanceId ??= vm.seances.first.id;
    if (_draft.isEmpty && _selectedSeanceId != null) {
      _syncDraft(vm, _selectedSeanceId!);
    }

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: DropdownButtonFormField<int>(
            value: _selectedSeanceId,
            decoration: const InputDecoration(
              labelText: 'Séance',
              border: OutlineInputBorder(),
              fillColor: Colors.white,
              filled: true,
            ),
            items: vm.seances
                .map(
                  (s) => DropdownMenuItem<int>(
                    value: s.id,
                    child: Text('\${s.dateSeance} · \${s.titre}', overflow: TextOverflow.ellipsis),
                  ),
                )
                .toList(),
            onChanged: (value) {
              if (value == null) return;
              setState(() {
                _selectedSeanceId = value;
                _syncDraft(vm, value);
              });
            },
          ),
        ),
        Expanded(
          child: ListView.separated(
            itemCount: vm.etudiants.length,
            separatorBuilder: (_, __) => const Divider(height: 1),
            itemBuilder: (context, index) {
              final e = vm.etudiants[index];
              final id = e.id!;
              final isPresent = _draft[id] ?? true;

              return SwitchListTile(
                title: Text(e.nomComplet),
                subtitle: Text('\${e.matricule} · \${e.groupe}'),
                value: isPresent,
                activeColor: const Color(0xFF15803D),
                secondary: Text(
                  isPresent ? 'Présent' : 'Absent',
                  style: TextStyle(
                    fontWeight: FontWeight.w600,
                    color: isPresent ? const Color(0xFF15803D) : const Color(0xFFB91C1C),
                  ),
                ),
                onChanged: (val) => setState(() => _draft[id] = val),
              );
            },
          ),
        ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                icon: const Icon(Icons.save_outlined),
                label: const Text('Enregistrer l’appel dans SQLite'),
                onPressed: () async {
                  if (_selectedSeanceId == null) return;
                  await vm.saveAppel(_selectedSeanceId!, _draft);
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Appel enregistré avec succès.')),
                  );
                },
              ),
            ),
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/views/etudiants_view.dart',
    category: 'Views',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../domain/attendance_calculator.dart';
import '../models/etudiant.dart';
import '../viewmodels/edu_presence_viewmodel.dart';

class EtudiantsView extends StatelessWidget {
  const EtudiantsView({super.key});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<EduPresenceViewModel>();

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddDialog(context, vm),
        child: const Icon(Icons.person_add_outlined),
      ),
      body: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: vm.statsEtudiants.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, index) {
          final s = vm.statsEtudiants[index];
          final color = s.statut == StatutAssiduite.assidu
              ? const Color(0xFF15803D)
              : s.statut == StatutAssiduite.surveiller
                  ? const Color(0xFFD97706)
                  : const Color(0xFFB91C1C);

          return Card(
            color: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: ListTile(
              title: Text(
                s.etudiant.nomComplet,
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              subtitle: Text(
                '\${s.etudiant.matricule} · \${s.etudiant.groupe} · \${s.nbPresents}/\${s.totalSeances} prés.',
              ),
              trailing: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    '\${s.tauxPresence.toStringAsFixed(1)}%',
                    style: TextStyle(fontWeight: FontWeight.w700, color: color),
                  ),
                  Text(
                    AttendanceCalculator.libelleStatut(s.statut),
                    style: TextStyle(fontSize: 11, color: color),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _showAddDialog(BuildContext context, EduPresenceViewModel vm) async {
    final matriculeCtrl = TextEditingController();
    final nomCtrl = TextEditingController();
    final prenomCtrl = TextEditingController();
    final groupeCtrl = TextEditingController(text: 'L3-INFO-A');

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Ajouter un étudiant'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: matriculeCtrl, decoration: const InputDecoration(labelText: 'Matricule')),
            TextField(controller: prenomCtrl, decoration: const InputDecoration(labelText: 'Prénom')),
            TextField(controller: nomCtrl, decoration: const InputDecoration(labelText: 'Nom')),
            TextField(controller: groupeCtrl, decoration: const InputDecoration(labelText: 'Groupe')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
            onPressed: () async {
              await vm.addEtudiant(
                Etudiant(
                  matricule: matriculeCtrl.text.trim(),
                  nom: nomCtrl.text.trim(),
                  prenom: prenomCtrl.text.trim(),
                  groupe: groupeCtrl.text.trim(),
                  createdAt: DateTime.now().toIso8601String(),
                ),
              );
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Ajouter'),
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/views/seances_view.dart',
    category: 'Views',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/seance.dart';
import '../viewmodels/edu_presence_viewmodel.dart';

class SeancesView extends StatelessWidget {
  final VoidCallback onOpenAppel;

  const SeancesView({super.key, required this.onOpenAppel});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<EduPresenceViewModel>();

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddDialog(context, vm),
        child: const Icon(Icons.add),
      ),
      body: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: vm.statsSeances.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, index) {
          final st = vm.statsSeances[index];
          return Card(
            color: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: ListTile(
              title: Text(st.seance.titre, style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text(
                '\${st.seance.matiere} · \${st.seance.dateSeance} · \${st.seance.heureDebut}-\${st.seance.heureFin}',
              ),
              trailing: TextButton(
                onPressed: onOpenAppel,
                child: Text(st.seance.appelEffectue ? '\${st.tauxPresence.toStringAsFixed(0)}%' : 'Appeler'),
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _showAddDialog(BuildContext context, EduPresenceViewModel vm) async {
    final matiereCtrl = TextEditingController(text: 'Développement Mobile');
    final titreCtrl = TextEditingController();
    final dateCtrl = TextEditingController(text: DateTime.now().toIso8601String().substring(0, 10));

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Nouvelle séance'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: matiereCtrl, decoration: const InputDecoration(labelText: 'Matière')),
            TextField(controller: titreCtrl, decoration: const InputDecoration(labelText: 'Titre')),
            TextField(controller: dateCtrl, decoration: const InputDecoration(labelText: 'Date (YYYY-MM-DD)')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
            onPressed: () async {
              await vm.addSeance(
                Seance(
                  matiere: matiereCtrl.text.trim(),
                  titre: titreCtrl.text.trim(),
                  dateSeance: dateCtrl.text.trim(),
                  heureDebut: '08:30',
                  heureFin: '10:30',
                  createdAt: DateTime.now().toIso8601String(),
                ),
              );
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Créer'),
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    path: 'test/attendance_calculator_test.dart',
    category: 'Tests',
    language: 'dart',
    content: `import 'package:edu_presence/domain/attendance_calculator.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Règle métier : calcul du taux de présence', () {
    test('TC-01 Assiduité parfaite (8/8 -> 100.0%, Assidu)', () {
      final taux = AttendanceCalculator.calculerTauxPresence(8, 8);
      expect(taux, 100.0);
      expect(AttendanceCalculator.determinerStatut(taux, 8), StatutAssiduite.assidu);
    });

    test('TC-02 Absence totale (0/6 -> 0.0%, Critique)', () {
      final taux = AttendanceCalculator.calculerTauxPresence(0, 6);
      expect(taux, 0.0);
      expect(AttendanceCalculator.determinerStatut(taux, 6), StatutAssiduite.critique);
    });

    test('TC-03 Protection division par zéro (0/0 -> 0.0%, aucuneSeance)', () {
      final taux = AttendanceCalculator.calculerTauxPresence(0, 0);
      expect(taux, 0.0);
      expect(AttendanceCalculator.determinerStatut(taux, 0), StatutAssiduite.aucuneSeance);
    });

    test('TC-04 Seuil critique exact (6/8 -> 75.0%, À surveiller)', () {
      final taux = AttendanceCalculator.calculerTauxPresence(6, 8);
      expect(taux, 75.0);
      expect(AttendanceCalculator.determinerStatut(taux, 8), StatutAssiduite.surveiller);
    });

    test('TC-05 Sous le seuil critique (5/7 -> 71.4%, Critique)', () {
      final taux = AttendanceCalculator.calculerTauxPresence(5, 7);
      expect(taux, 71.4);
      expect(AttendanceCalculator.determinerStatut(taux, 7), StatutAssiduite.critique);
    });

    test('TC-06 Seuil assidu franchi (7/8 -> 87.5%, Assidu)', () {
      final taux = AttendanceCalculator.calculerTauxPresence(7, 8);
      expect(taux, 87.5);
      expect(AttendanceCalculator.determinerStatut(taux, 8), StatutAssiduite.assidu);
    });

    test('TC-07 Arrondi à une décimale (2/3 -> 66.7%)', () {
      expect(AttendanceCalculator.calculerTauxPresence(2, 3), 66.7);
    });

    test('TC-08 Protection borne supérieure (10/8 -> 100.0%)', () {
      expect(AttendanceCalculator.calculerTauxPresence(10, 8), 100.0);
    });
  });
}
`,
  },
];
