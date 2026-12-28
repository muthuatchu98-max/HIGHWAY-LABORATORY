import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { EXPERIMENTS, getExperimentById } from './data/experiments';
import { ExperimentProgress, HistoryEntry, LabStorageState, NavView, StudentProfile } from './types/lab';
import { loadLabState, makeHistoryEntry, saveLabState } from './utils/storage';
import { Sidebar } from './components/Layout/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ExperimentWorkspace } from './components/ExperimentWorkspace';
import { ReportGenerator } from './components/ReportGenerator';
import { HistoryView } from './components/HistoryView';
import { AllObservationsView } from './components/AllObservationsView';
import { LearningResourcesView } from './components/LearningResourcesView';
import { AboutView } from './components/AboutView';
import { WelcomePage } from './components/auth/WelcomePage';
import { UserProfile } from './components/auth/UserProfile';
import { LabUserRecord } from './firebase/FirebaseUserService';
import { SessionManager } from './utils/SessionManager';

export default function App() {
  const [currentUser, setCurrentUser] = useState<LabUserRecord | null>(() =>
    SessionManager.load()
  );
  const [state, setState] = useState<LabStorageState>(() => loadLabState(EXPERIMENTS));
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [activeExperimentId, setActiveExperimentId] = useState<string>(EXPERIMENTS[0].id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persist to localStorage on every update
  useEffect(() => {
    saveLabState(state);
  }, [state]);

  const appendHistory = (
    prev: LabStorageState,
    expId: string,
    expTitle: string,
    action: HistoryEntry['action'],
    detail: string
  ): HistoryEntry[] => {
    const entry = makeHistoryEntry(expId, expTitle, action, detail);
    return [entry, ...prev.history].slice(0, 80);
  };

  const handleOpenExperiment = (expId: string) => {
    const exp = getExperimentById(expId);
    const now = new Date().toISOString();
    setActiveExperimentId(exp.id);
    setActiveView('experiment');
    setState((prev) => {
      const existing = prev.experiments[exp.id];
      const alreadyOpened = Boolean(existing?.openedAt);
      return {
        ...prev,
        experiments: {
          ...prev.experiments,
          [exp.id]: {
            ...existing,
            openedAt: existing?.openedAt || now,
            lastVisitedAt: now,
          },
        },
        history: alreadyOpened
          ? prev.history
          : appendHistory(prev, exp.id, exp.title, 'opened', 'Opened experiment module'),
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateProgress = (expId: string, patch: Partial<ExperimentProgress>) => {
    setState((prev) => ({
      ...prev,
      experiments: {
        ...prev.experiments,
        [expId]: {
          ...prev.experiments[expId],
          ...patch,
          lastVisitedAt: new Date().toISOString(),
        },
      },
    }));
  };

  const handleLogAction = (
    expId: string,
    action: HistoryEntry['action'],
    detail: string
  ) => {
    const exp = getExperimentById(expId);
    setState((prev) => ({
      ...prev,
      history: appendHistory(prev, exp.id, exp.title, action, detail),
    }));
  };

  const handleUpdateStudent = (next: StudentProfile) => {
    setState((prev) => ({ ...prev, student: next }));
  };

  const handleClearHistory = () => {
    setState((prev) => ({ ...prev, history: [] }));
  };

  const handleUserRegistered = (user: LabUserRecord) => {
    SessionManager.save(user);
    setCurrentUser(user);
    setActiveView('dashboard');
    setState((prev) => ({
      ...prev,
      student: {
        ...prev.student,
        name: prev.student.name || user.fullName,
      },
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    SessionManager.clear();
    setCurrentUser(null);
    setActiveView('dashboard');
  };

  if (!currentUser) {
    return <WelcomePage onRegistered={handleUserRegistered} />;
  }

  const activeExperiment = getExperimentById(activeExperimentId);
  const activeProgress = state.experiments[activeExperiment.id];

  const viewLabels: Record<NavView, string> = {
    dashboard: 'Dashboard',
    experiment: `${activeExperiment.code} · ${activeExperiment.shortTitle}`,
    history: 'Experiment History',
    observations: 'Observation Records',
    reports: 'Student Lab Reports',
    resources: 'Learning Resources',
    about: 'About Virtual Lab',
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        activeExperimentId={activeExperimentId}
        progressMap={state.experiments}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectExperiment={handleOpenExperiment}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top utility bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-navy-900 truncate">
              {viewLabels[activeView]}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                setActiveView('reports');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-3.5 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-medium hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0"
            >
              Lab Report
            </button>
            <UserProfile user={currentUser} onLogout={handleLogout} />
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeView === 'dashboard' && (
            <Dashboard
              progressMap={state.experiments}
              history={state.history}
              onStartExperiment={handleOpenExperiment}
              onNavigate={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeView === 'experiment' && (
            <ExperimentWorkspace
              experiment={activeExperiment}
              progress={activeProgress}
              onUpdateProgress={(patch) => handleUpdateProgress(activeExperiment.id, patch)}
              onLogAction={(action, detail) =>
                handleLogAction(activeExperiment.id, action, detail)
              }
              onOpenReport={() => {
                setActiveView('reports');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBackDashboard={() => {
                setActiveView('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              progressMap={state.experiments}
              history={state.history}
              onOpenExperiment={handleOpenExperiment}
              onClearHistory={handleClearHistory}
            />
          )}

          {activeView === 'observations' && (
            <AllObservationsView
              progressMap={state.experiments}
              onOpenExperiment={handleOpenExperiment}
            />
          )}

          {activeView === 'reports' && (
            <ReportGenerator
              initialExperimentId={activeExperimentId}
              student={state.student}
              progressMap={state.experiments}
              onUpdateStudent={handleUpdateStudent}
              onLogPrinted={(expId) =>
                handleLogAction(expId, 'report_printed', 'Opened print/PDF lab report dialog')
              }
            />
          )}

          {activeView === 'resources' && <LearningResourcesView />}

          {activeView === 'about' && <AboutView />}
        </main>

        {/* Quiet Academic Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 no-print">
          <span>Highway Engineering Virtual Laboratory · Department of Civil Engineering</span>
          <span>Browser-based educational simulation · Local session persistence</span>
        </footer>
      </div>
    </div>
  );
}
