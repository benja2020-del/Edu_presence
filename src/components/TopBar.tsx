import { Download, Menu, Plus } from 'lucide-react';
import type { NavSection } from '../models/types';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onExportDb: () => void;
  onQuickRollCall: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Tableau de bord',
  appel: 'Appel des présences',
  etudiants: 'Étudiants',
  seances: 'Séances',
  tests: 'Tests de règle',
  flutter: 'Projet Flutter (MVVM)',
};

export function TopBar({
  activeSection,
  onOpenMobileMenu,
  onExportDb,
  onQuickRollCall,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-500 sm:inline whitespace-nowrap">edu_presence</span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="truncate font-semibold text-slate-900 whitespace-nowrap">
            {SECTION_TITLES[activeSection]}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onExportDb}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Exporter SQLite</span>
          <span className="sm:hidden">.db</span>
        </button>
        <button
          type="button"
          onClick={onQuickRollCall}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span>Faire l’appel</span>
        </button>
      </div>
    </header>
  );
}
