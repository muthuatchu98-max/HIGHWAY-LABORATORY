import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { ExperimentDefinition, ExperimentProgress, ObservationRow, WorkflowStep } from '../types/lab';
import { computeLiveSimulation, EvaluationBadge, summarizeExperimentResults } from '../utils/calculations';
import { ApparatusSimulationCanvas } from './simulations/ApparatusSimulations';
import { ApparatusViewer } from './simulations/ApparatusViewer';
import { ObservationTable } from './ObservationTable';
import { ExperimentGraphs } from './ExperimentGraphs';

interface Props {
  experiment: ExperimentDefinition;
  progress: ExperimentProgress;
  onUpdateProgress: (patch: Partial<ExperimentProgress>) => void;
  onLogAction: (action: 'trial_recorded' | 'completed' | 'reset', detail: string) => void;
  onOpenReport: () => void;
  onBackDashboard: () => void;
}

const WORKFLOW_STEPS: { id: WorkflowStep; num: number; label: string }[] = [
  { id: 'introduction', num: 1, label: 'Introduction' },
  { id: 'objectives', num: 2, label: 'Objectives' },
  { id: 'theory', num: 3, label: 'Theory' },
  { id: 'apparatus', num: 4, label: 'Apparatus' },
  { id: 'procedure', num: 5, label: 'Procedure' },
  { id: 'simulation', num: 6, label: 'Simulation' },
  { id: 'observation', num: 7, label: 'Observation' },
  { id: 'calculations', num: 8, label: 'Calculations' },
  { id: 'graphs', num: 9, label: 'Graphs' },
  { id: 'results', num: 10, label: 'Results' },
  { id: 'conclusion', num: 11, label: 'Conclusion' },
  { id: 'viva', num: 12, label: 'Viva Voce' },
];

export function ExperimentWorkspace({
  experiment,
  progress,
  onUpdateProgress,
  onLogAction,
  onOpenReport,
  onBackDashboard,
}: Props) {
  const [step, setStep] = useState<WorkflowStep>('introduction');
  const [isRunning, setIsRunning] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);
  const [justRecorded, setJustRecorded] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  // Reset to Introduction when switching experiments
  useEffect(() => {
    setStep('introduction');
    setIsRunning(false);
    setAnimProgress(0);
  }, [experiment.id]);

  // Smooth compositor-friendly animation loop for apparatus simulation
  useEffect(() => {
    if (!isRunning) {
      lastTsRef.current = null;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      setAnimProgress((prev) => {
        const next = prev + dt * 0.24; // ~4.2 s full cycle
        if (next >= 1) {
          setIsRunning(false);
          return 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isRunning]);

  const simResult = useMemo(
    () => computeLiveSimulation(experiment.id, progress.simParams),
    [experiment.id, progress.simParams]
  );

  const summary = useMemo(
    () => summarizeExperimentResults(experiment.id, progress.observations),
    [experiment.id, progress.observations]
  );

  const stepIndex = WORKFLOW_STEPS.findIndex((s) => s.id === step);

  const handleParamChange = (key: string, value: number | string) => {
    onUpdateProgress({
      simParams: { ...progress.simParams, [key]: value },
    });
  };

  const handleRecordTrial = () => {
    const nextTrial = progress.observations.length
      ? Math.max(...progress.observations.map((r) => r.trial)) + 1
      : 1;
    const newRow: ObservationRow = {
      id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      trial: nextTrial,
      isSample: false,
      values: { ...simResult.rowValues },
    };
    onUpdateProgress({ observations: [...progress.observations, newRow] });
    onLogAction(
      'trial_recorded',
      `Recorded simulation trial #${nextTrial} (${simResult.readings[0]?.label}: ${simResult.readings[0]?.value.toFixed(simResult.readings[0]?.precision ?? 2)} ${simResult.readings[0]?.unit})`
    );
    setJustRecorded(true);
    setTimeout(() => setJustRecorded(false), 1600);
  };

  const toggleProcedureStep = (idx: number) => {
    const set = new Set(progress.checkedProcedureSteps);
    if (set.has(idx)) set.delete(idx);
    else set.add(idx);
    onUpdateProgress({ checkedProcedureSteps: Array.from(set) });
  };

  const toggleVivaAnswer = (id: string) => {
    const set = new Set(progress.revealedVivaIds);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    onUpdateProgress({ revealedVivaIds: Array.from(set) });
  };

  const toggleComplete = () => {
    const next = !progress.completed;
    onUpdateProgress({
      completed: next,
      completedAt: next ? new Date().toISOString() : undefined,
    });
    if (next) {
      onLogAction('completed', `Marked experiment completed (${progress.observations.length} trials recorded)`);
    }
  };

  const renderStatusText = (badge: EvaluationBadge) => {
    const tone =
      badge.status === 'pass'
        ? 'text-emerald-700'
        : badge.status === 'fail'
        ? 'text-rose-700'
        : badge.status === 'borderline'
        ? 'text-amber-700'
        : 'text-slate-600';
    const symbol =
      badge.status === 'pass'
        ? '✓'
        : badge.status === 'fail'
        ? '✕'
        : badge.status === 'borderline'
        ? '▲'
        : '•';
    return (
      <div className="space-y-0.5">
        <div className={`text-sm font-semibold ${tone}`}>
          <span className="mr-1.5" aria-hidden="true">{symbol}</span>
          {badge.label}
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{badge.detail}</p>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-lab-fade">
      {/* Experiment Header */}
      <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                onClick={onBackDashboard}
                className="text-teal-700 hover:underline font-medium"
              >
                Dashboard
              </button>
              <span aria-hidden="true">/</span>
              <span>{experiment.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-navy-900">{experiment.code}</span>
              <span aria-hidden="true">·</span>
              <span>{experiment.standard}</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              {experiment.title}
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
              {experiment.purpose}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              Lab Report
            </button>
            <button
              onClick={toggleComplete}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                progress.completed
                  ? 'bg-teal-600 text-white hover:bg-teal-700'
                  : 'bg-navy-900 text-white hover:bg-navy-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {progress.completed ? 'Completed' : 'Mark Complete'}
            </button>
          </div>
        </div>

        {/* 12-Step Horizontal Workflow Tabs */}
        <div className="mt-5 pt-4 border-t border-slate-100 overflow-x-auto pb-1">
          <div className="inline-flex items-center gap-1 min-w-max">
            {WORKFLOW_STEPS.map((ws) => {
              const active = step === ws.id;
              return (
                <button
                  key={ws.id}
                  onClick={() => setStep(ws.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                  }`}
                >
                  <span className={`font-mono mr-1 ${active ? 'text-teal-300' : 'text-slate-400'}`}>
                    {ws.num}.
                  </span>
                  {ws.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Active Workflow Step Content */}
      <section className="min-h-[380px]">
        {step === 'introduction' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-navy-900">1. Introduction &amp; Background</h2>
                <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                  {experiment.introduction.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-navy-900 mb-2">Practical Highway Relevance</h3>
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                  {experiment.practicalRelevance.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-slate-100">
                <img
                  src={experiment.image}
                  alt={experiment.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-3 flex-1">
                <div className="text-xs text-slate-500">Scientific Principle</div>
                <p className="text-sm text-slate-700 leading-relaxed">{experiment.principle}</p>
                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <span className="font-semibold text-navy-900">Specification: </span>
                  {experiment.performanceSpecLabel}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'objectives' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-navy-900">2. Learning Objectives</h2>
              <p className="text-sm text-slate-600 mt-1">
                Upon completing this virtual laboratory session, students will be able to:
              </p>
            </div>
            <ol className="space-y-3">
              {experiment.objectives.map((obj, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <span className="font-mono text-sm font-semibold text-teal-700 shrink-0 mt-0.5">
                    0{idx + 1}.
                  </span>
                  <span className="text-sm text-navy-900 leading-relaxed">{obj}</span>
                </li>
              ))}
            </ol>
            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1">Field Applications</div>
                <ul className="list-disc pl-5 text-slate-700 space-y-1">
                  {experiment.applications.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1">Target Compliance</div>
                <p className="text-slate-700">{experiment.performanceSpecLabel}</p>
              </div>
            </div>
          </div>
        )}

        {step === 'theory' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-semibold text-navy-900">3. Engineering Theory &amp; Equations</h2>
              <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {experiment.theoryParagraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <div className="pt-2 space-y-3">
                {experiment.equations.map((eq, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl bg-navy-50 border border-navy-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-navy-900">{eq.title}</div>
                      <p className="text-xs text-slate-600 mt-0.5">{eq.explanation}</p>
                    </div>
                    <div className="font-mono text-sm font-semibold text-navy-900 bg-white px-3 py-2 rounded-lg border border-slate-200 shrink-0">
                      {eq.formula}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-navy-900">Variable Definitions &amp; SI Units</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                      <th className="py-2.5 px-4 w-24">Symbol</th>
                      <th className="py-2.5 px-4">Quantity</th>
                      <th className="py-2.5 px-4 w-24">Unit</th>
                      <th className="py-2.5 px-4">Definition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {experiment.variables.map((v) => (
                      <tr key={v.symbol}>
                        <td className="py-2.5 px-4 font-mono font-semibold text-teal-700">{v.symbol}</td>
                        <td className="py-2.5 px-4 font-medium text-navy-900">{v.name}</td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600">{v.unit || '—'}</td>
                        <td className="py-2.5 px-4 text-slate-600">{v.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-navy-900">Scientific Assumptions</h3>
                <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                  {experiment.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-navy-900">Physical Interpretation &amp; Simulation Scope</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{experiment.physicalInterpretation}</p>
                <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{experiment.simulationLimitations}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'apparatus' && <ApparatusViewer experiment={experiment} />}

        {step === 'procedure' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-navy-900">5. Step-by-Step Procedure</h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {progress.checkedProcedureSteps.length} / {experiment.procedure.length} checked
                </span>
              </div>
              <ol className="space-y-2.5">
                {experiment.procedure.map((item, idx) => {
                  const checked = progress.checkedProcedureSteps.includes(idx);
                  return (
                    <li key={idx}>
                      <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProcedureStep(idx)}
                          className="mt-0.5 w-4 h-4 accent-teal-600 shrink-0"
                        />
                        <span className={`text-sm leading-relaxed ${checked ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                          <span className="font-mono text-xs text-navy-900 font-semibold mr-2">
                            {idx + 1}.
                          </span>
                          {item}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="lg:col-span-4 space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-navy-900 font-semibold text-sm">
                  <ShieldAlert className="w-4 h-4 text-teal-700" />
                  Safety Precautions
                </div>
                <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1.5">
                  {experiment.safetyNotes.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                <div className="font-semibold text-sm text-navy-900">Common Errors to Avoid</div>
                <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1.5">
                  {experiment.commonErrors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {step === 'simulation' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            {/* Main Interactive Stage */}
            <div className="xl:col-span-8 flex flex-col gap-4">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                  <div className="text-xs font-medium text-navy-900">
                    Interactive Simulation · {experiment.standard}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (animProgress >= 0.99) setAnimProgress(0);
                        setIsRunning((r) => !r);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-medium hover:bg-navy-800 whitespace-nowrap"
                    >
                      {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isRunning ? 'Pause' : animProgress > 0 && animProgress < 1 ? 'Resume' : 'Run Test'}
                    </button>
                    <button
                      onClick={() => {
                        setIsRunning(false);
                        setAnimProgress(0);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="p-2 sm:p-4 bg-slate-50 min-h-[280px] flex items-center justify-center">
                  <ApparatusSimulationCanvas
                    expId={experiment.id}
                    params={progress.simParams}
                    result={simResult}
                    progress={animProgress}
                    isRunning={isRunning}
                  />
                </div>

                {/* Progress Scrubber */}
                <div className="px-5 py-3 border-t border-slate-200 bg-white flex items-center gap-4">
                  <span className="text-xs text-slate-500 whitespace-nowrap">Test Cycle</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={animProgress}
                    onChange={(e) => {
                      setIsRunning(false);
                      setAnimProgress(parseFloat(e.target.value));
                    }}
                    className="lab-slider flex-1"
                    aria-label="Simulation cycle progress"
                  />
                  <span className="font-mono text-xs tabular-nums text-navy-900 w-10 text-right">
                    {Math.round(animProgress * 100)}%
                  </span>
                </div>
              </div>

              {/* Digital Instrument Readout Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {simResult.readings.map((r) => (
                  <div key={r.label} className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-xs text-slate-500 truncate">{r.label}</div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="font-mono text-xl font-semibold tabular-nums text-navy-900">
                        {r.value.toFixed(r.precision ?? 2)}
                      </span>
                      {r.unit && (
                        <span className="text-xs font-mono text-slate-500">{r.unit}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Control Panel */}
            <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
              <h3 className="text-base font-semibold text-navy-900">Control Parameters</h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Adjust variables to observe live apparatus behavior and calculated outputs.
              </p>

              <div className="space-y-4 flex-1">
                {experiment.parameters.map((param) => {
                  const rawVal = progress.simParams[param.key] ?? param.defaultValue;
                  if (param.type === 'select' && param.options) {
                    return (
                      <div key={param.key} className="space-y-1.5">
                        <label
                          htmlFor={`param-${param.key}`}
                          className="block text-xs font-medium text-navy-900"
                        >
                          {param.label}
                        </label>
                        <select
                          id={`param-${param.key}`}
                          value={String(rawVal)}
                          onChange={(e) => {
                            const opt = param.options?.find((o) => String(o.value) === e.target.value);
                            handleParamChange(param.key, opt ? opt.value : e.target.value);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                        >
                          {param.options.map((o) => (
                            <option key={String(o.value)} value={String(o.value)}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  const numVal = Number(rawVal);
                  return (
                    <div key={param.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`param-${param.key}`}
                          className="text-xs font-medium text-navy-900"
                        >
                          {param.label}
                        </label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={numVal}
                            min={param.min}
                            max={param.max}
                            step={param.step}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              if (!Number.isFinite(parsed)) return;
                              handleParamChange(
                                param.key,
                                Math.min(param.max, Math.max(param.min, parsed))
                              );
                            }}
                            className="w-16 px-1.5 py-0.5 text-right font-mono tabular-nums text-xs border border-slate-300 rounded text-navy-900"
                          />
                          {param.unit && (
                            <span className="text-xs font-mono text-slate-500 w-9">{param.unit}</span>
                          )}
                        </div>
                      </div>
                      <input
                        id={`param-${param.key}`}
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        value={numVal}
                        onChange={(e) => handleParamChange(param.key, parseFloat(e.target.value))}
                        className="lab-slider"
                      />
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>{param.min} {param.unit}</span>
                        <span>{param.max} {param.unit}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                {renderStatusText(simResult.status)}
                <p className="text-xs text-slate-600 leading-relaxed">{simResult.interpretation}</p>

                <button
                  onClick={handleRecordTrial}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  {justRecorded
                    ? `Recorded Trial #${progress.observations.length}`
                    : 'Record Trial to Table'}
                </button>
                <p className="text-[11px] text-slate-500 text-center">
                  Simplified educational mathematical model · {progress.observations.length} trials saved
                </p>
              </div>
            </aside>
          </div>
        )}

        {step === 'observation' && (
          <ObservationTable
            experiment={experiment}
            rows={progress.observations}
            onChangeRows={(next) => onUpdateProgress({ observations: next })}
            onLogAction={(detail) => onLogAction('trial_recorded', detail)}
          />
        )}

        {step === 'calculations' && (
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-semibold text-navy-900">8. Automated Engineering Calculations</h2>
              {summary.primaryMean === null ? (
                <p className="text-sm text-slate-500">
                  No observation readings yet. Record trials in the Simulation step or load reference data in the Observation table to inspect step-by-step substitutions.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-navy-50 border border-navy-100">
                      <div className="text-xs text-slate-600">{experiment.primaryMetricLabel}</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-navy-900">
                        {summary.primaryMean.toFixed(experiment.id === 'exp-2' || experiment.id === 'exp-7' ? 3 : 2)}{' '}
                        <span className="text-xs font-normal text-slate-500">{experiment.primaryMetricUnit}</span>
                      </div>
                      {summary.primaryStdDev !== null && (
                        <div className="text-xs font-mono text-slate-500 mt-0.5">
                          SD: ±{summary.primaryStdDev.toFixed(3)}
                        </div>
                      )}
                    </div>
                    {summary.secondaryMetrics.map((m) => (
                      <div key={m.label} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs text-slate-500">{m.label}</div>
                        <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-navy-900">
                          {m.value}{' '}
                          {m.unit && <span className="text-xs font-normal text-slate-500">{m.unit}</span>}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 space-y-3">
                    <h3 className="text-sm font-semibold text-navy-900">Worked Substitution (Trial 1)</h3>
                    {summary.equationSteps.map((eq, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center md:justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-navy-900">{eq.title}</div>
                          <div className="font-mono text-xs text-slate-600 mt-1">{eq.substituted}</div>
                        </div>
                        <div className="font-mono text-sm font-semibold text-teal-800 shrink-0">
                          = {eq.result}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {step === 'graphs' && (
          <ExperimentGraphs experiment={experiment} rows={progress.observations} />
        )}

        {step === 'results' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-navy-900">10. Results Summary &amp; Specification Check</h2>
              <p className="text-sm text-slate-600 mt-1">{experiment.performanceSpecLabel}</p>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
              {renderStatusText(summary.evaluation)}
            </div>

            {summary.primaryMean !== null && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200">
                  <div className="text-xs text-slate-500">{experiment.primaryMetricLabel}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-navy-900">
                    {summary.primaryMean.toFixed(experiment.id === 'exp-2' || experiment.id === 'exp-7' ? 3 : 2)}{' '}
                    <span className="text-xs font-normal text-slate-500">{experiment.primaryMetricUnit}</span>
                  </div>
                </div>
                {summary.secondaryMetrics.map((m) => (
                  <div key={m.label} className="p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500">{m.label}</div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-navy-900">
                      {m.value}{' '}
                      {m.unit && <span className="text-xs font-normal text-slate-500">{m.unit}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={toggleComplete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
              >
                <CheckCircle2 className="w-4 h-4" />
                {progress.completed ? 'Marked as Completed' : 'Mark Experiment Complete'}
              </button>
              <button
                onClick={onOpenReport}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-navy-900 hover:bg-slate-50"
              >
                <FileText className="w-4 h-4" />
                Generate Printable Report
              </button>
            </div>
          </div>
        )}

        {step === 'conclusion' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-navy-900">11. Student Conclusion</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Write your engineering inference based on the observed data and specification check. Saved automatically for your Lab Report.
                </p>
              </div>
              {summary.primaryMean !== null && (
                <button
                  onClick={() =>
                    onUpdateProgress({
                      conclusion: `Based on ${progress.observations.length} recorded trials in ${experiment.title} (${experiment.standard}), the ${experiment.primaryMetricLabel.toLowerCase()} was found to be ${summary.primaryMean!.toFixed(2)} ${experiment.primaryMetricUnit}. Evaluation: ${summary.evaluation.label}. ${summary.evaluation.detail}`,
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-navy-900 hover:bg-slate-50 whitespace-nowrap"
                >
                  Insert Draft from Results
                </button>
              )}
            </div>
            <textarea
              rows={8}
              value={progress.conclusion}
              onChange={(e) => onUpdateProgress({ conclusion: e.target.value })}
              placeholder="Summarize key findings, compare against standard limits, note possible experimental error sources, and state practical pavement engineering implications..."
              className="w-full p-4 rounded-xl border border-slate-300 text-sm text-navy-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600/40"
            />
          </div>
        )}

        {step === 'viva' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-navy-900">
                  12. Viva Voce Review ({experiment.vivaQuestions.length} Questions)
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Click any question to reveal or hide its model engineering answer.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    onUpdateProgress({
                      revealedVivaIds: experiment.vivaQuestions.map((q) => q.id),
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Reveal All
                </button>
                <button
                  onClick={() => onUpdateProgress({ revealedVivaIds: [] })}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Hide All
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {experiment.vivaQuestions.map((q, idx) => {
                const open = progress.revealedVivaIds.includes(q.id);
                return (
                  <div key={q.id} className="bg-white">
                    <button
                      onClick={() => toggleVivaAnswer(q.id)}
                      className="w-full px-5 py-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          <span className="font-mono text-navy-900 mr-1.5">Q{idx + 1}.</span>
                          <span>{q.topic}</span>
                        </div>
                        <div className="text-sm font-medium text-navy-900">{q.question}</div>
                      </div>
                      <span className="text-xs font-medium text-teal-700 inline-flex items-center gap-1 shrink-0 mt-1">
                        {open ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {open ? 'Hide' : 'Answer'}
                      </span>
                    </button>
                    {open && (
                      <div className="px-5 pb-4 pt-1 text-sm text-slate-700 bg-teal-50/40 leading-relaxed">
                        {q.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Step Navigation */}
      <footer className="flex items-center justify-between pt-2 pb-6 no-print">
        <button
          onClick={() => stepIndex > 0 && setStep(WORKFLOW_STEPS[stepIndex - 1].id)}
          disabled={stepIndex === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous Step
        </button>
        <span className="text-xs font-mono text-slate-500 hidden sm:inline">
          Step {stepIndex + 1} of {WORKFLOW_STEPS.length}
        </span>
        <button
          onClick={() =>
            stepIndex < WORKFLOW_STEPS.length - 1 && setStep(WORKFLOW_STEPS[stepIndex + 1].id)
          }
          disabled={stepIndex === WORKFLOW_STEPS.length - 1}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 disabled:opacity-40 whitespace-nowrap"
        >
          Next Step
          <ArrowRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
