import { useState } from 'react';
import { Layers, CalendarRange, Users, BarChart3, ShieldCheck, ArrowRight } from 'lucide-react';
import { GENERATED_ASSETS } from '../types';

interface SignInViewProps {
  onSignIn: () => Promise<void>;
  errorMessage: string | null;
}

export function SignInView({ onSignIn, errorMessage }: SignInViewProps) {
  const [loading, setLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F7F9] dark:bg-[#0B1120]">
      {/* Left executive visual panel */}
      <div className="relative lg:col-span-7 min-h-[340px] lg:min-h-screen flex flex-col justify-between overflow-hidden bg-slate-900">
        {!imgFailed ? (
          <img
            src={GENERATED_ASSETS.signinBackdrop}
            alt="WorkSphere architectural studio workspace"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-[#0F172A]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/35" />

        <div className="relative z-10 p-8 lg:p-12">
          <div className="inline-flex items-center gap-2.5 text-white">
            <span className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">WorkSphere</span>
          </div>
        </div>

        <div className="relative z-10 p-8 lg:p-12 max-w-2xl">
          <h1 className="font-display text-3xl lg:text-[42px] font-semibold tracking-tight leading-[1.15] text-white [text-wrap:balance] mb-4">
            One calm workspace to plan, coordinate, and deliver every project.
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-200 max-w-xl mb-8">
            Unite boards, timelines, milestones, documents, team workload, and client collaboration inside role-scoped organizational workspaces.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-white/20 text-slate-200 text-sm">
            <div className="flex items-start gap-2.5">
              <CalendarRange className="w-4 h-4 mt-0.5 text-slate-300 shrink-0" />
              <span>Boards, lists, calendar & timeline views</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 mt-0.5 text-slate-300 shrink-0" />
              <span>Workload planning & client portals</span>
            </div>
            <div className="flex items-start gap-2.5">
              <BarChart3 className="w-4 h-4 mt-0.5 text-slate-300 shrink-0" />
              <span>Live reports & reusable templates</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right authentication panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-8 lg:p-14 bg-white dark:bg-[#0F172A] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
        <div className="w-full max-w-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            Sign in to your organization
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
            Welcome to WorkSphere
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
            Use your Google account to access your workspaces, collaborate with teammates, and track active deliverables.
          </p>

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 leading-relaxed">
              {errorMessage}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleClick}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <span>Connecting...</span>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>Continue with Google</span>
                <ArrowRight className="w-4 h-4 shrink-0 opacity-80" />
              </>
            )}
          </button>

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
              <span>
                Multi-workspace data isolation with role-based permissions for Owners, Admins, Managers, Members, and Clients.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
