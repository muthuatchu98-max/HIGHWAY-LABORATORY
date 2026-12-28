import { useState } from 'react';
import { Download, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { ExperimentDefinition, ObservationRow } from '../types/lab';
import { computeRowDerived } from '../utils/calculations';
import { exportObservationsToCSV, fmtNum } from '../utils/storage';

interface Props {
  experiment: ExperimentDefinition;
  rows: ObservationRow[];
  onChangeRows: (next: ObservationRow[]) => void;
  onLogAction: (detail: string) => void;
}

export function ObservationTable({ experiment, rows, onChangeRows, onLogAction }: Props) {
  const [editingCell, setEditingCell] = useState<{ rowId: string; key: string } | null>(null);
  const measuredCols = experiment.columns.filter((c) => c.kind === 'measured');
  const calculatedCols = experiment.columns.filter((c) => c.kind === 'calculated');
  const hasSampleData = rows.some((r) => r.isSample);

  const handleAddBlank = () => {
    const template = experiment.defaultSampleRows[0]?.values || {};
    const values: Record<string, number> = {};
    measuredCols.forEach((c) => {
      values[c.key] = template[c.key] ?? c.min ?? 0;
    });
    // Preserve non-column constants like gsb/gb for Marshall mix design
    Object.keys(template).forEach((k) => {
      if (values[k] === undefined) values[k] = template[k];
    });
    const nextTrial = rows.length ? Math.max(...rows.map((r) => r.trial)) + 1 : 1;
    onChangeRows([
      ...rows,
      { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, trial: nextTrial, values },
    ]);
    onLogAction(`Added manual trial #${nextTrial} in observation table`);
  };

  const handleLoadSample = () => {
    const seeded: ObservationRow[] = experiment.defaultSampleRows.map((sr, i) => ({
      id: `sample-${experiment.id}-${i}-${Date.now()}`,
      trial: sr.trial,
      isSample: true,
      values: { ...sr.values },
    }));
    onChangeRows(seeded);
    onLogAction(`Loaded ${seeded.length} simulated reference readings`);
  };

  const handleReset = () => {
    onChangeRows([]);
    onLogAction('Cleared observation table readings');
  };

  const handleDelete = (id: string) => {
    const next = rows
      .filter((r) => r.id !== id)
      .map((r, idx) => ({ ...r, trial: idx + 1 }));
    onChangeRows(next);
  };

  const handleValueChange = (rowId: string, key: string, raw: string) => {
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    const col = measuredCols.find((c) => c.key === key);
    let clamped = parsed;
    if (col?.min !== undefined) clamped = Math.max(col.min, clamped);
    if (col?.max !== undefined) clamped = Math.min(col.max, clamped);

    onChangeRows(
      rows.map((r) =>
        r.id === rowId
          ? { ...r, isSample: false, values: { ...r.values, [key]: clamped } }
          : r
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-navy-900">
            Observation &amp; Derived Calculation Record
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            White columns are editable measured inputs; tinted teal columns update automatically from standard equations.
            {hasSampleData && (
              <span className="text-amber-700 font-medium">
                {' '}· Includes labeled simulated reference data.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            Load Reference Data
          </button>
          <button
            onClick={handleAddBlank}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-medium hover:bg-navy-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Reading
          </button>
          <button
            onClick={() =>
              exportObservationsToCSV(experiment, rows, (vals) =>
                computeRowDerived(experiment.id, vals)
              )
            }
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={handleReset}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-600 hover:text-rose-700 hover:border-rose-200 disabled:opacity-40 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-navy-900">No experimental trials recorded yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Use the Interactive Simulation step to click Record Trial, add a manual reading, or load clearly labeled simulated reference data to explore calculations and graphs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th rowSpan={2} className="py-2.5 px-3 font-semibold border-r border-slate-200 text-center w-14">
                    Trial
                  </th>
                  <th
                    colSpan={measuredCols.length}
                    className="py-1.5 px-3 font-semibold text-navy-900 border-b border-r border-slate-200 text-center bg-slate-100/70"
                  >
                    Measured Readings (Editable)
                  </th>
                  <th
                    colSpan={calculatedCols.length}
                    className="py-1.5 px-3 font-semibold text-teal-800 border-b border-slate-200 text-center bg-teal-50/80"
                  >
                    Calculated Quantities
                  </th>
                  <th rowSpan={2} className="py-2.5 px-2 w-10 border-l border-slate-200 no-print" />
                </tr>
                <tr className="border-b border-slate-200 text-slate-600 bg-slate-50">
                  {measuredCols.map((c) => (
                    <th key={c.key} className="py-2 px-3 font-medium whitespace-nowrap">
                      {c.label}
                      {c.unit && <span className="text-slate-400 font-mono ml-1">({c.unit})</span>}
                    </th>
                  ))}
                  {calculatedCols.map((c) => (
                    <th
                      key={c.key}
                      className="py-2 px-3 font-medium whitespace-nowrap bg-teal-50/50 text-teal-900"
                    >
                      {c.label}
                      {c.unit && <span className="text-teal-700/80 font-mono ml-1">({c.unit})</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const calc = computeRowDerived(experiment.id, row.values);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60">
                      <td className="py-2 px-3 text-center font-mono tabular-nums font-medium text-navy-900 border-r border-slate-100">
                        {row.trial}
                        {row.isSample && (
                          <span className="block text-[10px] font-sans text-amber-700">sim</span>
                        )}
                      </td>
                      {measuredCols.map((c) => {
                        const isEditing =
                          editingCell?.rowId === row.id && editingCell?.key === c.key;
                        const val = row.values[c.key] ?? 0;
                        return (
                          <td key={c.key} className="py-1.5 px-2">
                            {isEditing ? (
                              <input
                                type="number"
                                autoFocus
                                step={c.step ?? 0.1}
                                min={c.min}
                                max={c.max}
                                defaultValue={val}
                                onBlur={(e) => {
                                  handleValueChange(row.id, c.key, e.target.value);
                                  setEditingCell(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleValueChange(
                                      row.id,
                                      c.key,
                                      (e.target as HTMLInputElement).value
                                    );
                                    setEditingCell(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingCell(null);
                                  }
                                }}
                                className="w-20 px-2 py-1 rounded border border-teal-600 font-mono tabular-nums text-xs text-navy-900 focus:outline-none"
                              />
                            ) : (
                              <button
                                onClick={() => setEditingCell({ rowId: row.id, key: c.key })}
                                className="px-2 py-1 rounded hover:bg-slate-100 font-mono tabular-nums text-navy-900 w-full text-left"
                                title="Click to edit reading"
                              >
                                {fmtNum(val, c.precision ?? 2)}
                              </button>
                            )}
                          </td>
                        );
                      })}
                      {calculatedCols.map((c) => (
                        <td
                          key={c.key}
                          className="py-2 px-3 font-mono tabular-nums font-medium text-teal-900 bg-teal-50/35 whitespace-nowrap"
                        >
                          {fmtNum(calc[c.key], c.precision ?? 2)}
                        </td>
                      ))}
                      <td className="py-2 px-2 text-center border-l border-slate-100 no-print">
                        <button
                          onClick={() => handleDelete(row.id)}
                          aria-label={`Delete trial ${row.trial}`}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
