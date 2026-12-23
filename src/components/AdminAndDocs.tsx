import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import type { AuditLogItem, PlatformSettings, SafeUser } from '../types';

/* ------------------- ADMIN DASHBOARD ------------------- */
interface AdminOverviewData {
  users: SafeUser[];
  auditLogs: AuditLogItem[];
  settings: PlatformSettings;
  metrics: {
    totalUsers: number;
    recruiters: number;
    candidates: number;
    totalJobs: number;
    totalCandidatesScreened: number;
    totalUploadMB: number;
    apiRequests: number;
    apiErrors: number;
    avgApiLatencyMs: number;
  };
}

export function AdminConsoleView() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [weights, setWeights] = useState<PlatformSettings['scoringWeights'] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => {
    apiRequest<AdminOverviewData>('/api/admin/overview')
      .then((res) => {
        setData(res);
        setWeights(res.settings.scoringWeights);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load admin console.'));
  };

  useEffect(() => {
    load();
  }, []);

  const updateUser = async (id: string, patch: { role?: SafeUser['role']; active?: boolean }) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const saveWeights = async () => {
    if (!weights) return;
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    if (sum !== 100) {
      setError(`Scoring weights must add up to 100 (currently ${sum}).`);
      return;
    }
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ scoringWeights: weights }),
      });
      setNotice('Global scoring weights updated.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save weights.');
    }
  };

  if (!data) {
    return error ? (
      <p className="text-sm text-rose-600">{error}</p>
    ) : (
      <p className="text-sm text-slate-500">Loading administrator console…</p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Administrator Governance Console
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage users and permissions, tune transparent scoring weights, monitor API latency, and review audit logs.
        </p>
      </div>

      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
      {notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">{notice}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Registered Users</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {data.metrics.totalUsers}
          </p>
          <p className="mt-1 text-xs text-slate-500">{data.metrics.recruiters} recruiters · {data.metrics.candidates} candidates</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Screened Resumes</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {data.metrics.totalCandidatesScreened}
          </p>
          <p className="mt-1 text-xs text-slate-500">{data.metrics.totalUploadMB} MB stored</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">API Requests (Session)</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {data.metrics.apiRequests}
          </p>
          <p className="mt-1 text-xs text-slate-500">{data.metrics.apiErrors} error responses</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Avg API Response Time</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {data.metrics.avgApiLatencyMs} ms
          </p>
          <p className="mt-1 text-xs text-slate-500">Retention policy: {data.settings.dataRetentionDays} days</p>
        </div>
      </div>

      {/* Scoring Weights */}
      {weights && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Global Explainable Scoring Weights (Total: {Object.values(weights).reduce((a, b) => a + b, 0)})
            </h2>
            <button type="button" onClick={() => void saveWeights()} className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700">
              Save Weights
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">{data.settings.biasGuardrailNote}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {(
              [
                ['skillsMatch', 'Skills Match'],
                ['experienceRelevance', 'Experience'],
                ['educationCerts', 'Education/Certs'],
                ['projectsImpact', 'Projects'],
                ['atsClarity', 'ATS Clarity'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">{label}</label>
                <input
                  type="number"
                  min={0}
                  max={70}
                  value={weights[key]}
                  onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Management */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          User Accounts &amp; RBAC
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2 font-medium">Name</th>
                <th className="py-2 font-medium">Email</th>
                <th className="py-2 font-medium">Role</th>
                <th className="py-2 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 font-medium text-slate-900 dark:text-white">{u.name}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{u.email}</td>
                  <td className="py-2.5">
                    <select
                      value={u.role}
                      onChange={(e) => void updateUser(u.id, { role: e.target.value as SafeUser['role'] })}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="recruiter">recruiter</option>
                      <option value="candidate">candidate</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className={`py-2.5 font-medium ${u.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}>
                    {u.active ? 'Active' : 'Disabled'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => void updateUser(u.id, { active: !u.active })}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      {u.active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Security &amp; Activity Audit Logs
        </h2>
        <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {data.auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 text-xs">
              <p className="font-medium text-slate-900 dark:text-white">
                {log.action} · {log.actorName} ({log.actorRole})
              </p>
              <p className="text-slate-600 dark:text-slate-400">{log.details}</p>
              <p className="font-mono text-[11px] tabular-nums text-slate-400">
                {new Date(log.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------- AWS ARCHITECTURE & PYTHON LAMBDA VIEWER ------------------- */
interface ArchFile {
  name: string;
  path: string;
  language: string;
  content: string;
}

export function ArchitectureViewer() {
  const [files, setFiles] = useState<ArchFile[]>([]);
  const [activePath, setActivePath] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ files: ArchFile[] }>('/api/architecture/files')
      .then((res) => {
        setFiles(res.files);
        if (res.files[0]) setActivePath(res.files[0].path);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load AWS blueprints.'));
  }, []);

  const activeFile = files.find((f) => f.path === activePath);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          AWS Serverless Blueprint &amp; Python Lambdas
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Inspect the deployment-ready AWS SAM template, S3/SQS/SNS/DynamoDB design, and all eight Python 3.12 Lambda handlers included in the repository.
        </p>
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-3 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Repository Files
          </p>
          <div className="space-y-1">
            {files.map((f) => (
              <button
                key={f.path}
                type="button"
                onClick={() => setActivePath(f.path)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  activePath === f.path
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate font-mono">{f.path}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100 lg:col-span-8 dark:border-slate-800">
          {activeFile ? (
            <>
              <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-mono text-xs text-blue-400">{activeFile.path}</span>
                <span className="text-[11px] text-slate-400">{activeFile.language}</span>
              </div>
              <pre className="max-h-[600px] overflow-auto font-mono text-xs leading-relaxed text-slate-200">
                {activeFile.content}
              </pre>
            </>
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">Select a blueprint file to view source code.</p>
          )}
        </div>
      </div>
    </div>
  );
}
