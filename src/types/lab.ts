export type ExperimentCategoryId = 'aggregates' | 'bitumen' | 'mixes';

export type NavView =
  | 'dashboard'
  | 'experiment'
  | 'history'
  | 'observations'
  | 'reports'
  | 'resources'
  | 'about';

export type WorkflowStep =
  | 'introduction'
  | 'objectives'
  | 'theory'
  | 'apparatus'
  | 'procedure'
  | 'simulation'
  | 'observation'
  | 'calculations'
  | 'graphs'
  | 'results'
  | 'conclusion'
  | 'viva';

export interface VariableDefinition {
  symbol: string;
  name: string;
  unit: string;
  description: string;
}

export interface EquationItem {
  title: string;
  formula: string;
  explanation: string;
}

export interface ApparatusComponent {
  id: string;
  name: string;
  specification: string;
  purpose: string;
}

export interface ParameterConfig {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  type?: 'slider' | 'select';
  options?: { label: string; value: number | string }[];
  helper?: string;
}

export interface ColumnDef {
  key: string;
  label: string;
  unit: string;
  kind: 'measured' | 'calculated';
  precision?: number;
  min?: number;
  max?: number;
  step?: number;
}

export interface ObservationRow {
  id: string;
  trial: number;
  isSample?: boolean;
  values: Record<string, number>;
}

export interface VivaQuestion {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

export interface ExperimentDefinition {
  id: string;
  number: number;
  code: string;
  standard: string;
  title: string;
  shortTitle: string;
  category: ExperimentCategoryId;
  categoryLabel: string;
  summary: string;
  durationLabel: string;
  image: string;
  principle: string;
  purpose: string;
  introduction: string[];
  practicalRelevance: string[];
  objectives: string[];
  theoryParagraphs: string[];
  equations: EquationItem[];
  variables: VariableDefinition[];
  assumptions: string[];
  physicalInterpretation: string;
  simulationLimitations: string;
  apparatus: ApparatusComponent[];
  procedure: string[];
  safetyNotes: string[];
  commonErrors: string[];
  troubleshooting: { issue: string; fix: string }[];
  applications: string[];
  parameters: ParameterConfig[];
  columns: ColumnDef[];
  defaultSampleRows: Omit<ObservationRow, 'id'>[];
  vivaQuestions: VivaQuestion[];
  performanceSpecLabel: string;
  primaryMetricKey: string;
  primaryMetricLabel: string;
  primaryMetricUnit: string;
}

export interface StudentProfile {
  name: string;
  rollNumber: string;
  department: string;
  institution: string;
  course: string;
  semester: string;
  instructor: string;
}

export interface ExperimentProgress {
  openedAt?: string;
  lastVisitedAt?: string;
  completed: boolean;
  completedAt?: string;
  conclusion: string;
  revealedVivaIds: string[];
  checkedProcedureSteps: number[];
  observations: ObservationRow[];
  simParams: Record<string, number | string>;
}

export interface HistoryEntry {
  id: string;
  experimentId: string;
  experimentTitle: string;
  action: 'opened' | 'trial_recorded' | 'completed' | 'report_printed' | 'reset';
  detail: string;
  timestamp: string;
}

export interface LabStorageState {
  student: StudentProfile;
  experiments: Record<string, ExperimentProgress>;
  history: HistoryEntry[];
}
