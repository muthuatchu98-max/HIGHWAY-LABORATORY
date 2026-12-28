import {
  BookOpen,
  Check,
  ClipboardList,
  FileText,
  History,
  Info,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { EXPERIMENT_CATEGORIES, EXPERIMENTS } from '../../data/experiments';
import { ExperimentProgress, NavView } from '../../types/lab';

interface Props {
  activeView: NavView;
  activeExperimentId: string;
  progressMap: Record<string, ExperimentProgress>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: NavView) => void;
  onSelectExperiment: (expId: string) => void;
}

export function Sidebar({
  activeView,
  activeExperimentId,
  progressMap,
  mobileOpen,
  onCloseMobile,
  onSelectView,
  onSelectExperiment,
}: Props) {
  const completedCount = Object.values(progressMap).filter((p) => p.completed).length;

  const navItems: { id: NavView; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { id: 'history', label: 'Experiment History', icon: <History className="w-4 h-4 shrink-0" /> },
    { id: 'observations', label: 'Observation Records', icon: <ClipboardList className="w-4 h-4 shrink-0" /> },
    { id: 'reports', label: 'Student Lab Reports', icon: <FileText className="w-4 h-4 shrink-0" /> },
    { id: 'resources', label: 'Learning Resources', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { id: 'about', label: 'About Virtual Lab', icon: <Info className="w-4 h-4 shrink-0" /> },
  ];

  const handleNav = (view: NavView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const handleExp = (expId: string) => {
    onSelectExperiment(expId);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Lockup */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <button
          onClick={() => handleNav('dashboard')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
        >
          <div className="font-display text-sm font-bold text-navy-900 leading-tight whitespace-nowrap">
            Highway Engineering Lab
          </div>
          <div className="text-xs text-slate-500 mt-0.5 whitespace-nowrap">
            Department of Civil Engineering
          </div>
        </button>
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Strip */}
      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
        <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
          <span>Lab Progress</span>
          <span className="font-mono tabular-nums font-medium text-navy-900">
            {completedCount}/{EXPERIMENTS.length}
          </span>
        </div>
        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-600 transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${completedCount / EXPERIMENTS.length})` }}
          />
        </div>
      </div>

      {/* Scrollable Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5" aria-label="Laboratory Navigation">
        {/* Primary Links */}
        <div className="space-y-0.5">
          {navItems.slice(0, 1).map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-navy-900 text-white font-medium'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Categorized Experiments */}
        {EXPERIMENT_CATEGORIES.map((cat) => {
          const items = EXPERIMENTS.filter((e) => e.category === cat.id);
          return (
            <div key={cat.id}>
              <div className="px-3 mb-1.5 text-xs font-semibold text-slate-500 tracking-wide">
                {cat.roman}. {cat.label}
              </div>
              <div className="space-y-0.5">
                {items.map((exp) => {
                  const isActive = activeView === 'experiment' && activeExperimentId === exp.id;
                  const isDone = progressMap[exp.id]?.completed;
                  return (
                    <button
                      key={exp.id}
                      onClick={() => handleExp(exp.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-teal-50 text-navy-900 font-semibold border border-teal-600/30'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 border border-transparent'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono text-slate-400 mr-1.5">
                          {String(exp.number).padStart(2, '0')}
                        </span>
                        {exp.shortTitle}
                      </span>
                      {isDone && (
                        <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" aria-label="Completed" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Academic Tools */}
        <div className="pt-2 border-t border-slate-100 space-y-0.5">
          <div className="px-3 mb-1.5 text-xs font-semibold text-slate-500 tracking-wide">
            Records &amp; Study
          </div>
          {navItems.slice(1).map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-navy-900 text-white font-medium'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 h-screen sticky top-0 no-print">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[84vw] h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}
