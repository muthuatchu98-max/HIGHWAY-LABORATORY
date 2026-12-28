import { ExperimentDefinition, ExperimentProgress, HistoryEntry, LabStorageState, ObservationRow, StudentProfile } from '../types/lab';

const STORAGE_KEY = 'highway_eng_virtual_lab_v1';

export const DEFAULT_STUDENT_PROFILE: StudentProfile = {
  name: '',
  rollNumber: '',
  department: 'Department of Civil Engineering',
  institution: 'University Institute of Technology',
  course: 'CE-304 Highway Engineering Laboratory',
  semester: 'Semester V',
  instructor: '',
};

export function createInitialExperimentProgress(exp: ExperimentDefinition): ExperimentProgress {
  const simParams: Record<string, number | string> = {};
  exp.parameters.forEach((p) => {
    simParams[p.key] = p.type === 'select' && p.options?.length ? p.options[0].value : p.defaultValue;
  });

  return {
    completed: false,
    conclusion: '',
    revealedVivaIds: [],
    checkedProcedureSteps: [],
    observations: [],
    simParams,
  };
}

export function loadLabState(experiments: ExperimentDefinition[]): LabStorageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return buildDefaultState(experiments);
    }
    const parsed = JSON.parse(raw) as Partial<LabStorageState>;
    const mergedExperiments: Record<string, ExperimentProgress> = {};
    experiments.forEach((exp) => {
      const existing = parsed.experiments?.[exp.id];
      const base = createInitialExperimentProgress(exp);
      mergedExperiments[exp.id] = existing
        ? {
            ...base,
            ...existing,
            simParams: { ...base.simParams, ...(existing.simParams || {}) },
            observations: Array.isArray(existing.observations) ? existing.observations : [],
            revealedVivaIds: Array.isArray(existing.revealedVivaIds) ? existing.revealedVivaIds : [],
            checkedProcedureSteps: Array.isArray(existing.checkedProcedureSteps) ? existing.checkedProcedureSteps : [],
          }
        : base;
    });

    return {
      student: { ...DEFAULT_STUDENT_PROFILE, ...(parsed.student || {}) },
      experiments: mergedExperiments,
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return buildDefaultState(experiments);
  }
}

function buildDefaultState(experiments: ExperimentDefinition[]): LabStorageState {
  const map: Record<string, ExperimentProgress> = {};
  experiments.forEach((exp) => {
    map[exp.id] = createInitialExperimentProgress(exp);
  });
  return {
    student: { ...DEFAULT_STUDENT_PROFILE },
    experiments: map,
    history: [],
  };
}

export function saveLabState(state: LabStorageState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota full or unavailable; keep in-memory state working silently.
  }
}

export function exportObservationsToCSV(
  exp: ExperimentDefinition,
  rows: ObservationRow[],
  computeRow: (values: Record<string, number>) => Record<string, number>
): void {
  const headers = ['Trial', ...exp.columns.map((c) => `${c.label} (${c.unit})`)];
  const lines = [headers.map(csvEscape).join(',')];

  rows.forEach((row) => {
    const calculated = computeRow(row.values);
    const merged = { ...row.values, ...calculated };
    const cells = [
      String(row.trial),
      ...exp.columns.map((c) => {
        const val = merged[c.key];
        if (val === undefined || Number.isNaN(val)) return '';
        return c.precision !== undefined ? val.toFixed(c.precision) : String(val);
      }),
    ];
    lines.push(cells.map(csvEscape).join(','));
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${exp.code.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_observations.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function makeHistoryEntry(
  experimentId: string,
  experimentTitle: string,
  action: HistoryEntry['action'],
  detail: string
): HistoryEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    experimentId,
    experimentTitle,
    action,
    detail,
    timestamp: new Date().toISOString(),
  };
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtNum(val: number | undefined, decimals = 2): string {
  if (val === undefined || !Number.isFinite(val)) return '—';
  return val.toFixed(decimals);
}
