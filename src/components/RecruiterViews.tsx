import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  AlertTriangle,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, downloadAuthenticatedFile } from '../api';
import type {
  AppView,
  CandidateRecord,
  CommunicationRecord,
  InterviewRecord,
  JobPosting,
  UploadHistoryItem,
} from '../types';

/* ------------------- 1. RECRUITER OVERVIEW ------------------- */
interface DashboardSummary {
  metrics: {
    totalCandidates: number;
    totalResumes: number;
    avgScore: number;
    shortlisted: number;
    pendingEvaluations: number;
    flaggedCount: number;
    activeJobs: number;
    upcomingInterviews: number;
  };
  skillDistribution: { skill: string; count: number }[];
  jobStats: { jobId: string; title: string; fullTitle: string; applicants: number; avgScore: number; shortlisted: number }[];
  pipeline: { stage: string; count: number }[];
  scoreBands: { band: string; count: number }[];
  topCandidates: {
    id: string;
    name: string;
    currentRole: string;
    jobTitle: string;
    matchScore: number;
    stage: string;
    atsScore: number;
  }[];
  recentActivity: { id: string; actorName: string; action: string; details: string; createdAt: string }[];
}

export function RecruiterOverview({
  onNavigate,
  onSelectCandidateId,
}: {
  onNavigate: (view: AppView) => void;
  onSelectCandidateId: (id: string) => void;
}) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<DashboardSummary>('/api/dashboard/summary')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'));
  }, []);

  if (error) {
    return <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>;
  }
  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        ))}
      </div>
    );
  }

  const kpis = [
    { label: 'Total Candidates', value: data.metrics.totalCandidates, sub: `${data.metrics.totalResumes} resumes processed` },
    { label: 'Average Match Score', value: `${data.metrics.avgScore}%`, sub: 'Explainable 100-pt rubric' },
    { label: 'Shortlisted & Beyond', value: data.metrics.shortlisted, sub: `${data.metrics.upcomingInterviews} upcoming interviews` },
    { label: 'Pending Review', value: data.metrics.pendingEvaluations, sub: `${data.metrics.flaggedCount} verification flag(s)` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Recruitment Analytics Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live pipeline health, top-ranked talent, and skill distribution across {data.metrics.activeJobs} active role(s).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void downloadAuthenticatedFile('/api/export/candidates.csv', 'talentcloud_candidates_report.csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Upload className="h-3.5 w-3.5" /> Upload Resumes
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {k.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Skill Distribution Across Pool
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Most frequent extracted technical skills
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.skillDistribution} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis dataKey="skill" type="category" width={110} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#2563EB" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Job-Wise Candidates &amp; Avg Match
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Applicant volume vs. average match score
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.jobStats} margin={{ bottom: 16, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="title" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="applicants" name="Applicants" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="shortlisted" name="Shortlisted" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pipeline & Score Bands */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Recruitment Pipeline Stages
          </h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.pipeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Match Score Distribution
          </h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.scoreBands}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="band" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Ranked + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Top-Ranked Candidates
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('candidates')}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 font-medium">Candidate</th>
                  <th className="py-2 font-medium">Target Role</th>
                  <th className="py-2 font-medium">Stage</th>
                  <th className="py-2 text-right font-medium">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {data.topCandidates.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCandidateId(c.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-slate-500">{c.currentRole}</p>
                    </td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-300">{c.jobTitle}</td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-300">{c.stage}</td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {c.matchScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Recent Activity
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/70">
            {data.recentActivity.map((act) => (
              <div key={act.id} className="py-2.5 text-xs">
                <p className="text-slate-800 dark:text-slate-200">{act.details}</p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                  {act.actorName} · {new Date(act.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------- 2. UPLOAD RESUMES & ASYNC QUEUE ------------------- */
export function UploadResumesView({
  jobs,
  onUploadedRefresh,
  onSelectCandidateId,
}: {
  jobs: JobPosting[];
  onUploadedRefresh: () => void;
  onSelectCandidateId: (id: string) => void;
}) {
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [history, setHistory] = useState<UploadHistoryItem[]>([]);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!selectedJobId && jobs[0]?.id) setSelectedJobId(jobs[0].id);
  }, [jobs, selectedJobId]);

  const loadHistory = () => {
    apiRequest<{ history: UploadHistoryItem[] }>('/api/uploads/history')
      .then((res) => setHistory(res.history))
      .catch(() => undefined);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (!activeBatchId) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await apiRequest<{ done: boolean; items: UploadHistoryItem[] }>(
          `/api/uploads/status/${activeBatchId}`,
        );
        loadHistory();
        if (res.done) {
          setActiveBatchId(null);
          setStatusMsg('Batch screening finished. Results are ready below and in the Candidates directory.');
          onUploadedRefresh();
        }
      } catch {
        setActiveBatchId(null);
      }
    }, 1800);
    return () => window.clearInterval(timer);
  }, [activeBatchId, onUploadedRefresh]);

  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList) return;
    const valid: File[] = [];
    for (const f of Array.from(fileList)) {
      const lower = f.name.toLowerCase();
      if (lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.txt')) {
        valid.push(f);
      }
    }
    if (valid.length < fileList.length) {
      setError('Only PDF, DOCX, and TXT resumes are supported.');
    } else {
      setError('');
    }
    setSelectedFiles((prev) => [...prev, ...valid].slice(0, 10));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0 || !selectedJobId) return;
    setUploading(true);
    setError('');
    setStatusMsg('');
    try {
      const fd = new FormData();
      fd.append('jobId', selectedJobId);
      for (const file of selectedFiles) {
        fd.append('files', file);
      }
      const res = await apiRequest<{ batchId: string; message: string }>('/api/resumes/upload', {
        method: 'POST',
        body: fd,
      });
      setSelectedFiles([]);
      setActiveBatchId(res.batchId);
      setStatusMsg(`${res.message} Monitoring queue status…`);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Upload &amp; Screen Resumes
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Bulk drag-and-drop ingestion with SHA-256 duplicate detection, async queueing, and explainable Gemini scoring.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Target Job Posting:
          </label>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="min-w-[260px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({j.department})
              </option>
            ))}
          </select>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilesAdded(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
            dragActive
              ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
              : 'border-slate-300 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-950/40'
          }`}
        >
          <Upload className="h-8 w-8 text-blue-600 dark:text-blue-400" />
          <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
            Drag and drop up to 10 resumes here
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supports PDF, DOCX, and TXT · Max 10 MB per file
          </p>
          <label className="mt-4 cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900">
            Browse Files
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.txt"
              onChange={(e) => handleFilesAdded(e.target.files)}
              className="hidden"
            />
          </label>
        </div>

        {selectedFiles.length > 0 && (
          <div className="mt-4 space-y-2">
            {selectedFiles.map((f, idx) => (
              <div key={`${f.name}-${idx}`} className="flex items-center justify-between border-b border-slate-100 py-2 text-xs dark:border-slate-800">
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                  {f.name} · {(f.size / 1024).toFixed(0)} KB
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            <div className="pt-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleUpload()}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {uploading ? 'Queueing…' : `Upload & Screen ${selectedFiles.length} Resume(s)`}
              </button>
            </div>
          </div>
        )}

        {statusMsg && (
          <p className="mt-4 text-xs font-medium text-blue-700 dark:text-blue-300">{statusMsg}</p>
        )}
        {error && (
          <p className="mt-4 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
        )}
      </div>

      {/* Upload History Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Upload &amp; Processing History
          </h2>
          {activeBatchId && (
            <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Processing queue active…
            </span>
          )}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-2 font-medium">File</th>
                <th className="py-2 font-medium">Target Role</th>
                <th className="py-2 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Match Score</th>
                <th className="py-2 text-right font-medium">Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {history.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5">
                    {h.candidateId ? (
                      <button
                        type="button"
                        onClick={() => onSelectCandidateId(h.candidateId!)}
                        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {h.fileName}
                      </button>
                    ) : (
                      <span className="font-medium text-slate-800 dark:text-slate-200">{h.fileName}</span>
                    )}
                    {h.errorMessage && (
                      <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                        {h.errorMessage}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{h.jobTitle}</td>
                  <td
                    className={`py-2.5 font-medium ${
                      h.status === 'Completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : h.status === 'Duplicate'
                        ? 'text-amber-700 dark:text-amber-400'
                        : h.status === 'Failed'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {h.status}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    {typeof h.matchScore === 'number' ? `${h.matchScore}%` : '—'}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                    {new Date(h.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ------------------- 3. CANDIDATES DIRECTORY + SEMANTIC SEARCH ------------------- */
export function CandidatesDirectoryView({
  candidates,
  jobs,
  compareIds,
  onToggleCompare,
  onOpenCompare,
  onSelectCandidate,
  onRefresh,
}: {
  candidates: CandidateRecord[];
  jobs: JobPosting[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onOpenCompare: () => void;
  onSelectCandidate: (c: CandidateRecord) => void;
  onRefresh: () => void;
}) {
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'matchScore' | 'atsScore' | 'experience' | 'newest'>('matchScore');

  // Natural-language semantic search
  const [nlQuery, setNlQuery] = useState('');
  const [nlBusy, setNlBusy] = useState(false);
  const [nlResult, setNlResult] = useState<{
    interpretation: string;
    matches: { candidateId: string; relevance: number; reason: string; candidate: CandidateRecord }[];
  } | null>(null);
  const [nlError, setNlError] = useState('');

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nlQuery.trim().length < 3) return;
    setNlBusy(true);
    setNlError('');
    try {
      const res = await apiRequest<{
        interpretation: string;
        matches: { candidateId: string; relevance: number; reason: string; candidate: CandidateRecord }[];
      }>('/api/search/semantic', {
        method: 'POST',
        body: JSON.stringify({ query: nlQuery }),
      });
      setNlResult(res);
    } catch (err) {
      setNlError(err instanceof Error ? err.message : 'Semantic search failed.');
    } finally {
      setNlBusy(false);
    }
  };

  const filtered = candidates
    .filter((c) => {
      if (jobFilter !== 'all' && c.jobId !== jobFilter) return false;
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (flaggedOnly && c.inconsistencyFlags.length === 0) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.currentRole.toLowerCase().includes(q) ||
          c.skills.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'atsScore') return b.atsCheck.score - a.atsCheck.score;
      if (sortBy === 'experience') return b.yearsExperience - a.yearsExperience;
      if (sortBy === 'newest') return b.uploadedAt.localeCompare(a.uploadedAt);
      return b.matchScore - a.matchScore;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Candidate Ranking &amp; Screening
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Transparent job-related scoring, multi-factor filtering, and semantic search.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {compareIds.length >= 2 && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Compare Selected ({compareIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => void downloadAuthenticatedFile('/api/export/candidates.csv', 'talentcloud_candidates_report.csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Natural-Language Semantic Search Bar */}
      <form
        onSubmit={(e) => void handleSemanticSearch(e)}
        className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
          Natural-language AI candidate search
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={nlQuery}
            onChange={(e) => setNlQuery(e.target.value)}
            placeholder='e.g. "Find Python and AWS Lambda engineers with 3+ years experience"'
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            disabled={nlBusy}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {nlBusy ? 'Searching…' : 'AI Search'}
          </button>
          {nlResult && (
            <button
              type="button"
              onClick={() => {
                setNlResult(null);
                setNlQuery('');
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Clear
            </button>
          )}
        </div>
        {nlError && <p className="mt-2 text-xs text-rose-600">{nlError}</p>}
        {nlResult && (
          <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Interpretation: {nlResult.interpretation} ({nlResult.matches.length} match{nlResult.matches.length === 1 ? '' : 'es'})
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {nlResult.matches.map((m) => (
                <div
                  key={m.candidateId}
                  onClick={() => onSelectCandidate(m.candidate)}
                  className="flex cursor-pointer items-start justify-between gap-4 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div>
                    <p className="font-semibold text-blue-600 dark:text-blue-400">
                      {m.candidate.name} · {m.candidate.currentRole}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">{m.reason}</p>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {m.relevance}% rel
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, role, email, or skill…"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Roles</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Stages</option>
          {['New', 'Screened', 'Shortlisted', 'Interview', 'Offer', 'Rejected'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="matchScore">Sort: Match Score</option>
          <option value="atsScore">Sort: ATS Score</option>
          <option value="experience">Sort: Experience</option>
          <option value="newest">Sort: Newest</option>
        </select>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
            className="rounded border-slate-300"
          />
          Verification flags only
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="w-10 px-4 py-3 font-medium">Cmp</th>
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Target Role</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Top Skills</th>
              <th className="px-4 py-3 text-right font-medium">Exp</th>
              <th className="px-4 py-3 text-right font-medium">ATS</th>
              <th className="px-4 py-3 text-right font-medium">Match</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                  No candidates match your current filters.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(c.id)}
                      onChange={() => onToggleCompare(c.id)}
                      aria-label={`Select ${c.name} for comparison`}
                      className="rounded border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onSelectCandidate(c)}
                      className="text-left font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                    >
                      {c.name}
                    </button>
                    <p className="text-slate-500 dark:text-slate-400">{c.currentRole}</p>
                    {c.inconsistencyFlags.length > 0 && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="h-3 w-3" /> Needs human review
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {c.jobTitle || jobs.find((j) => j.id === c.jobId)?.title || 'General'}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                    {c.stage}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-slate-600 dark:text-slate-400">
                    {c.skills.slice(0, 4).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {c.yearsExperience}y
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                    {c.atsCheck.score}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {c.matchScore}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------- 4. SIDE-BY-SIDE COMPARISON ------------------- */
export function CompareCandidatesView({
  candidates,
  compareIds,
  onToggleCompare,
}: {
  candidates: CandidateRecord[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
}) {
  const selected = candidates.filter((c) => compareIds.includes(c.id)).slice(0, 4);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Side-by-Side Candidate Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Select 2 to 4 candidates to evaluate skills, experience, education, ATS scores, and skill gaps transparently.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {candidates.map((c) => {
          const active = compareIds.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onToggleCompare(c.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {c.name} ({c.matchScore}%)
            </button>
          );
        })}
      </div>

      {selected.length < 2 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Select at least 2 candidates above to display the comparison matrix.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
              <tr>
                <th className="w-40 p-4 font-semibold text-slate-500">Criterion</th>
                {selected.map((c) => (
                  <th key={c.id} className="p-4">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                    <p className="font-normal text-slate-500">{c.currentRole}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <tr>
                <td className="p-4 font-medium text-slate-500">Match Score</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 font-mono text-xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {c.matchScore}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Score Rationale</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 leading-relaxed text-slate-600 dark:text-slate-300">
                    {c.scoreBreakdown.explanation}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">ATS Score</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 font-mono font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {c.atsCheck.score}/100
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Experience</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {c.yearsExperience} years
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Education</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 text-slate-700 dark:text-slate-300">
                    {c.education.map((e) => `${e.degree}, ${e.institution} (${e.year})`).join('; ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Technical Skills</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 text-slate-700 dark:text-slate-300">
                    {c.skills.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Missing Skills</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 text-rose-700 dark:text-rose-400">
                    {c.missingSkills.length > 0 ? c.missingSkills.join(', ') : 'None'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Certifications</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 text-slate-700 dark:text-slate-300">
                    {c.certifications.length > 0 ? c.certifications.join('; ') : 'None listed'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Key Strengths</td>
                {selected.map((c) => (
                  <td key={c.id} className="p-4 text-slate-700 dark:text-slate-300">
                    <ul className="list-disc space-y-1 pl-4">
                      {c.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ------------------- 5. JOBS MANAGEMENT (SHARED WITH CANDIDATE VIEW) ------------------- */
export function JobsManagementView({
  jobs,
  isRecruiter,
  onRefresh,
  onFilterCandidatesByJob,
}: {
  jobs: JobPosting[];
  isRecruiter: boolean;
  onRefresh: () => void;
  onFilterCandidatesByJob: (jobId: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobPosting | null>(null);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [workType, setWorkType] = useState<'Remote' | 'Hybrid' | 'On-site'>('Hybrid');
  const [employmentType, setEmploymentType] = useState<'Full-time' | 'Internship' | 'Contract'>('Full-time');
  const [experienceMin, setExperienceMin] = useState(1);
  const [experienceMax, setExperienceMax] = useState(5);
  const [salaryRange, setSalaryRange] = useState('$80k - $120k');
  const [educationRequired, setEducationRequired] = useState('B.Tech / B.S. in Computer Science or equivalent');
  const [requiredSkillsText, setRequiredSkillsText] = useState('');
  const [preferredSkillsText, setPreferredSkillsText] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'Active' | 'Paused' | 'Closed'>('Active');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [empFilter, setEmpFilter] = useState('all');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDepartment('Engineering');
    setLocation('Remote');
    setWorkType('Hybrid');
    setEmploymentType('Full-time');
    setExperienceMin(1);
    setExperienceMax(5);
    setSalaryRange('$80k - $120k');
    setEducationRequired('B.Tech / B.S. in Computer Science or equivalent');
    setRequiredSkillsText('Python, AWS Lambda, SQL');
    setPreferredSkillsText('Docker, Terraform');
    setDescription('');
    setStatus('Active');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (j: JobPosting) => {
    setEditing(j);
    setTitle(j.title);
    setDepartment(j.department);
    setLocation(j.location);
    setWorkType(j.workType);
    setEmploymentType(j.employmentType);
    setExperienceMin(j.experienceMin);
    setExperienceMax(j.experienceMax);
    setSalaryRange(j.salaryRange);
    setEducationRequired(j.educationRequired);
    setRequiredSkillsText(j.requiredSkills.join(', '));
    setPreferredSkillsText(j.preferredSkills.join(', '));
    setDescription(j.description);
    setStatus(j.status);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      title,
      department,
      location,
      workType,
      employmentType,
      experienceMin: Number(experienceMin),
      experienceMax: Number(experienceMax),
      salaryRange,
      educationRequired,
      description,
      status,
      requiredSkills: requiredSkillsText.split(',').map((s) => s.trim()).filter(Boolean),
      preferredSkills: preferredSkillsText.split(',').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing) {
        await apiRequest(`/api/jobs/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/api/jobs', { method: 'POST', body: JSON.stringify(payload) });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/jobs/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const handleToggleSave = async (id: string) => {
    await apiRequest(`/api/jobs/${id}/toggle-save`, { method: 'POST' });
    onRefresh();
  };

  const visibleJobs = jobs.filter((j) => empFilter === 'all' || j.employmentType === empFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isRecruiter ? 'Job Postings & Requirements' : 'Recommended & Open Jobs'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isRecruiter
              ? 'Define required skills and experience criteria used transparently in AI scoring.'
              : 'Matches calculated directly against your extracted resume skills.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={empFilter}
            onChange={(e) => setEmpFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Internship">Internship</option>
            <option value="Contract">Contract</option>
          </select>
          {isRecruiter && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> New Job Posting
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {visibleJobs.map((j) => (
          <div key={j.id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {j.title}
                </h2>
                <span
                  className={`text-xs font-medium ${
                    j.status === 'Active'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {j.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {j.department} · {j.location} · {j.workType} · {j.employmentType} · {j.experienceMin}-{j.experienceMax} yrs · {j.salaryRange}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {j.description}
              </p>
              <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                <strong>Required:</strong> {j.requiredSkills.join(', ')}
                {j.preferredSkills.length > 0 && (
                  <>
                    {' · '}
                    <strong>Preferred:</strong> {j.preferredSkills.join(', ')}
                  </>
                )}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-col lg:items-end">
              {isRecruiter ? (
                <>
                  <div className="text-left lg:text-right">
                    <p className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                      {j.applicantCount ?? 0} candidates
                    </p>
                    <p className="text-xs text-slate-500">Avg score: {j.avgScore ?? 0}%</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onFilterCandidatesByJob(j.id)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
                    >
                      View Candidates
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(j)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(j.id)}
                      aria-label={`Delete ${j.title}`}
                      className="rounded-lg border border-slate-300 p-1.5 text-slate-500 hover:text-rose-600 dark:border-slate-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {typeof j.candidateMatchPercent === 'number' && (
                    <div className="text-left lg:text-right">
                      <p className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        {j.candidateMatchPercent}%
                      </p>
                      <p className="text-xs text-slate-500">Estimated skill fit</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleToggleSave(j.id)}
                    className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                      j.isSaved
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                        : 'border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {j.isSaved ? 'Saved' : 'Save Job'}
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={(e) => void handleSave(e)}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Job Posting' : 'Create Job Posting'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Job Title</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Department</label>
                <input required value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Location</label>
                <input required value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Work Mode</label>
                <select value={workType} onChange={(e) => setWorkType(e.target.value as typeof workType)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Employment Type</label>
                <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as typeof employmentType)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Min / Max Experience (yrs)</label>
                <div className="flex gap-2">
                  <input type="number" min={0} value={experienceMin} onChange={(e) => setExperienceMin(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                  <input type="number" min={0} value={experienceMax} onChange={(e) => setExperienceMax(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Salary Range</label>
                <input value={salaryRange} onChange={(e) => setSalaryRange(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Required Skills (comma-separated)</label>
                <input required value={requiredSkillsText} onChange={(e) => setRequiredSkillsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Preferred Skills (comma-separated)</label>
                <input value={preferredSkillsText} onChange={(e) => setPreferredSkillsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Job Description</label>
                <textarea required minLength={20} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Education Requirement</label>
                <input value={educationRequired} onChange={(e) => setEducationRequired(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
            </div>
            {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60">
                {busy ? 'Saving…' : 'Save Posting'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ------------------- 6. INTERVIEWS & FEEDBACK ------------------- */
export function InterviewsView({ candidates }: { candidates: CandidateRecord[] }) {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [candidateId, setCandidateId] = useState(candidates[0]?.id || '');
  const [scheduledAt, setScheduledAt] = useState(() => new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16));
  const [mode, setMode] = useState<InterviewRecord['mode']>('Technical Panel');
  const [interviewerName, setInterviewerName] = useState('Elena Vance');
  const [meetingLink, setMeetingLink] = useState('');
  const [feedbackId, setFeedbackId] = useState<string | null>(null);
  const [techRating, setTechRating] = useState(4);
  const [commRating, setCommRating] = useState(4);
  const [fitRating, setFitRating] = useState(4);
  const [fbNotes, setFbNotes] = useState('');
  const [rec, setRec] = useState<'Strong Hire' | 'Hire' | 'Hold' | 'No Hire'>('Hire');
  const [error, setError] = useState('');

  const load = () => {
    apiRequest<{ interviews: InterviewRecord[] }>('/api/interviews')
      .then((res) => setInterviews(res.interviews))
      .catch(() => undefined);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/interviews', {
        method: 'POST',
        body: JSON.stringify({
          candidateId,
          scheduledAt: new Date(scheduledAt).toISOString(),
          durationMinutes: 45,
          mode,
          interviewerName,
          meetingLink,
        }),
      });
      setMeetingLink('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule interview.');
    }
  };

  const handleSaveFeedback = async (id: string) => {
    try {
      await apiRequest(`/api/interviews/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          feedback: {
            technicalRating: techRating,
            communicationRating: commRating,
            roleFitRating: fitRating,
            notes: fbNotes,
            recommendation: rec,
          },
        }),
      });
      setFeedbackId(null);
      setFbNotes('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save feedback.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Interview Scheduling &amp; Feedback
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Coordinate interview rounds and record structured human evaluations.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSchedule(e)}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <select value={candidateId} onChange={(e) => setCandidateId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.matchScore}%)
            </option>
          ))}
        </select>
        <input type="datetime-local" required value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
        <select value={mode} onChange={(e) => setMode(e.target.value as InterviewRecord['mode'])} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
          <option value="Video">Video</option>
          <option value="Technical Panel">Technical Panel</option>
          <option value="HR Call">HR Call</option>
          <option value="On-site">On-site</option>
        </select>
        <input placeholder="Interviewer name" required value={interviewerName} onChange={(e) => setInterviewerName(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700">
          Schedule Round
        </button>
      </form>
      {error && <p className="text-xs text-rose-600">{error}</p>}

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {interviews.map((i) => (
          <div key={i.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {i.candidateName} — {i.jobTitle}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {new Date(i.scheduledAt).toLocaleString()} · {i.mode} · {i.durationMinutes} min · Panel: {i.interviewerName} · Status: {i.status}
                </p>
                {i.meetingLink && (
                  <a href={i.meetingLink} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline dark:text-blue-400">
                    Meeting link <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              {!i.feedback && (
                <button
                  type="button"
                  onClick={() => setFeedbackId(feedbackId === i.id ? null : i.id)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Log Feedback
                </button>
              )}
            </div>

            {i.feedback && (
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950/60">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Recommendation: {i.feedback.recommendation} · Tech {i.feedback.technicalRating}/5 · Comm {i.feedback.communicationRating}/5 · Fit {i.feedback.roleFitRating}/5
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{i.feedback.notes}</p>
              </div>
            )}

            {feedbackId === i.id && (
              <div className="mt-3 grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-4 dark:border-slate-700 dark:bg-slate-950">
                <div>
                  <label className="mb-1 block font-medium">Technical (1-5)</label>
                  <input type="number" min={1} max={5} value={techRating} onChange={(e) => setTechRating(Number(e.target.value))} className="w-full rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Communication (1-5)</label>
                  <input type="number" min={1} max={5} value={commRating} onChange={(e) => setCommRating(Number(e.target.value))} className="w-full rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Role Fit (1-5)</label>
                  <input type="number" min={1} max={5} value={fitRating} onChange={(e) => setFitRating(Number(e.target.value))} className="w-full rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Decision</label>
                  <select value={rec} onChange={(e) => setRec(e.target.value as typeof rec)} className="w-full rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
                    <option value="Strong Hire">Strong Hire</option>
                    <option value="Hire">Hire</option>
                    <option value="Hold">Hold</option>
                    <option value="No Hire">No Hire</option>
                  </select>
                </div>
                <textarea rows={2} value={fbNotes} onChange={(e) => setFbNotes(e.target.value)} placeholder="Structured interview notes…" className="rounded border border-slate-300 px-3 py-2 sm:col-span-4 dark:border-slate-700 dark:bg-slate-900" />
                <div className="sm:col-span-4">
                  <button type="button" onClick={() => void handleSaveFeedback(i.id)} className="rounded-lg bg-blue-600 px-4 py-1.5 font-medium text-white">
                    Submit Feedback
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------- 7. AI CANDIDATE COMMUNICATION ASSISTANT ------------------- */
export function CommunicationsView({ candidates }: { candidates: CandidateRecord[] }) {
  const [logs, setLogs] = useState<CommunicationRecord[]>([]);
  const [candidateId, setCandidateId] = useState(candidates[0]?.id || '');
  const [type, setType] = useState<CommunicationRecord['type']>('Interview Invite');
  const [extraContext, setExtraContext] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadLogs = () => {
    apiRequest<{ communications: CommunicationRecord[] }>('/api/communications')
      .then((res) => setLogs(res.communications))
      .catch(() => undefined);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleGenerate = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ subject: string; body: string }>('/api/ai/communication/generate', {
        method: 'POST',
        body: JSON.stringify({ candidateId, type, extraContext }),
      });
      setSubject(res.subject);
      setBody(res.body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate email draft.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveLog = async () => {
    if (!subject.trim() || !body.trim()) return;
    setError('');
    try {
      await apiRequest('/api/communications', {
        method: 'POST',
        body: JSON.stringify({ candidateId, type, subject, body, status: 'Queued (Demo)' }),
      });
      setNotice('Saved to communication log (demo queue — configure an SMTP/SES provider before sending live emails).');
      loadLogs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save communication.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          AI Candidate Communication Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Draft respectful interview invites, selection letters, follow-ups, and rejection notes grounded in candidate strengths.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 sm:grid-cols-3">
          <select value={candidateId} onChange={(e) => setCandidateId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.email}
              </option>
            ))}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
            <option value="Interview Invite">Interview Invite</option>
            <option value="Selection">Selection / Offer</option>
            <option value="Follow-up">Follow-up</option>
            <option value="Rejection">Respectful Rejection</option>
            <option value="Custom">Custom Update</option>
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGenerate()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? 'Drafting with Gemini…' : 'Generate Email Draft'}
          </button>
        </div>
        <input
          value={extraContext}
          onChange={(e) => setExtraContext(e.target.value)}
          placeholder="Optional note (e.g. proposed interview slots, next steps)…"
          className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />

        <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email subject line"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            rows={7}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Email message body…"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleSaveLog()}
              disabled={!subject || !body}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
            >
              Save to Communication Log
            </button>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <AlertCircle className="h-3.5 w-3.5" /> Demonstration queue mode (no live SMTP configured)
            </span>
          </div>
          {notice && <p className="text-xs text-emerald-700 dark:text-emerald-400">{notice}</p>}
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Communication History
        </h2>
        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/70">
          {logs.map((l) => (
            <div key={l.id} className="py-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {l.subject}
                </p>
                <span className="text-slate-500">
                  {l.type} · {l.status} · {new Date(l.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-slate-500">To: {l.candidateName} ({l.candidateEmail})</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
