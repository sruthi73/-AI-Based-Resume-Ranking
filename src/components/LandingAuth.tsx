import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileSearch,
  Layers,
  Moon,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, setAuthToken } from '../api';
import type { SafeUser } from '../types';

interface PublicJob {
  id: string;
  title: string;
  department: string;
  location: string;
  workType: string;
  employmentType: string;
  salaryRange: string;
  requiredSkills: string[];
}

interface LandingAuthProps {
  onAuthenticated: (user: SafeUser, token: string) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
}

type AuthTab = 'login' | 'register' | 'admin-setup';

export default function LandingAuth({
  onAuthenticated,
  darkMode,
  onToggleTheme,
}: LandingAuthProps) {
  const [publicJobs, setPublicJobs] = useState<PublicJob[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [hasAdmin, setHasAdmin] = useState(true);
  const [adminEnvOverride, setAdminEnvOverride] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'recruiter' | 'candidate'>('recruiter');
  const [company, setCompany] = useState('');
  const [passcode, setPasscode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ jobs: PublicJob[] }>('/api/jobs/public')
      .then((res) => setPublicJobs(res.jobs.slice(0, 4)))
      .catch(() => setPublicJobs([]));

    apiRequest<{ hasAdmin: boolean; adminEnvOverride: boolean }>('/api/auth/status')
      .then((res) => {
        setHasAdmin(res.hasAdmin);
        setAdminEnvOverride(res.adminEnvOverride);
      })
      .catch(() => undefined);
  }, []);

  const openAuth = (tab: AuthTab) => {
    setError('');
    setAuthTab(tab);
    setAuthModalOpen(true);
  };

  const handleDemoLogin = async (demoRole: 'recruiter' | 'candidate') => {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: demoRole }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo workspace.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (authTab === 'login') {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user, res.token);
      } else if (authTab === 'register') {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, role, company }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user, res.token);
      } else {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/admin-setup', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, passcode }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user, res.token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            TalentCloud AI
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#capabilities" className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 dark:hover:text-blue-400">
              Capabilities
            </a>
            <a href="#workflow" className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 dark:hover:text-blue-400">
              Workflow
            </a>
            <a href="#roles" className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 dark:hover:text-blue-400">
              Open Roles
            </a>
            <a href="#cloud" className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 dark:hover:text-blue-400">
              Architecture
            </a>
          </nav>

          <button
            type="button"
            onClick={() => openAuth('login')}
            className="shrink-0 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <main id="top" className="mx-auto max-w-7xl px-6 pb-20 pt-12 lg:pt-16">
        <section className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="mb-3 text-sm font-medium text-blue-600 dark:text-blue-400">
              Cloud-native recruitment &amp; explainable screening
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Evaluate every resume with clarity and speed
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              TalentCloud AI automates PDF and DOCX parsing, transparent skill-based scoring, ATS checks, candidate comparison, mock interviews, and career guidance — built on a serverless AWS blueprint with human-controlled hiring decisions.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDemoLogin('recruiter')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                Open Recruiter Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDemoLogin('candidate')}
                className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Open Candidate Portal
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle light or dark theme"
                className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p className="mt-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Demo workspaces include sample roles &amp; resumes</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Create your own account
              </button>
              {(!hasAdmin || adminEnvOverride) && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => openAuth('admin-setup')}
                    className="font-medium text-slate-700 hover:underline dark:text-slate-200"
                  >
                    Claim admin account
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_talent_workspace_1798032002460.jpg"
                  alt="Modern sunlit glass technology workspace representing TalentCloud AI recruitment platform"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-10 dark:from-slate-900 dark:via-slate-950 dark:to-indigo-950">
                  <div className="text-center">
                    <Layers className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" />
                    <p className="mt-3 font-display text-lg font-semibold">TalentCloud AI Workspace</p>
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-6 text-white">
                <p className="text-xs text-slate-200">Transparent 5-factor rubric</p>
                <p className="mt-1 font-display text-lg font-semibold">
                  Skills 40% · Experience 25% · Education 15% · Projects 10% · ATS 10%
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Full-width 4-column Strip below hero split */}
        <section className="mt-12 grid gap-4 border-y border-slate-200 py-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              100 pt
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Explainable job-related match rubric with zero protected-attribute bias
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              PDF / DOCX
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Automated extraction, SHA-256 duplicate checks &amp; version history
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              3 Portals
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Role-scoped Recruiter, Candidate, and Administrator consoles
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              8 Lambdas
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Complete AWS SAM + Python 3.12 serverless blueprint included
            </p>
          </div>
        </section>

        {/* Capabilities */}
        <section id="capabilities" className="py-16">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Complete recruitment &amp; career intelligence suite
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Every module connects directly to live backend storage and structured Gemini evaluation routes — designed for high-signal engineering hiring.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: FileSearch,
                title: 'AI Resume Screening & ATS Audit',
                desc: 'Extract structured experience, projects, certifications, and skills. Surface formatting issues, keyword gaps, and duplicate uploads via SHA-256.',
              },
              {
                icon: Users,
                title: 'Side-by-Side Comparison & Search',
                desc: 'Compare up to four candidates across matched skills, missing requirements, and projects. Run natural-language semantic queries over your pool.',
              },
              {
                icon: ShieldCheck,
                title: 'Evidence-Based Verification',
                desc: 'Flag overlapping employment dates or scope discrepancies with neutral human-review questions. Final hiring decisions always remain with recruiters.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-t border-slate-200 py-16 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            How screening works end to end
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01. Upload & Validate', text: 'Drag-and-drop single or bulk PDF/DOCX resumes with strict MIME checks and SHA-256 deduplication.' },
              { step: '02. Async Extraction', text: 'Queued processing extracts text, structured career entities, skills, certifications, and project impact.' },
              { step: '03. Explainable Scoring', text: 'Every candidate receives a 100-point rubric breakdown tied directly to required and preferred skills.' },
              { step: '04. Human Decision', text: 'Recruiters compare shortlisted profiles, generate interview questions, schedule panels, and send updates.' },
            ].map((item) => (
              <div key={item.step} className="border-t border-slate-300 pt-4 dark:border-slate-700">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {item.step}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live Open Roles Preview */}
        <section id="roles" className="border-t border-slate-200 py-16 dark:border-slate-800">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Active roles in the platform
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Sign into the Candidate Portal to compare your resume skills directly against these openings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAuth('register')}
              className="whitespace-nowrap rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Register as Candidate
            </button>
          </div>

          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {publicJobs.map((job) => (
              <div key={job.id} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {job.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {job.department} · {job.location} · {job.workType} · {job.employmentType} · {job.salaryRange}
                  </p>
                  <p className="mt-1.5 text-xs text-indigo-700 dark:text-indigo-300">
                    Skills: {job.requiredSkills.join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDemoLogin('candidate')}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
                >
                  Check Match
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Cloud Blueprint Highlight */}
        <section id="cloud" className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-8 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Production-oriented AWS SAM &amp; Python blueprint included
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Inspect the full serverless architecture inside the app once signed in: S3 pre-signed URL uploads, SQS + Dead-Letter Queue async processing, DynamoDB GSIs, SNS alerts, CloudWatch logging, least-privilege IAM, and eight Python 3.12 Lambda handlers.
              </p>
            </div>
            <ul className="grid gap-2.5 text-sm text-slate-700 sm:grid-cols-2 dark:text-slate-300">
              {[
                'Amazon S3 + AES-256 encryption',
                'AWS Lambda (Python 3.12)',
                'Amazon API Gateway HTTP API',
                'Amazon DynamoDB + GSIs',
                'Amazon SQS + DLQ retries',
                'Amazon SNS & CloudWatch alarms',
                'JWT + bcrypt authentication',
                'GitHub Actions CI & Dockerfile',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <span>TalentCloud AI · Fair, explainable recruitment intelligence</span>
          <span>Final hiring decisions always remain under human control.</span>
        </div>
      </footer>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {authTab === 'login'
                  ? 'Sign in to TalentCloud AI'
                  : authTab === 'register'
                  ? 'Create an account'
                  : 'Claim Admin Account'}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close authentication modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['login', 'register'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab);
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                    authTab === tab
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
              {(!hasAdmin || adminEnvOverride) && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('admin-setup');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                    authTab === 'admin-setup'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Admin Setup
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
              {authTab !== 'login' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password {authTab !== 'login' && <span className="font-normal text-slate-400">(8+ chars)</span>}
                </label>
                <input
                  type="password"
                  required
                  minLength={authTab === 'login' ? 1 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {authTab === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Portal Role
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['recruiter', 'candidate'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                            role === r
                              ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  {role === 'recruiter' && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Organization
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Acme Engineering"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  )}
                </>
              )}

              {authTab === 'admin-setup' && (
                <div className="space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                  <p>
                    {adminEnvOverride
                      ? 'Enter the configured bootstrap passcode to provision administrator access.'
                      : 'First-run claim: configure the initial platform administrator account. This locks automatically once claimed.'}
                  </p>
                  {adminEnvOverride && (
                    <input
                      type="password"
                      required
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Bootstrap passcode"
                      className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-indigo-800 dark:bg-slate-950 dark:text-white"
                    />
                  )}
                </div>
              )}

              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {busy
                  ? 'Please wait…'
                  : authTab === 'login'
                  ? 'Sign In'
                  : authTab === 'register'
                  ? 'Create Account'
                  : 'Claim Administrator Access'}
              </button>
            </form>

            {authTab === 'login' && (
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                  Quick demo access (pre-loaded sample data)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDemoLogin('recruiter')}
                    className="rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Demo Recruiter
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDemoLogin('candidate')}
                    className="rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Demo Candidate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
