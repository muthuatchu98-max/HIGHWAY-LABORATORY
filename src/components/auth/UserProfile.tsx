import { useEffect, useRef, useState } from 'react';
import { Briefcase, Calendar, ChevronDown, LogOut, Mail, User } from 'lucide-react';
import { LabUserRecord } from '../../firebase/FirebaseUserService';
import { formatShortDate } from '../../utils/storage';

interface Props {
  user: LabUserRecord;
  onLogout: () => void;
}

export function UserProfile({ user, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const initials = user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors max-w-[200px]"
      >
        <span className="w-6 h-6 rounded-md bg-navy-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
          {initials || 'U'}
        </span>
        <span className="text-xs font-medium text-navy-900 truncate hidden sm:inline">
          {user.fullName}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-50 animate-lab-fade space-y-3"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-lg bg-navy-900 text-white font-semibold text-sm flex items-center justify-center shrink-0">
              {initials || 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-navy-900 truncate">{user.fullName}</div>
              <div className="text-xs text-teal-700 font-medium truncate">{user.occupation}</div>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 min-w-0">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{user.fullName}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-mono text-[11px]">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{user.occupation}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Registered {formatShortDate(user.createdAt)}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
            <p className="text-[10px] text-slate-400 text-center">
              Logging out clears this session only; your record remains saved.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
