import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { normalizeSupabaseError } from '../hooks/useAcademicData';
import { supabase } from '../lib/supabase';

interface AuthScreenProps {
  onContinueAsGuest: () => void;
}

type AuthMode = 'signin' | 'signup';

export function AuthScreen({ onContinueAsGuest }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    if (mode === 'signup') {
      if (!trimmedName) {
        setErrorMessage('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) {
        setErrorMessage(normalizeSupabaseError(error).message);
      } else if (data.user && !data.session) {
        setInfoMessage(
          'Account created! Please verify your email or sign in below.'
        );
        setMode('signin');
        setPassword('');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(normalizeSupabaseError(error).message);
      }
    }

    setSubmitting(false);
  };

  return (
    <div className="h-[100dvh] w-full overflow-y-auto bg-[#F6F8FC] dark:bg-[#0B1220] px-4 py-8 flex flex-col justify-between">
      <div className="max-w-sm w-full mx-auto my-auto space-y-6">
        {/* Brand Logo */}
        <div className="text-center space-y-3 select-none">
          <div className="h-16 w-16 rounded-3xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] flex items-center justify-center mx-auto shadow-lg shadow-[#0F2747]/20">
            <GraduationCap size={32} strokeWidth={2.1} />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight">
              BCA Smart Learning
            </h1>
            <p className="text-xs font-medium text-slate-500 dark:text-[#A7B4C7]">
              Far Western University · Semester 1
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-white dark:bg-[#17243A] rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-[#293950] space-y-4">
          {/* Segmented Toggle */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-[#111C2E] rounded-2xl select-none"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => handleModeChange('signin')}
              className={`min-h-[42px] rounded-xl text-sm font-bold transition-all ${
                mode === 'signin'
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-sm'
                  : 'text-slate-500 dark:text-[#A7B4C7] hover:text-slate-800 dark:hover:text-[#F1F5F9]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => handleModeChange('signup')}
              className={`min-h-[42px] rounded-xl text-sm font-bold transition-all ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-sm'
                  : 'text-slate-500 dark:text-[#A7B4C7] hover:text-slate-800 dark:hover:text-[#F1F5F9]'
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="rounded-2xl p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2"
            >
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div className="space-y-1">
                <label
                  htmlFor="auth-full-name"
                  className="text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] pl-0.5"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#A7B4C7] pointer-events-none"
                  />
                  <input
                    id="auth-full-name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. Aarav Joshi"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-12 pl-10 pr-3.5 rounded-2xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor="auth-email"
                className="text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] pl-0.5"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#A7B4C7] pointer-events-none"
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="student@fwu.edu.np"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 pl-10 pr-3.5 rounded-2xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="auth-password"
                className="text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] pl-0.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#A7B4C7] pointer-events-none"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-10 pr-11 rounded-2xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:text-slate-700 dark:hover:text-[#F1F5F9]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] mt-1 rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-bold hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all shadow-sm"
            >
              {submitting
                ? mode === 'signup'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Compact Guest Button */}
        <div className="text-center select-none">
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-2xl text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9] hover:bg-white/70 dark:hover:bg-[#17243A] active:scale-95 transition-all"
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}
