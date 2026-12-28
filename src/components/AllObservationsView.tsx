import { Download, ExternalLink } from 'lucide-react';
import { EXPERIMENTS } from '../data/experiments';
import { ExperimentProgress } from '../types/lab';
import { computeRowDerived, summarizeExperimentResults } from '../utils/calculations';
import { exportObservationsToCSV } from '../utils/storage';

interface Props {
  progressMap: Record<string, ExperimentProgress>;
  onOpenExperiment: (expId: string) => void;
}

export function AllObservationsView({ progressMap, onOpenExperiment }: Props) {
  const totalTrials = EXPERIMENTS.reduce(
    (s, e) => s + (progressMap[e.id]?.observations.length || 0),
    0
  );

  return (
    <div className="space-y-6 animate-lab-fade">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Observation Records</h1>
        <p className="text-sm text-slate-600 mt-1">
          Central directory of all recorded experimental datasets ({totalTrials} total trials saved locally in browser storage).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EXPERIMENTS.map((exp) => {
          const rows = progressMap[exp.id]?.observations || [];
          const summary = summarizeExperimentResults(exp.id, rows);
          return (
            <div key={exp.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    {exp.code} · {exp.standard}
                  </div>
                  <h2 className="text-sm font-semibold text-navy-900 mt-1">{exp.title}</h2>
                </div>
                <span className="font-mono text-xs tabular-nums text-teal-700 font-semibold whitespace-nowrap">
                  {rows.length} {rows.length === 1 ? 'trial' : 'trials'}
                </span>
              </div>

              <div className="mt-3 text-xs text-slate-600 flex-1">
                {summary.primaryMean !== null ? (
                  <>
                    <span className="text-slate-500">{exp.primaryMetricLabel}: </span>
                    <span className="font-mono font-semibold text-navy-900">
                      {summary.primaryMean.toFixed(exp.id === 'exp-2' || exp.id === 'exp-7' ? 3 : 2)}{' '}
                      {exp.primaryMetricUnit}
                    </span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>{summary.evaluation.label}</span>
                  </>
                ) : (
                  <span className="text-slate-400">No readings recorded yet.</span>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-3">
                <button
                  onClick={() => onOpenExperiment(exp.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-teal-700 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Module
                </button>
                <button
                  onClick={() =>
                    exportObservationsToCSV(exp, rows, (vals) => computeRowDerived(exp.id, vals))
                  }
                  disabled={rows.length === 0}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 disabled:opacity-40 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
