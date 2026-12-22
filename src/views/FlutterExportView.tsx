import { useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import {
  FLUTTER_PROJECT_FILES,
  type FlutterProjectFile,
} from '../data/flutterProjectFiles';

const CATEGORIES: Array<FlutterProjectFile['category']> = [
  'Config',
  'Domain & Models',
  'Data (SQLite)',
  'ViewModel',
  'Views',
  'Tests',
];

export function FlutterExportView() {
  const [selectedPath, setSelectedPath] = useState(FLUTTER_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const activeFile =
    FLUTTER_PROJECT_FILES.find((f) => f.path === selectedPath) ?? FLUTTER_PROJECT_FILES[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadZip = async () => {
    setExporting(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('edu_presence');
      for (const file of FLUTTER_PROJECT_FILES) {
        root?.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'edu_presence_flutter_mvvm.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Code source complet Flutter (edu_presence)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {FLUTTER_PROJECT_FILES.length} fichiers prêts à exécuter · Architecture MVVM (Provider) · Persistance sqflite · Graphiques fl_chart · Tests flutter_test
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void handleDownloadZip()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Création du ZIP...' : 'Télécharger edu_presence.zip'}
        </button>
      </section>

      <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
        {/* File tree */}
        <div className="border-b border-slate-200 bg-slate-50/70 p-4 lg:col-span-4 lg:border-b-0 lg:border-r">
          <p className="mb-3 font-mono text-xs font-semibold text-slate-700">edu_presence/</p>
          <div className="space-y-4">
            {CATEGORIES.map((category) => {
              const files = FLUTTER_PROJECT_FILES.filter((f) => f.category === category);
              return (
                <div key={category}>
                  <p className="mb-1.5 text-[11px] font-medium text-slate-500">{category}</p>
                  <ul className="space-y-0.5">
                    {files.map((file) => {
                      const active = file.path === selectedPath;
                      return (
                        <li key={file.path}>
                          <button
                            type="button"
                            onClick={() => setSelectedPath(file.path)}
                            className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left font-mono text-xs transition-colors ${
                              active
                                ? 'bg-[#EFF6FF] font-medium text-[#1D4ED8]'
                                : 'text-slate-700 hover:bg-slate-200/60'
                            }`}
                          >
                            <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            <span className="truncate">{file.path}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Code preview */}
        <div className="flex min-w-0 flex-col lg:col-span-8">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <span className="truncate font-mono text-xs font-medium text-slate-800">
              {activeFile.path}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copier
                </>
              )}
            </button>
          </div>
          <div className="max-h-[600px] overflow-auto bg-[#0F172A] p-4 text-slate-100">
            <pre className="font-mono text-[12px] leading-relaxed">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
