import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Loader2,
  Mail,
  User,
} from 'lucide-react';
import {
  findUserByEmail,
  formatFriendlyFirebaseError,
  LabUserRecord,
  OCCUPATION_OPTIONS,
  registerUser,
  USER_VALIDATION,
  validateEmail,
  validateFullName,
  validateOccupation,
} from '../../firebase/FirebaseUserService';

interface Props {
  onSuccess: (user: LabUserRecord) => void;
}

type Mode = 'register' | 'returning';

export function RegistrationForm({ onSuccess }: Props) {
  const [mode, setMode] = useState<Mode>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState<string>('Student');
  const [customOccupation, setCustomOccupation] = useState('');

  const [returningEmail, setReturningEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [existingMatch, setExistingMatch] = useState<LabUserRecord | null>(null);

  const submittingRef = useRef(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
    setExistingMatch(null);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setExistingMatch(null);

    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setErrorMessage(nameErr);
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMessage(emailErr);
      return;
    }
    const occErr = validateOccupation(occupation, customOccupation);
    if (occErr) {
      setErrorMessage(occErr);
      return;
    }

    const finalOccupation =
      occupation === 'Other' ? customOccupation.trim() : occupation;

    submittingRef.current = true;
    setLoading(true);

    try {
      const result = await registerUser({
        fullName,
        email,
        occupation: finalOccupation,
      });

      if (result.status === 'exists') {
        setExistingMatch(result.user);
        setErrorMessage(
          'This email address is already registered. Your existing profile was not overwritten.'
        );
        return;
      }

      setSuccessMessage('Registration saved. Entering the Virtual Laboratory...');
      setTimeout(() => {
        onSuccess(result.user);
      }, 650);
    } catch (error) {
      setErrorMessage(formatFriendlyFirebaseError(error));
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleReturningSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const emailErr = validateEmail(returningEmail);
    if (emailErr) {
      setErrorMessage(emailErr);
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const found = await findUserByEmail(returningEmail);
      if (!found) {
        setErrorMessage(
          'No registration was found for that email address. Please switch to New User to register.'
        );
        return;
      }

      setSuccessMessage(`Welcome back, ${found.fullName}. Opening your laboratory...`);
      setTimeout(() => {
        onSuccess(found);
      }, 550);
    } catch (error) {
      setErrorMessage(formatFriendlyFirebaseError(error));
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const continueAsExisting = () => {
    if (!existingMatch) return;
    setErrorMessage(null);
    setSuccessMessage(`Continuing as ${existingMatch.fullName}...`);
    setTimeout(() => {
      onSuccess(existingMatch);
    }, 450);
  };

  return (
    <div className="space-y-5">
      {/* Segmented Mode Switch */}
      <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="Registration mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            mode === 'register'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          New User
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'returning'}
          onClick={() => switchMode('returning')}
          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            mode === 'returning'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Returning User
        </button>
      </div>

      {/* Feedback Messages */}
      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed space-y-2"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          {existingMatch && (
            <button
              type="button"
              onClick={continueAsExisting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-navy-900 text-white text-xs font-medium hover:bg-navy-800 transition-colors"
            >
              Continue as {existingMatch.fullName}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-teal-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {mode === 'register' ? (
        <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="reg-fullname" className="block text-xs font-semibold text-navy-900">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reg-fullname"
                type="text"
                required
                maxLength={USER_VALIDATION.fullNameMax}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                disabled={loading}
                autoComplete="name"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-semibold text-navy-900">
              Email ID
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reg-email"
                type="email"
                required
                maxLength={USER_VALIDATION.emailMax}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
                disabled={loading}
                autoComplete="email"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-occupation" className="block text-xs font-semibold text-navy-900">
              Occupation
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="reg-occupation"
                required
                value={occupation}
                onChange={(e) => {
                  setOccupation(e.target.value);
                  if (e.target.value !== 'Other') setCustomOccupation('');
                }}
                disabled={loading}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-navy-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
              >
                {OCCUPATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {occupation === 'Other' && (
            <div className="space-y-1.5 animate-lab-fade">
              <label htmlFor="reg-custom-occ" className="block text-xs font-semibold text-navy-900">
                Please Specify Your Occupation
              </label>
              <input
                id="reg-custom-occ"
                type="text"
                required
                maxLength={USER_VALIDATION.occupationMax}
                value={customOccupation}
                onChange={(e) => setCustomOccupation(e.target.value)}
                placeholder="e.g., Civil Site Engineer"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving Registration...
              </>
            ) : (
              <>
                Enter Laboratory
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleReturningSubmit} className="space-y-4" noValidate>
          <p className="text-xs text-slate-600 leading-relaxed">
            Enter the email address you previously registered with to continue your laboratory session.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="ret-email" className="block text-xs font-semibold text-navy-900">
              Registered Email ID
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ret-email"
                type="email"
                required
                maxLength={USER_VALIDATION.emailMax}
                value={returningEmail}
                onChange={(e) => setReturningEmail(e.target.value)}
                placeholder="you@institution.edu"
                disabled={loading}
                autoComplete="email"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Checking Record...
              </>
            ) : (
              <>
                Continue to Laboratory
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
        Your name, email, and occupation are saved to Firestore solely to label your session and lab reports. Entering an email address identifies a session for convenience and does not verify identity via password or SSO.
      </p>
    </div>
  );
}
