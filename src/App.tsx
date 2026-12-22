import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Toast } from './components/Toast';
import { StudentModal } from './components/StudentModal';
import { SessionModal } from './components/SessionModal';
import { StudentDetailDrawer } from './components/StudentDetailDrawer';
import { DashboardView } from './views/DashboardView';
import { RollCallView } from './views/RollCallView';
import { StudentsView } from './views/StudentsView';
import { SessionsView } from './views/SessionsView';
import { RuleTestView } from './views/RuleTestView';
import { FlutterExportView } from './views/FlutterExportView';
import { useEduPresenceViewModel } from './viewmodels/useEduPresenceViewModel';
import type { Etudiant, NavSection, Seance, StatEtudiant } from './models/types';

export default function App() {
  const vm = useEduPresenceViewModel();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Etudiant | null>(null);

  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Seance | null>(null);

  const [selectedStatEtudiant, setSelectedStatEtudiant] = useState<StatEtudiant | null>(null);

  const pendingSeancesCount = vm.seances.filter((s) => !s.appelEffectue).length;

  const openSeanceAppel = (seanceId: number) => {
    vm.setSelectedSeanceId(seanceId);
    setActiveSection('appel');
  };

  const handleQuickRollCall = () => {
    const pending = vm.seances.find((s) => !s.appelEffectue);
    if (pending) {
      vm.setSelectedSeanceId(pending.id);
    }
    setActiveSection('appel');
  };

  const handleSaveStudent = async (
    data: Omit<Etudiant, 'id' | 'createdAt'>,
    id?: number
  ) => {
    if (id !== undefined) {
      await vm.updateEtudiant({ id, ...data });
    } else {
      await vm.addEtudiant(data);
    }
  };

  const handleSaveSession = async (
    data: Omit<Seance, 'id' | 'createdAt' | 'appelEffectue'>,
    existing?: Seance
  ) => {
    if (existing) {
      await vm.updateSeance({
        id: existing.id,
        appelEffectue: existing.appelEffectue,
        ...data,
      });
    } else {
      await vm.addSeance(data);
    }
  };

  // Sync open drawer with refreshed student stats after edits
  const activeDrawerStat = selectedStatEtudiant
    ? vm.stats.statsEtudiants.find(
        (s) => s.etudiant.id === selectedStatEtudiant.etudiant.id
      ) ?? null
    : null;

  return (
    <div className="flex min-h-screen bg-[#F6F7F9] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pendingSeancesCount={pendingSeancesCount}
        atRiskCount={vm.stats.nbCritiques}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onExportDb={vm.exportSqliteFile}
          onQuickRollCall={handleQuickRollCall}
        />

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {vm.loading ? (
            <div className="space-y-6" aria-busy="true">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                  />
                ))}
              </div>
              <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          ) : vm.error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
              <p className="font-semibold">Impossible d’ouvrir la base SQLite</p>
              <p className="mt-1">{vm.error}</p>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardView
                  stats={vm.stats}
                  storageSizeBytes={vm.storageSizeBytes}
                  onNavigate={setActiveSection}
                  onSelectEtudiant={setSelectedStatEtudiant}
                  onOpenSeanceAppel={openSeanceAppel}
                />
              )}

              {activeSection === 'appel' && (
                <RollCallView
                  etudiants={vm.etudiants}
                  seances={vm.seances}
                  presences={vm.presences}
                  groupes={vm.groupes}
                  selectedSeanceId={vm.selectedSeanceId}
                  onSelectSeance={vm.setSelectedSeanceId}
                  onSaveAppel={vm.saveAppel}
                  onOpenNewSession={() => {
                    setEditingSession(null);
                    setSessionModalOpen(true);
                  }}
                />
              )}

              {activeSection === 'etudiants' && (
                <StudentsView
                  statsEtudiants={vm.stats.statsEtudiants}
                  groupes={vm.groupes}
                  onAddStudent={() => {
                    setEditingStudent(null);
                    setStudentModalOpen(true);
                  }}
                  onEditStudent={(e) => {
                    setEditingStudent(e);
                    setStudentModalOpen(true);
                  }}
                  onDeleteStudent={(e) => {
                    void vm.deleteEtudiant(e);
                  }}
                  onSelectStudent={setSelectedStatEtudiant}
                />
              )}

              {activeSection === 'seances' && (
                <SessionsView
                  statsSeances={vm.stats.statsSeances}
                  matieres={vm.matieres}
                  onAddSession={() => {
                    setEditingSession(null);
                    setSessionModalOpen(true);
                  }}
                  onEditSession={(s) => {
                    setEditingSession(s);
                    setSessionModalOpen(true);
                  }}
                  onDeleteSession={(s) => {
                    void vm.deleteSeance(s);
                  }}
                  onOpenAppel={openSeanceAppel}
                />
              )}

              {activeSection === 'tests' && (
                <RuleTestView
                  ruleTestCases={vm.ruleTestCases}
                  statsEtudiants={vm.stats.statsEtudiants}
                  onResetDemoData={vm.resetDemoDatabase}
                />
              )}

              {activeSection === 'flutter' && <FlutterExportView />}
            </>
          )}
        </main>
      </div>

      <StudentModal
        open={studentModalOpen}
        editingStudent={editingStudent}
        existingGroups={vm.groupes}
        onClose={() => setStudentModalOpen(false)}
        onSubmit={handleSaveStudent}
      />

      <SessionModal
        open={sessionModalOpen}
        editingSession={editingSession}
        existingMatieres={vm.matieres}
        onClose={() => setSessionModalOpen(false)}
        onSubmit={handleSaveSession}
      />

      <StudentDetailDrawer
        stat={activeDrawerStat}
        onClose={() => setSelectedStatEtudiant(null)}
        loadHistorique={vm.getHistoriqueEtudiant}
      />

      <Toast toast={vm.toast} onDismiss={vm.dismissToast} />
    </div>
  );
}
