import { useState } from 'react';
import { ExperimentDefinition } from '../../types/lab';
import { ApparatusSimulationCanvas } from './ApparatusSimulations';
import { computeLiveSimulation } from '../../utils/calculations';

interface Props {
  experiment: ExperimentDefinition;
}

export function ApparatusViewer({ experiment }: Props) {
  const [selectedId, setSelectedId] = useState<string>(experiment.apparatus[0]?.id ?? '');
  const selected = experiment.apparatus.find((a) => a.id === selectedId) || experiment.apparatus[0];

  const defaultParams: Record<string, number | string> = {};
  experiment.parameters.forEach((p) => {
    defaultParams[p.key] = p.type === 'select' && p.options?.length ? p.options[0].value : p.defaultValue;
  });
  const previewResult = computeLiveSimulation(experiment.id, defaultParams);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              Reference Apparatus Schematic · {experiment.standard}
            </span>
          </div>
          <div className="flex-1 min-h-[260px] flex items-center justify-center p-2">
            <ApparatusSimulationCanvas
              expId={experiment.id}
              params={defaultParams}
              result={previewResult}
              progress={0.45}
              isRunning={false}
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h3 className="text-base font-semibold text-navy-900 mb-3">
            Major Equipment &amp; Component Inspection
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Select any component below to inspect its engineering specification and laboratory function.
          </p>
          <div className="space-y-1.5 flex-1">
            {experiment.apparatus.map((item, idx) => {
              const isSelected = item.id === selected?.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors text-sm ${
                    isSelected
                      ? 'bg-navy-50 border-navy-700/40 text-navy-900 font-medium'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono text-xs text-teal-700 mr-2">0{idx + 1}.</span>
                  {item.name}
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="text-sm font-semibold text-navy-900">{selected.name}</div>
              <div className="text-xs font-mono text-teal-700 mt-0.5">{selected.specification}</div>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{selected.purpose}</p>
            </div>
          )}
        </div>
      </div>

      {/* Complete Specification Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h4 className="text-sm font-semibold text-navy-900">Complete Apparatus Schedule</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4 w-12">No.</th>
                <th className="py-2.5 px-4">Equipment / Instrument</th>
                <th className="py-2.5 px-4">Standard Specification</th>
                <th className="py-2.5 px-4">Function in Experiment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {experiment.apparatus.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4 font-medium text-navy-900">{item.name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">{item.specification}</td>
                  <td className="py-3 px-4 text-slate-600">{item.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
