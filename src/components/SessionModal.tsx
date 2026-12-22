import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Seance } from '../models/types';

interface SessionModalProps {
  open: boolean;
  editingSession: Seance | null;
  existingMatieres: string[];
  onClose: () => void;
  onSubmit: (
    data: Omit<Seance, 'id' | 'createdAt' | 'appelEffectue'>,
    existing?: Seance
  ) => Promise<void>;
}

export function SessionModal({
  open,
  editingSession,
  existingMatieres,
  onClose,
  onSubmit,
}: SessionModalProps) {
  const [matiere, setMatiere] = useState('');
  const [titre, setTitre] = useState('');
  const [dateSeance, setDateSeance] = useState('2026-12-22');
  const [heureDebut, setHeureDebut] = useState('08:30');
  const [heureFin, setHeureFin] = useState('10:30');
  const [salle, setSalle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingSession) {
      setMatiere(editingSession.matiere);
      setTitre(editingSession.titre);
      setDateSeance(editingSession.dateSeance);
      setHeureDebut(editingSession.heureDebut);
      setHeureFin(editingSession.heureFin);
      setSalle(editingSession.salle);
    } else {
      setMatiere(existingMatieres[0] ?? 'Développement Mobile');
      setTitre('');
      setDateSeance(new Date().toISOString().slice(0, 10));
      setHeureDebut('08:30');
      setHeureFin('10:30');
      setSalle('Salle 204');
    }
  }, [open, editingSession, existingMatieres]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matiere.trim() || !titre.trim() || !dateSeance) return;
    setSubmitting(true);
    try {
      await onSubmit(
        { matiere, titre, dateSeance, heureDebut, heureFin, salle },
        editingSession ?? undefined
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-modal-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="session-modal-title" className="text-base font-semibold text-slate-900">
            {editingSession ? 'Modifier la séance' : 'Nouvelle séance'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label htmlFor="sea-matiere" className="mb-1.5 block text-xs font-medium text-slate-700">
              Matière
            </label>
            <input
              id="sea-matiere"
              type="text"
              list="matieres-suggestions"
              required
              value={matiere}
              onChange={(e) => setMatiere(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              placeholder="Ex. Développement Mobile"
            />
            <datalist id="matieres-suggestions">
              {existingMatieres.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="sea-titre" className="mb-1.5 block text-xs font-medium text-slate-700">
              Intitulé de la séance
            </label>
            <input
              id="sea-titre"
              type="text"
              required
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              placeholder="Ex. TP Architecture MVVM & sqflite"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sea-date" className="mb-1.5 block text-xs font-medium text-slate-700">
                Date
              </label>
              <input
                id="sea-date"
                type="date"
                required
                value={dateSeance}
                onChange={(e) => setDateSeance(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>
            <div>
              <label htmlFor="sea-salle" className="mb-1.5 block text-xs font-medium text-slate-700">
                Salle
              </label>
              <input
                id="sea-salle"
                type="text"
                value={salle}
                onChange={(e) => setSalle(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                placeholder="Ex. Labo 2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="sea-debut" className="mb-1.5 block text-xs font-medium text-slate-700">
                Heure début
              </label>
              <input
                id="sea-debut"
                type="time"
                required
                value={heureDebut}
                onChange={(e) => setHeureDebut(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>
            <div>
              <label htmlFor="sea-fin" className="mb-1.5 block text-xs font-medium text-slate-700">
                Heure fin
              </label>
              <input
                id="sea-fin"
                type="time"
                required
                value={heureFin}
                onChange={(e) => setHeureFin(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {editingSession ? 'Enregistrer' : 'Créer la séance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
