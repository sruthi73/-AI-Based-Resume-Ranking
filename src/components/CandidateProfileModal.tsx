import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, downloadAuthenticatedFile } from '../api';
import type { CandidateRecord, JobPosting } from '../types';

interface CandidateProfileModalProps {
  candidate: CandidateRecord;
  jobs: JobPosting[];
  isRecruiter: boolean;
  onClose: () => void;
  onUpdated: (updated: CandidateRecord) => void;
  onDeleted: (id: string) => void;
}

const STAGES: CandidateRecord['stage'][] = [
  'New',
  'Screened',
  'Shortlisted',
  'Interview',
  'Offer',
  'Rejected',
];

function safeExternalUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export default function CandidateProfileModal({
  candidate,
  jobs,
  isRecruiter,
  onClose,
  onUpdated,
  onDeleted,
}: CandidateProfileModalProps) {
  const [tab, setTab] = useState<'overview' | 'ats' | 'career' | 'questions' | 'versions'>('overview');
  const [rematchJobId, setRematchJobId] = useState(candidate.jobId);
  const [rematching, setRematching] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notes, setNotes] = useState(candidate.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [error, setError] = useState('');

  // Interview question generator state
  const [qCategory, setQCategory] = useState<'Mixed' | 'Technical' | 'HR' | 'Aptitude'>('Mixed');
  const [qLoading, setQLoading] = useState(false);
  const [questions, setQuestions] = useState<
    { id: string; category: string; difficulty: string; question: string; whatToLookFor: string }[]
  >([]);

  const handleStageChange = async (stage: CandidateRecord['stage']) => {
    setError('');
    try {
      const res = await apiRequest<{ candidate: CandidateRecord }>(`/api/candidates/${candidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      });
      onUpdated({ ...candidate, ...res.candidate });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update stage.');
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setError('');
    try {
      const res = await apiRequest<{ candidate: CandidateRecord }>(`/api/candidates/${candidate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
      });
      onUpdated({ ...candidate, ...res.candidate });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleRematch = async () => {
    setRematching(true);
    setError('');
    try {
      const res = await apiRequest<{ candidate: CandidateRecord }>(
        `/api/candidates/${candidate.id}/rematch`,
        {
          method: 'POST',
          body: JSON.stringify({ jobId: rematchJobId }),
        },
      );
      onUpdated(res.candidate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-evaluation failed.');
    } finally {
      setRematching(false);
    }
  };

  const handleGenerateQuestions = async () => {
    setQLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        questions: { id: string; category: string; difficulty: string; question: string; whatToLookFor: string }[];
      }>('/api/ai/interview-questions', {
        method: 'POST',
        body: JSON.stringify({ candidateId: candidate.id, jobId: candidate.jobId, category: qCategory }),
      });
      setQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate interview questions.');
    } finally {
      setQLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await apiRequest(`/api/candidates/${candidate.id}`, { method: 'DELETE' });
      onDeleted(candidate.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete candidate.');
    }
  };

  const linkedin = safeExternalUrl(candidate.linkedinUrl);
  const github = safeExternalUrl(candidate.githubUrl);

  const breakdownRows = [
    { label: 'Skills Match', val: candidate.scoreBreakdown.skillsMatch, max: 40 },
    { label: 'Experience Relevance', val: candidate.scoreBreakdown.experienceRelevance, max: 25 },
    { label: 'Education & Certs', val: candidate.scoreBreakdown.educationCerts, max: 15 },
    { label: 'Projects & Impact', val: candidate.scoreBreakdown.projectsImpact, max: 10 },
    { label: 'ATS & Clarity', val: candidate.scoreBreakdown.atsClarity, max: 10 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="print-area flex h-full w-full max-w-4xl flex-col overflow-hidden border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Top Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {candidate.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {candidate.currentRole} · {candidate.location || 'Location unspecified'} · {candidate.yearsExperience} yrs experience
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {candidate.email}
              {candidate.phone ? ` · ${candidate.phone}` : ''}
              {linkedin && (
                <>
                  {' · '}
                  <a href={linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400">
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                </>
              )}
              {github && (
                <>
                  {' · '}
                  <a href={github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400">
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                </>
              )}
            </p>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => void downloadAuthenticatedFile(`/api/candidates/${candidate.id}/file`, candidate.fileName)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" /> Resume
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" /> PDF Report
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close candidate details"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Score + Stage Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Job Match Score</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {candidate.matchScore}%
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">ATS Compatibility</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                {candidate.atsCheck.score}/100
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Target Role</p>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {candidate.jobTitle || jobs.find((j) => j.id === candidate.jobId)?.title || 'General Pool'}
              </p>
            </div>
          </div>

          {isRecruiter && (
            <div className="no-print flex flex-wrap items-center gap-2">
              <label className="text-xs text-slate-500 dark:text-slate-400">Stage:</label>
              <select
                value={candidate.stage}
                onChange={(e) => void handleStageChange(e.target.value as CandidateRecord['stage'])}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Sub-navigation tabs */}
        <div className="no-print flex gap-1 overflow-x-auto border-b border-slate-200 px-6 py-2 dark:border-slate-800">
          {[
            { id: 'overview', label: 'Overview & Rubric' },
            { id: 'ats', label: 'ATS & Skills' },
            { id: 'career', label: 'Career & Gap Plan' },
            { id: 'questions', label: 'Interview Questions' },
            { id: 'versions', label: `Versions (${candidate.versions?.length || 1})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Evidence-based Verification Banner */}
          {candidate.inconsistencyFlags.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-2 text-xs text-amber-950 dark:text-amber-100">
                  <p className="font-semibold">
                    Human Verification Requested ({candidate.inconsistencyFlags.length} item{candidate.inconsistencyFlags.length > 1 ? 's' : ''}) — do not auto-reject
                  </p>
                  {candidate.inconsistencyFlags.map((flag, i) => (
                    <div key={i} className="border-t border-amber-200 pt-2 dark:border-amber-800/60">
                      <p className="font-medium">
                        {flag.category} · Severity: {flag.severity}
                      </p>
                      <p className="mt-0.5 text-amber-900 dark:text-amber-200">Evidence: {flag.evidence}</p>
                      <p className="mt-0.5 text-amber-800 dark:text-amber-300">Suggested check: {flag.verificationQuestion}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Executive Summary
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {candidate.summary}
                </p>
              </div>

              {/* Transparent Rubric Breakdown */}
              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Explainable Match Breakdown
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Job-related criteria only · No protected attributes used
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {candidate.scoreBreakdown.explanation}
                </p>
                <div className="mt-4 space-y-3">
                  {breakdownRows.map((row) => {
                    const pct = Math.min(100, Math.round((row.val / row.max) * 100));
                    return (
                      <div key={row.label}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                          <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                            {row.val} / {row.max}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Re-match against another role */}
              <div className="no-print flex flex-wrap items-center gap-2 border-t border-slate-200 pt-5 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Re-evaluate against role:
                </span>
                <select
                  value={rematchJobId}
                  onChange={(e) => setRematchJobId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={rematching}
                  onClick={() => void handleRematch()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${rematching ? 'animate-spin' : ''}`} />
                  {rematching ? 'Re-scoring…' : 'Run AI Re-match'}
                </button>
              </div>

              {/* Experience & Projects */}
              <div className="grid gap-6 border-t border-slate-200 pt-5 md:grid-cols-2 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Experience
                  </h3>
                  <div className="mt-3 space-y-4">
                    {candidate.experience.map((exp, idx) => (
                      <div key={idx}>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {exp.role}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {exp.company} · {exp.duration}
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                          {exp.highlights.map((h, hi) => (
                            <li key={hi}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Education &amp; Certifications
                    </h3>
                    <div className="mt-2 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {candidate.education.map((edu, i) => (
                        <p key={i}>
                          <strong className="text-slate-900 dark:text-white">{edu.degree}</strong> — {edu.institution} ({edu.year})
                          {edu.gpa ? ` · GPA ${edu.gpa}` : ''}
                        </p>
                      ))}
                      {candidate.certifications.length > 0 && (
                        <p className="pt-1 text-indigo-700 dark:text-indigo-300">
                          Certifications: {candidate.certifications.join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {candidate.projects.length > 0 && (
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        Projects
                      </h3>
                      <div className="mt-2 space-y-3">
                        {candidate.projects.map((p, i) => (
                          <div key={i} className="text-xs">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {p.name}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {p.techStack.join(', ')}
                            </p>
                            <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                              {p.description} {p.impact ? `(${p.impact})` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {isRecruiter && (
                <div className="no-print border-t border-slate-200 pt-5 dark:border-slate-800">
                  <label className="mb-1.5 block font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Recruiter Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record hiring panel observations or follow-up items…"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={() => void handleSaveNotes()}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900"
                    >
                      {savingNotes ? 'Saving…' : 'Save Notes'}
                    </button>

                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Resume
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-rose-600 dark:text-rose-400">Confirm permanent delete?</span>
                        <button
                          type="button"
                          onClick={() => void handleDelete()}
                          className="rounded bg-rose-600 px-2.5 py-1 font-medium text-white"
                        >
                          Yes, delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="text-slate-500 hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'ats' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Formatting</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {candidate.atsCheck.formattingScore}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Readability</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {candidate.atsCheck.readabilityScore}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Keyword Alignment</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {candidate.atsCheck.keywordDensityScore}%
                  </p>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    Matched Skills ({candidate.matchedSkills.length})
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {candidate.matchedSkills.length > 0
                      ? candidate.matchedSkills.join(' · ')
                      : 'None recorded.'}
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-rose-700 dark:text-rose-400">
                    Missing / Gap Skills ({candidate.missingSkills.length})
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {candidate.missingSkills.length > 0
                      ? candidate.missingSkills.join(' · ')
                      : 'No missing target skills identified.'}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 border-t border-slate-200 pt-5 md:grid-cols-2 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Key Strengths
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    {candidate.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Resume Improvement Suggestions
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    {candidate.improvements.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid gap-6 border-t border-slate-200 pt-5 md:grid-cols-2 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Passed ATS Checks
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-emerald-700 dark:text-emerald-400">
                    {candidate.atsCheck.passedChecks.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    ATS Formatting Warnings
                  </h3>
                  {candidate.atsCheck.issues.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No formatting issues detected.</p>
                  ) : (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-700 dark:text-amber-400">
                      {candidate.atsCheck.issues.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'career' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Recommended Career Roles
                </h3>
                <div className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {candidate.careerRecommendations.map((rec, i) => (
                    <div key={i} className="flex items-start justify-between gap-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{rec.role}</p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{rec.reason}</p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        {rec.fitPercent}% fit
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Skill Gap Learning Roadmap
                </h3>
                {candidate.skillGapRoadmap.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No major skill gaps identified for the current role.</p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {candidate.skillGapRoadmap.map((g, i) => (
                      <div key={i} className="py-3 text-xs">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {g.skill} · Priority: {g.priority} · Est. {g.estimatedTime}
                        </p>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                          Recommended: {g.recommendedResource}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'questions' && (
            <div className="space-y-4">
              <div className="no-print flex flex-wrap items-center gap-3">
                <select
                  value={qCategory}
                  onChange={(e) => setQCategory(e.target.value as typeof qCategory)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="Mixed">Mixed Technical &amp; HR</option>
                  <option value="Technical">Technical Deep-Dive</option>
                  <option value="HR">Behavioral &amp; HR</option>
                  <option value="Aptitude">Problem-Solving &amp; Aptitude</option>
                </select>
                <button
                  type="button"
                  disabled={qLoading}
                  onClick={() => void handleGenerateQuestions()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {qLoading ? 'Generating with Gemini…' : 'Generate Tailored Questions'}
                </button>
              </div>

              {questions.length === 0 ? (
                <p className="py-6 text-xs text-slate-500 dark:text-slate-400">
                  Generate interview questions tailored directly to {candidate.name}&apos;s projects, strengths, and skill gaps for this role.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {questions.map((q, idx) => (
                    <div key={q.id || idx} className="py-4">
                      <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                        {q.category} · {q.difficulty}
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                        {idx + 1}. {q.question}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        What to look for: {q.whatToLookFor}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'versions' && (
            <div className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {(candidate.versions || []).map((v) => (
                <div key={v.version} className="py-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Version {v.version} · {v.fileName}
                    </p>
                    <span className="font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {v.matchScore}% match
                    </span>
                  </div>
                  <p className="mt-1 text-slate-500">
                    Uploaded {new Date(v.uploadedAt).toLocaleDateString()} · Hash {v.fileHash.slice(0, 10)}…
                  </p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{v.summary}</p>
                  {v.skillsAdded.length > 0 && (
                    <p className="mt-1 text-emerald-700 dark:text-emerald-400">
                      Skills added: {v.skillsAdded.join(', ')}
                    </p>
                  )}
                  <p className="mt-0.5 text-slate-500">{v.notes}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
