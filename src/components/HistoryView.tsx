import { ArrowRight, Trash2 } from 'lucide-react';
import { EXPERIMENTS } from '../data/experiments';
import { ExperimentProgress, HistoryEntry } from '../types/lab';
import { summarizeExperimentResults } from '../utils/calculations';
import { formatDateTime, formatShortDate } from '../utils/storage';

interface Props {
  progressMap: Record<string, ExperimentProgress>;
  history: HistoryEntry[];
  onOpenExperiment: (expId: string) => void;
  onClearHistory: () => void;
}

export function HistoryView({ progressMap, history, onOpenExperiment, onClearHistory }: Props) {
  return (
    <div className="space-y-6 animate-lab-fade">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Experiment History</h1>
          <p className="text-sm text-slate-600 mt-1">
            Track completed modules, recorded trial counts, latest key results, and revisit any experiment directly.
          </p>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:text-rose-700 hover:border-rose-200 whitespace-nowrap self-start"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Activity Log
          </button>
        )}
      </div>

      {/* Per-Experiment Status Overview */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-navy-900">Syllabus Progress Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">Code</th>
                <th className="py-2.5 px-4">Experiment</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Trials</th>
                <th className="py-2.5 px-4">Recorded Key Result</th>
                <th className="py-2.5 px-4">Last Visited</th>
                <th className="py-2.5 px-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EXPERIMENTS.map((exp) => {
                const prog = progressMap[exp.id];
                const rows = prog?.observations || [];
                const summary = summarizeExperimentResults(exp.id, rows);
                const statusLabel = prog?.completed
                  ? 'Completed'
                  : rows.length > 0 || prog?.openedAt
                  ? 'In Progress'
                  : 'Not Started';
                return (
                  <tr key={exp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-navy-900">{exp.code}</td>
                    <td className="py-3 px-4 font-medium text-navy-900">{exp.shortTitle}</td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          prog?.completed
                            ? 'text-teal-700 font-semibold'
                            : rows.length > 0
                            ? 'text-navy-700 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {statusLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                      {rows.length}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                      {summary.primaryMean !== null
                        ? `${summary.primaryMean.toFixed(exp.id === 'exp-2' || exp.id === 'exp-7' ? 3 : 2)} ${exp.primaryMetricUnit}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      {formatShortDate(prog?.lastVisitedAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onOpenExperiment(exp.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
                      >
                        Revisit
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chronological Activity Log */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-navy-900">Activity Timeline</h2>
        </div>
        {history.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No session actions logged yet. Open experiments, record trials, or generate reports to populate this log.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {history.map((h) => (
              <li key={h.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <div>
                  <button
                    onClick={() => onOpenExperiment(h.experimentId)}
                    className="text-sm font-medium text-navy-900 hover:text-teal-700"
                  >
                    {h.experimentTitle}
                  </button>
                  <p className="text-xs text-slate-600">{h.detail}</p>
                </div>
                <span className="text-xs font-mono text-slate-400 shrink-0">
                  {formatDateTime(h.timestamp)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
