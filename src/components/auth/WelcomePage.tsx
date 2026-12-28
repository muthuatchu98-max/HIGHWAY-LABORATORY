import { FlaskConical } from 'lucide-react';
import { HERO_LAB_IMAGE } from '../../data/experiments';
import { LabUserRecord } from '../../firebase/FirebaseUserService';
import { RegistrationForm } from './RegistrationForm';

interface Props {
  onRegistered: (user: LabUserRecord) => void;
}

export function WelcomePage({ onRegistered }: Props) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <main className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch animate-lab-fade">
        {/* Left Institutional Visual Panel */}
        <section className="lg:col-span-6 relative bg-navy-950 text-white flex flex-col justify-between min-h-[260px] lg:min-h-[580px]">
          <img
            src={HERO_LAB_IMAGE}
            alt="Modern civil engineering highway materials testing laboratory"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-900/75 to-navy-950/60" />

          <div className="relative z-10 p-7 sm:p-9 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-600/90 flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display text-sm font-bold tracking-tight">
                Highway Engineering Virtual Lab
              </div>
              <div className="text-xs text-slate-300">Department of Civil Engineering</div>
            </div>
          </div>

          <div className="relative z-10 p-7 sm:p-9 space-y-5">
            <div>
              <p className="text-xs font-medium text-teal-300 tracking-wide">
                Digital Engineering Laboratory · CE-304
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-snug text-white">
                Interactive Testing for Aggregates, Bitumen &amp; Mix Design
              </h2>
            </div>

            <dl className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15 text-xs">
              <div>
                <dt className="text-slate-300">Modules</dt>
                <dd className="font-mono text-lg font-semibold text-white mt-0.5">10</dd>
              </div>
              <div>
                <dt className="text-slate-300">Workflow</dt>
                <dd className="font-mono text-lg font-semibold text-white mt-0.5">12 Steps</dd>
              </div>
              <div>
                <dt className="text-slate-300">Standards</dt>
                <dd className="font-mono text-lg font-semibold text-white mt-0.5">IS / ASTM</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Right Clean Academic Registration Form */}
        <section className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight leading-tight">
                Welcome to the Virtual Laboratory
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Please provide your basic information to access the digital laboratory and perform interactive experiments.
              </p>
            </div>

            <RegistrationForm onSuccess={onRegistered} />
          </div>
        </section>
      </main>
    </div>
  );
}
