import { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { EXPERIMENT_CATEGORIES, EXPERIMENTS, HERO_LAB_IMAGE } from '../data/experiments';
import { ExperimentCategoryId, ExperimentProgress, HistoryEntry, NavView } from '../types/lab';
import { formatDateTime } from '../utils/storage';

interface Props {
  progressMap: Record<string, ExperimentProgress>;
  history: HistoryEntry[];
  onStartExperiment: (expId: string) => void;
  onNavigate: (view: NavView) => void;
}

export function Dashboard({ progressMap, history, onStartExperiment, onNavigate }: Props) {
  const [filter, setFilter] = useState<'all' | ExperimentCategoryId>('all');

  const completedCount = EXPERIMENTS.filter((e) => progressMap[e.id]?.completed).length;
  const totalTrials = EXPERIMENTS.reduce(
    (sum, e) => sum + (progressMap[e.id]?.observations.length || 0),
    0
  );
  const inProgressCount = EXPERIMENTS.filter(
    (e) =>
      !progressMap[e.id]?.completed &&
      ((progressMap[e.id]?.observations.length || 0) > 0 || progressMap[e.id]?.openedAt)
  ).length;

  const filteredExperiments =
    filter === 'all' ? EXPERIMENTS : EXPERIMENTS.filter((e) => e.category === filter);

  return (
    <div className="space-y-8 animate-lab-fade">
      {/* Hero Banner Split */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-teal-700 tracking-wide">
                Department of Civil Engineering · CE-304
              </p>
              <h1 className="mt-2.5 text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight leading-tight">
                Highway Engineering Virtual Laboratory
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Interactive browser-based simulation platform covering all 10 prescribed tests on
                road aggregates, paving bitumen, and bituminous mixes. Perform experiments with live
                instrument readouts, record observation tables, generate scientific graphs, and print
                formatted laboratory reports.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onStartExperiment('exp-1')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 transition-colors whitespace-nowrap"
              >
                Start Experiment 01
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('reports')}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Lab Report Generator
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 relative min-h-[220px] bg-slate-100">
            <img
              src={HERO_LAB_IMAGE}
              alt="Civil engineering highway materials laboratory with Marshall press and test sieves"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4-Column Summary Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Experiments</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums text-navy-900">
            {EXPERIMENTS.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">3 laboratory modules</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Completed</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums text-teal-700">
            {completedCount} / {EXPERIMENTS.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {Math.round((completedCount / EXPERIMENTS.length) * 100)}% syllabus progress
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">In Progress</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums text-navy-900">
            {inProgressCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Active sessions saved</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Recorded Trials</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums text-navy-900">
            {totalTrials}
          </div>
          <div className="mt-1 text-xs text-slate-500">Stored in browser</div>
        </div>
      </section>

      {/* Experiment Directory with Filter Tabs */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-bold text-navy-900">Laboratory Experiments</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Select any module to open its 12-step simulation, calculation, and report workflow.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              All ({EXPERIMENTS.length})
            </button>
            {EXPERIMENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setFilter(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === cat.id
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {cat.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredExperiments.map((exp) => {
            const p = progressMap[exp.id];
            const trials = p?.observations.length || 0;
            const isDone = Boolean(p?.completed);
            return (
              <article
                key={exp.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-navy-700/40 transition-colors"
              >
                <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                  <img
                    src={exp.image}
                    alt={exp.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span className="font-mono text-navy-900 font-medium">{exp.code}</span>
                    <span className="truncate">{exp.standard}</span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-navy-900 leading-snug">
                    {exp.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {exp.summary}
                  </p>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-slate-100">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      {isDone ? (
                        <span className="text-teal-700 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Completed
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums">
                          {trials} {trials === 1 ? 'trial' : 'trials'}
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{exp.durationLabel}</span>
                    </div>
                    <button
                      onClick={() => onStartExperiment(exp.id)}
                      className="text-xs font-semibold text-navy-900 hover:text-teal-700 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      Open Lab
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Recent Activity + Instructions & Safety */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-navy-900">Recent Experiment Activity</h2>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
            >
              View full history
            </button>
          </div>
          {history.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-sm text-slate-500">
              <p>No laboratory activity recorded yet.</p>
              <p className="text-xs mt-1">
                Open any experiment above to start simulating and logging trials.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {history.slice(0, 6).map((h) => (
                <li key={h.id} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <button
                      onClick={() => onStartExperiment(h.experimentId)}
                      className="text-sm font-medium text-navy-900 hover:text-teal-700 text-left truncate block"
                    >
                      {h.experimentTitle}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5">{h.detail}</p>
                  </div>
                  <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">
                    {formatDateTime(h.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-navy-900">
            <ShieldAlert className="w-4 h-4 text-teal-700 shrink-0" />
            <h2 className="text-base font-semibold">Student Instructions &amp; Lab Safety</h2>
          </div>
          <ol className="text-sm text-slate-600 space-y-2 list-decimal pl-5 leading-relaxed">
            <li>Review Theory, Governing Equations, and Apparatus before launching each simulation.</li>
            <li>Adjust controls inside standard IS / ASTM operating ranges and click Record Trial to populate the Observation Table.</li>
            <li>Inspect dynamically calculated values and generated charts; complete your Conclusion and Viva Voce review.</li>
            <li>Generate a print-ready Lab Report (PDF) from the Student Lab Reports panel.</li>
          </ol>
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-navy-900">Physical Lab Safety Reminder: </span>
            Always wear heat-resistant gloves and eye protection when handling heated bitumen (150–170 °C), operate solvent centrifuge extractors inside fume hoods, and keep hands clear of drop hammers and rotating drum drives.
          </div>
        </div>
      </section>
    </div>
  );
}
