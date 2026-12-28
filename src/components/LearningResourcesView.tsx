import { useState } from 'react';
import { EXPERIMENTS } from '../data/experiments';

export function LearningResourcesView() {
  const [selectedExpId, setSelectedExpId] = useState(EXPERIMENTS[0].id);
  const exp = EXPERIMENTS.find((e) => e.id === selectedExpId) || EXPERIMENTS[0];

  return (
    <div className="space-y-6 animate-lab-fade">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Learning Resources &amp; Formula Reference</h1>
        <p className="text-sm text-slate-600 mt-1">
          Quick-access engineering equations, IS/ASTM standards, safety rules, troubleshooting guides, and field applications.
        </p>
      </div>

      {/* Master Formula Sheet */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-navy-900">Highway Engineering Master Formula Sheet</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Experiment</th>
                <th className="py-2.5 px-4">Standard</th>
                <th className="py-2.5 px-4">Governing Equation</th>
                <th className="py-2.5 px-4">Specification Benchmark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EXPERIMENTS.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-medium text-navy-900 whitespace-nowrap">
                    {item.code} · {item.shortTitle}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {item.standard}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-teal-800">
                    {item.equations[0]?.formula}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{item.performanceSpecLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deep-Dive Reference Explorer */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Experiment Study Guide</h2>
            <p className="text-xs text-slate-500">
              Inspect safety notes, common errors, troubleshooting, and practical pavement applications.
            </p>
          </div>
          <select
            value={selectedExpId}
            onChange={(e) => setSelectedExpId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm text-navy-900 bg-white"
          >
            {EXPERIMENTS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} — {e.shortTitle}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-sm">
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Key Scientific Terminology
              </h3>
              <dl className="space-y-2">
                {exp.variables.map((v) => (
                  <div key={v.symbol} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="font-mono font-semibold text-navy-900 text-xs">
                      {v.symbol} — {v.name} {v.unit ? `(${v.unit})` : ''}
                    </dt>
                    <dd className="text-xs text-slate-600 mt-0.5">{v.description}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Safety Guidance
              </h3>
              <ul className="list-disc pl-5 text-slate-700 space-y-1">
                {exp.safetyNotes.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Common Experimental Errors
              </h3>
              <ul className="list-disc pl-5 text-slate-700 space-y-1">
                {exp.commonErrors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Troubleshooting Guide
              </h3>
              <div className="space-y-2">
                {exp.troubleshooting.map((t, i) => (
                  <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white text-xs">
                    <div className="font-semibold text-navy-900">{t.issue}</div>
                    <div className="text-slate-600 mt-0.5">{t.fix}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Practical Highway Applications
              </h3>
              <ul className="list-disc pl-5 text-slate-700 space-y-1">
                {exp.applications.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
