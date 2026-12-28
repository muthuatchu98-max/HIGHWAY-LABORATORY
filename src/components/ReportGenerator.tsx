import { useState } from 'react';
import { Printer } from 'lucide-react';
import { EXPERIMENTS } from '../data/experiments';
import { ExperimentProgress, StudentProfile } from '../types/lab';
import { computeRowDerived, summarizeExperimentResults } from '../utils/calculations';
import { ExperimentGraphs } from './ExperimentGraphs';
import { fmtNum, formatShortDate } from '../utils/storage';

interface Props {
  initialExperimentId: string;
  student: StudentProfile;
  progressMap: Record<string, ExperimentProgress>;
  onUpdateStudent: (next: StudentProfile) => void;
  onLogPrinted: (expId: string, title: string) => void;
}

export function ReportGenerator({
  initialExperimentId,
  student,
  progressMap,
  onUpdateStudent,
  onLogPrinted,
}: Props) {
  const [selectedExpId, setSelectedExpId] = useState(initialExperimentId);
  const [includeViva, setIncludeViva] = useState(true);
  const [includeGraphs, setIncludeGraphs] = useState(true);
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));

  const experiment = EXPERIMENTS.find((e) => e.id === selectedExpId) || EXPERIMENTS[0];
  const prog = progressMap[experiment.id];
  const rows = prog?.observations || [];
  const summary = summarizeExperimentResults(experiment.id, rows);

  const handlePrint = () => {
    onLogPrinted(experiment.id, experiment.title);
    window.print();
  };

  return (
    <div className="space-y-6 animate-lab-fade">
      {/* Control Panel (hidden during print) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Student Lab Report Generator</h1>
            <p className="text-sm text-slate-600 mt-1">
              Populate student details and print or save a formatted A4 PDF report using your browser print dialog.
            </p>
          </div>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 whitespace-nowrap self-start"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Select Experiment</label>
            <select
              value={selectedExpId}
              onChange={(e) => setSelectedExpId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900 bg-white"
            >
              {EXPERIMENTS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.code} — {e.shortTitle}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Student Name</label>
            <input
              type="text"
              value={student.name}
              onChange={(e) => onUpdateStudent({ ...student, name: e.target.value })}
              placeholder="Enter full name"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Roll / Reg. Number</label>
            <input
              type="text"
              value={student.rollNumber}
              onChange={(e) => onUpdateStudent({ ...student, rollNumber: e.target.value })}
              placeholder="e.g., CE-2026-041"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Experiment Date</label>
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Institution</label>
            <input
              type="text"
              value={student.institution}
              onChange={(e) => onUpdateStudent({ ...student, institution: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Department</label>
            <input
              type="text"
              value={student.department}
              onChange={(e) => onUpdateStudent({ ...student, department: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Course / Subject</label>
            <input
              type="text"
              value={student.course}
              onChange={(e) => onUpdateStudent({ ...student, course: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900"
            />
          </div>
          <div className="flex items-end gap-4 pb-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeGraphs}
                onChange={(e) => setIncludeGraphs(e.target.checked)}
                className="accent-teal-600"
              />
              Graphs
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeViva}
                onChange={(e) => setIncludeViva(e.target.checked)}
                className="accent-teal-600"
              />
              Viva Q&amp;A
            </label>
          </div>
        </div>
      </section>

      {/* Printable Academic Report Document */}
      <article className="print-container bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
        {/* Letterhead */}
        <div className="border-b-2 border-navy-900 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-teal-700 uppercase tracking-wider">
              {student.institution}
            </div>
            <h2 className="text-xl font-bold text-navy-900 mt-1">{student.department}</h2>
            <div className="text-xs text-slate-600 mt-0.5">{student.course} · {student.semester}</div>
          </div>
          <div className="text-xs text-slate-600 sm:text-right font-mono">
            <div>{experiment.code} · {experiment.standard}</div>
            <div>Date: {formatShortDate(reportDate)}</div>
          </div>
        </div>

        {/* Student Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-200 rounded-lg p-3.5 bg-slate-50/70">
          <div>
            <div className="text-slate-500">Student Name</div>
            <div className="font-semibold text-navy-900 mt-0.5">{student.name || '________________'}</div>
          </div>
          <div>
            <div className="text-slate-500">Roll Number</div>
            <div className="font-mono font-semibold text-navy-900 mt-0.5">{student.rollNumber || '________________'}</div>
          </div>
          <div>
            <div className="text-slate-500">Trials Recorded</div>
            <div className="font-mono font-semibold text-navy-900 mt-0.5">{rows.length}</div>
          </div>
          <div>
            <div className="text-slate-500">Status</div>
            <div className="font-semibold text-navy-900 mt-0.5">
              {prog?.completed ? 'Completed' : 'Draft'}
            </div>
          </div>
        </div>

        {/* Title & Aim */}
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-navy-900">
            Experiment {experiment.number}: {experiment.title}
          </h3>
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-navy-900">Aim: </span>
            {experiment.purpose}
          </p>
        </div>

        {/* Objectives */}
        <div className="print-break-inside-avoid">
          <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1 mb-2">
            1. Objectives
          </h4>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            {experiment.objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </div>

        {/* Theory & Equations */}
        <div className="print-break-inside-avoid space-y-2">
          <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1">
            2. Theory &amp; Governing Equations
          </h4>
          {experiment.theoryParagraphs.map((t, i) => (
            <p key={i} className="text-sm text-slate-700 leading-relaxed">{t}</p>
          ))}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {experiment.equations.map((eq, i) => (
              <div key={i} className="p-2.5 border border-slate-200 rounded bg-slate-50 text-xs">
                <div className="font-semibold text-navy-900">{eq.title}</div>
                <div className="font-mono mt-0.5">{eq.formula}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Apparatus & Procedure */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-break-inside-avoid">
          <div>
            <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1 mb-2">
              3. Apparatus Used
            </h4>
            <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
              {experiment.apparatus.map((a) => (
                <li key={a.id}>
                  <span className="font-semibold text-navy-900">{a.name}</span> ({a.specification})
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1 mb-2">
              4. Procedure
            </h4>
            <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-1">
              {experiment.procedure.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ol>
          </div>
        </div>

        {/* Observation Table */}
        <div className="print-break-inside-avoid">
          <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1 mb-2">
            5. Observation Table
          </h4>
          {rows.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No experimental readings recorded yet for this experiment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1.5">Trial</th>
                    {experiment.columns.map((c) => (
                      <th key={c.key} className="border border-slate-300 px-2 py-1.5 whitespace-nowrap">
                        {c.label} {c.unit ? `(${c.unit})` : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const calc = computeRowDerived(experiment.id, r.values);
                    const merged = { ...r.values, ...calc };
                    return (
                      <tr key={r.id}>
                        <td className="border border-slate-300 px-2 py-1.5 font-mono text-center">
                          {r.trial}{r.isSample ? '*' : ''}
                        </td>
                        {experiment.columns.map((c) => (
                          <td key={c.key} className="border border-slate-300 px-2 py-1.5 font-mono tabular-nums">
                            {fmtNum(merged[c.key], c.precision ?? 2)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.some((r) => r.isSample) && (
                <p className="text-[10px] text-slate-500 mt-1">* Simulated reference reading</p>
              )}
            </div>
          )}
        </div>

        {/* Calculations & Results */}
        <div className="print-break-inside-avoid space-y-2">
          <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1">
            6. Calculations &amp; Results
          </h4>
          {summary.equationSteps.map((s, i) => (
            <div key={i} className="text-xs font-mono text-slate-700">
              <span className="font-sans font-semibold text-navy-900">{s.title}:</span> {s.substituted} = <strong>{s.result}</strong>
            </div>
          ))}
          <div className="p-3 border border-slate-200 rounded bg-slate-50 text-xs text-navy-900 mt-2">
            <strong>Final Result:</strong>{' '}
            {summary.primaryMean !== null
              ? `${experiment.primaryMetricLabel} = ${summary.primaryMean.toFixed(2)} ${experiment.primaryMetricUnit} — ${summary.evaluation.label}`
              : 'Pending observation readings.'}
          </div>
        </div>

        {/* Graphs */}
        {includeGraphs && rows.length > 0 && (
          <div className="print-page-break pt-2">
            <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1 mb-3">
              7. Scientific Graphs
            </h4>
            <ExperimentGraphs experiment={experiment} rows={rows} />
          </div>
        )}

        {/* Conclusion */}
        <div className="print-break-inside-avoid space-y-1.5">
          <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1">
            8. Conclusion
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {prog?.conclusion ||
              'No custom student conclusion written yet. Edit Step 11 (Conclusion) inside the experiment module to populate this section.'}
          </p>
        </div>

        {/* Viva Questions */}
        {includeViva && (
          <div className="print-break-inside-avoid space-y-2">
            <h4 className="text-sm font-bold text-navy-900 border-b border-slate-200 pb-1">
              9. Viva Voce Questions
            </h4>
            <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-2">
              {experiment.vivaQuestions.slice(0, 8).map((q) => (
                <li key={q.id}>
                  <div className="font-semibold text-navy-900">{q.question}</div>
                  <div className="text-slate-600 mt-0.5">{q.answer}</div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Signature line for physical submission */}
        <div className="pt-10 grid grid-cols-2 gap-12 text-xs text-slate-600 print-break-inside-avoid">
          <div className="border-t border-slate-400 pt-1.5">Student Signature</div>
          <div className="border-t border-slate-400 pt-1.5">Faculty Instructor / Lab In-Charge</div>
        </div>
      </article>
    </div>
  );
}
