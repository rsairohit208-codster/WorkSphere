import { useState } from 'react';
import { Layers, ArrowRight, Building2, Sparkles } from 'lucide-react';
import type { User } from 'firebase/auth';

interface OnboardingViewProps {
  user: User;
  onCreateBlank: (input: { name: string; description: string; industry: string }) => Promise<void>;
  onCreateSample: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function OnboardingView({ user, onCreateBlank, onCreateSample, onSignOut }: OnboardingViewProps) {
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Software & Technology');
  const [description, setDescription] = useState('');
  const [busyMode, setBusyMode] = useState<'blank' | 'sample' | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter a workspace name (at least 2 characters).');
      return;
    }
    setError('');
    setBusyMode('blank');
    try {
      await onCreateBlank({ name: name.trim(), industry: industry.trim(), description: description.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create workspace.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleSample = async () => {
    setError('');
    setBusyMode('sample');
    try {
      await onCreateSample();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize sample workspace.');
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B1120] flex flex-col">
      <header className="px-6 lg:px-10 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-6">
        <div className="inline-flex items-center gap-2 text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          <Layers className="w-5 h-5 text-[#1E40AF] dark:text-[#3B82F6]" />
          <span className="font-display font-semibold tracking-tight text-base">WorkSphere</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
            {user.displayName || user.email}
          </span>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium whitespace-nowrap cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-4xl">
          <div className="mb-8">
            <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
              Set up your first workspace
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Start with a clean organization workspace or launch Northstar Digital with pre-populated projects, milestones, team capacity, and templates.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            {/* Blank workspace */}
            <form
              onSubmit={handleSubmit}
              className="md:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-8 flex flex-col"
            >
              <div className="flex items-center gap-2.5 mb-5">
                <Building2 className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Create custom workspace
                </h2>
              </div>

              <div className="space-y-4 flex-1">
                <div>
                  <label htmlFor="ws-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Workspace name
                  </label>
                  <input
                    id="ws-name"
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Horizon Studio"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 focus:border-[#1E40AF]"
                  />
                </div>

                <div>
                  <label htmlFor="ws-industry" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Organization type
                  </label>
                  <select
                    id="ws-industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 focus:border-[#1E40AF]"
                  >
                    <option value="Software & Technology">Software & Technology</option>
                    <option value="Digital Agency">Digital Agency</option>
                    <option value="Consulting & Ops">Consulting & Ops</option>
                    <option value="Marketing & Creative">Marketing & Creative</option>
                    <option value="Product Startup">Product Startup</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ws-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    id="ws-desc"
                    rows={3}
                    maxLength={400}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Central workspace for product planning, delivery sprints, and client reviews."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 focus:border-[#1E40AF] resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busyMode !== null}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {busyMode === 'blank' ? 'Creating workspace...' : 'Create Workspace'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Sample starter pack */}
            <div className="md:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-5">
                  <Sparkles className="w-5 h-5 text-[#1E40AF] dark:text-[#3B82F6]" />
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Explore sample workspace
                  </h2>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                  Launch <strong className="font-semibold text-slate-900 dark:text-slate-100">Northstar Digital</strong> with realistic records you can immediately edit or delete:
                </p>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                  <li className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">3 active client & internal projects</li>
                  <li className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">8 tasks across Kanban, list, calendar & timeline</li>
                  <li className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">4 phase milestones & 2 shared briefs</li>
                  <li className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">Team roster for workload capacity planning</li>
                  <li>2 reusable project delivery templates</li>
                </ul>
              </div>

              <button
                type="button"
                disabled={busyMode !== null}
                onClick={handleSample}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-900 dark:text-slate-100 text-sm font-medium transition-colors cursor-pointer"
              >
                {busyMode === 'sample' ? 'Setting up Northstar Digital...' : 'Launch Sample Workspace'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
