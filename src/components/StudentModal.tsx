import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Etudiant } from '../models/types';

interface StudentModalProps {
  open: boolean;
  editingStudent: Etudiant | null;
  existingGroups: string[];
  onClose: () => void;
  onSubmit: (data: Omit<Etudiant, 'id' | 'createdAt'>, id?: number) => Promise<void>;
}

export function StudentModal({
  open,
  editingStudent,
  existingGroups,
  onClose,
  onSubmit,
}: StudentModalProps) {
  const [matricule, setMatricule] = useState('');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [groupe, setGroupe] = useState('L3-INFO-A');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingStudent) {
      setMatricule(editingStudent.matricule);
      setNom(editingStudent.nom);
      setPrenom(editingStudent.prenom);
      setGroupe(editingStudent.groupe);
      setEmail(editingStudent.email);
    } else {
      const rand = Math.floor(100 + Math.random() * 899);
      setMatricule(`ETU-2026-${rand}`);
      setNom('');
      setPrenom('');
      setGroupe(existingGroups[0] ?? 'L3-INFO-A');
      setEmail('');
    }
  }, [open, editingStudent, existingGroups]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matricule.trim() || !nom.trim() || !prenom.trim() || !groupe.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit(
        { matricule, nom, prenom, groupe, email },
        editingStudent?.id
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
        aria-labelledby="student-modal-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="student-modal-title" className="text-base font-semibold text-slate-900">
            {editingStudent ? 'Modifier l’étudiant' : 'Ajouter un étudiant'}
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
            <label htmlFor="stu-matricule" className="mb-1.5 block text-xs font-medium text-slate-700">
              Matricule
            </label>
            <input
              id="stu-matricule"
              type="text"
              required
              value={matricule}
              onChange={(e) => setMatricule(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              placeholder="ETU-2026-013"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="stu-prenom" className="mb-1.5 block text-xs font-medium text-slate-700">
                Prénom
              </label>
              <input
                id="stu-prenom"
                type="text"
                required
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                placeholder="Ex. Sarah"
              />
            </div>
            <div>
              <label htmlFor="stu-nom" className="mb-1.5 block text-xs font-medium text-slate-700">
                Nom
              </label>
              <input
                id="stu-nom"
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                placeholder="Ex. Dupont"
              />
            </div>
          </div>

          <div>
            <label htmlFor="stu-groupe" className="mb-1.5 block text-xs font-medium text-slate-700">
              Groupe / Promotion
            </label>
            <input
              id="stu-groupe"
              type="text"
              list="groupes-suggestions"
              required
              value={groupe}
              onChange={(e) => setGroupe(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              placeholder="Ex. L3-INFO-A"
            />
            <datalist id="groupes-suggestions">
              {existingGroups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="stu-email" className="mb-1.5 block text-xs font-medium text-slate-700">
              Adresse e-mail
            </label>
            <input
              id="stu-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              placeholder="sarah.dupont@univ.edu"
            />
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
              {editingStudent ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
