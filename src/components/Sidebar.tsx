import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Code2,
  FlaskConical,
  Users,
  X,
} from 'lucide-react';
import type { NavSection } from '../models/types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingSeancesCount: number;
  atRiskCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: 'dashboard', label: 'Tableau de bord', icon: BarChart3 },
  { id: 'appel', label: 'Appel des présences', icon: CheckSquare },
  { id: 'etudiants', label: 'Étudiants', icon: Users },
  { id: 'seances', label: 'Séances', icon: CalendarDays },
  { id: 'tests', label: 'Tests de règle', icon: FlaskConical },
  { id: 'flutter', label: 'Projet Flutter', icon: Code2 },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  pendingSeancesCount,
  atRiskCount,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
              <BookOpen className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              edu_presence
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Navigation principale">
          <p className="mb-2 px-3 text-[11px] font-medium text-slate-500">
            Gestion des présences
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.slice(0, 4).map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const count =
                item.id === 'appel'
                  ? pendingSeancesCount
                  : item.id === 'etudiants'
                    ? atRiskCount
                    : 0;

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count > 0 && (
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          item.id === 'etudiants' ? 'text-red-700' : 'text-[#1D4ED8]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="mb-2 mt-7 px-3 text-[11px] font-medium text-slate-500">
            Qualité &amp; code source
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.slice(4).map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-slate-200 px-5 py-4">
          <p className="text-xs font-medium text-slate-700">Persistance SQLite locale</p>
          <p className="mt-1 text-xs text-slate-500">
            Architecture MVVM · Données conservées après fermeture
          </p>
        </div>
      </aside>
    </>
  );
}
