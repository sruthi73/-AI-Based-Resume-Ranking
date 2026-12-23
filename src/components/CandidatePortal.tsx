import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Printer, Upload } from 'lucide-react';
import { apiRequest } from '../api';
import type {
  AppView,
  AssessmentRecord,
  CandidateRecord,
  InterviewRecord,
  JobPosting,
  SafeUser,
} from '../types';

/* ------------------- 1. CANDIDATE OVERVIEW ------------------- */
export function CandidateOverview({
  myResumes,
  jobs,
  onNavigate,
}: {
  myResumes: CandidateRecord[];
  jobs: JobPosting[];
  onNavigate: (view: AppView) => void;
}) {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);

  useEffect(() => {
    apiRequest<{ interviews: InterviewRecord[] }>('/api/interviews')
      .then((r) => setInterviews(r.interviews))
      .catch(() => undefined);
    apiRequest<{ assessments: AssessmentRecord[] }>('/api/assessments')
      .then((r) => setAssessments(r.assessments))
      .catch(() => undefined);
  }, []);

  const primary = myResumes[0];
  const savedCount = jobs.filter((j) => j.isSaved).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Candidate Career Hub
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track your resume evaluation, matched opportunities, interviews, and personalized growth plan.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Top Resume Match</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {primary ? `${primary.matchScore}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">{primary ? primary.stage : 'Upload a resume to begin'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">ATS Compatibility</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
            {primary ? `${primary.atsCheck.score}/100` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">{primary ? `${primary.versions?.length || 1} version(s) tracked` : 'Not analyzed yet'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Saved Opportunities</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {savedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">{jobs.filter((j) => j.status === 'Active').length} active roles open</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Upcoming Interviews</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {interviews.filter((i) => i.status === 'Scheduled').length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{assessments.length} skill test(s) completed</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Quick Actions
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { id: 'my-resume' as AppView, title: 'Upload / Analyze Resume', desc: 'Get ATS score & skill gaps' },
              { id: 'mock-interview' as AppView, title: 'Practice Mock Interview', desc: 'Voice or text AI feedback' },
              { id: 'assessments' as AppView, title: 'Take Skill Assessment', desc: 'MCQ & scenario evaluation' },
              { id: 'resume-builder' as AppView, title: 'Build ATS Resume', desc: 'Enhance & export PDF' },
            ].map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onNavigate(a.id)}
                className="rounded-lg border border-slate-200 p-4 text-left transition-colors hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-800 dark:hover:bg-blue-950/30"
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{a.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Scheduled Interviews
          </h2>
          {interviews.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No interviews scheduled yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {interviews.map((i) => (
                <div key={i.id} className="py-3 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-white">{i.jobTitle}</p>
                  <p className="mt-0.5 text-slate-500">
                    {new Date(i.scheduledAt).toLocaleString()} · {i.mode} · {i.durationMinutes} min · {i.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------- 2. MY RESUME & VERSION UPLOAD ------------------- */
export function MyResumeView({
  myResumes,
  jobs,
  onSelectCandidate,
  onRefresh,
}: {
  myResumes: CandidateRecord[];
  jobs: JobPosting[];
  onSelectCandidate: (c: CandidateRecord) => void;
  onRefresh: () => void;
}) {
  const [jobId, setJobId] = useState(jobs[0]?.id || '');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!jobId && jobs[0]?.id) setJobId(jobs[0].id);
  }, [jobs, jobId]);

  const handleUpload = async () => {
    if (!file || !jobId) return;
    setUploading(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('jobId', jobId);
      if (myResumes[0]?.id) {
        fd.append('existingCandidateId', myResumes[0].id);
      }
      fd.append('files', file);
      const res = await apiRequest<{ batchId: string }>('/api/resumes/upload', {
        method: 'POST',
        body: fd,
      });
      setFile(null);
      setMessage('Resume uploaded! Analyzing ATS score, skills, and career roadmap…');
      const timer = window.setInterval(async () => {
        try {
          const st = await apiRequest<{ done: boolean }>(`/api/uploads/status/${res.batchId}`);
          if (st.done) {
            window.clearInterval(timer);
            setMessage('Analysis complete! Click your profile below to inspect full insights.');
            onRefresh();
          }
        } catch {
          window.clearInterval(timer);
        }
      }, 1800);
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
          My Resume &amp; ATS Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Upload a PDF, DOCX, or TXT resume to benchmark against active roles and track version improvements.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <select value={jobId} onChange={(e) => setJobId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                Benchmark vs: {j.title}
              </option>
            ))}
          </select>
          <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            {file ? file.name : 'Choose PDF / DOCX / TXT'}
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="button"
            disabled={!file || uploading}
            onClick={() => void handleUpload()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : 'Upload & Analyze'}
          </button>
        </div>
        {message && <p className="mt-3 text-xs text-blue-600 dark:text-blue-400">{message}</p>}
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
      </div>

      <div className="space-y-4">
        {myResumes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No resume uploaded yet. Upload your resume above to unlock full AI analysis and career roadmaps.
          </div>
        ) : (
          myResumes.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {r.name} — {r.fileName}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Stage: {r.stage} · {r.versions?.length || 1} version(s) · Updated {new Date(r.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {r.matchScore}%
                    </p>
                    <p className="text-[11px] text-slate-500">ATS {r.atsCheck.score}/100</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCandidate(r)}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
                  >
                    Open Full Report
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {r.summary}
              </p>
              <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 text-xs sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">Matched Skills</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{r.matchedSkills.join(', ') || '—'}</p>
                </div>
                <div>
                  <p className="font-semibold text-rose-700 dark:text-rose-400">Improvement Suggestions</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                    {r.improvements.slice(0, 3).map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------- 3. CAREER GUIDANCE & SKILL GAP ROADMAP ------------------- */
export function CareerRoadmapView({ myResumes }: { myResumes: CandidateRecord[] }) {
  const r = myResumes[0];
  if (!r) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Upload your resume in <strong>My Resume</strong> first to generate a personalized career roadmap and skill gap plan.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          AI Career Guidance &amp; Learning Roadmap
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Tailored role recommendations, fresh-graduate &amp; growth pathways, and prioritized skill-building steps based on {r.fileName}.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Suitable Career Roles
        </h2>
        <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
          {r.careerRecommendations.map((rec, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{rec.role}</p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{rec.reason}</p>
              </div>
              <span className="font-mono text-lg font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {rec.fitPercent}% fit
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Personalized Skill Gap Roadmap
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {r.skillGapRoadmap.map((item, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                Priority: {item.priority} · Est. {item.estimatedTime}
              </p>
              <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                {item.skill}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.recommendedResource}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------- 4. AI MOCK INTERVIEW (WITH VOICE DICTATION) ------------------- */
interface MockEvaluation {
  overallScore: number;
  relevanceScore: number;
  clarityScore: number;
  technicalDepthScore: number;
  strengths: string[];
  improvements: string[];
  sampleStrongAnswer: string;
  coachingNote: string;
}

export function MockInterviewView({
  myResumes,
  jobs,
}: {
  myResumes: CandidateRecord[];
  jobs: JobPosting[];
}) {
  const [category, setCategory] = useState<'Mixed' | 'Technical' | 'HR' | 'Aptitude'>('Technical');
  const [questions, setQuestions] = useState<
    { id: string; category: string; difficulty: string; question: string; whatToLookFor: string }[]
  >([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<MockEvaluation | null>(null);
  const [loadingQ, setLoadingQ] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const recRef = useRef<{ stop: () => void } | null>(null);

  const primary = myResumes[0];
  const targetJob = jobs.find((j) => j.id === primary?.jobId) || jobs[0];

  const handleGenerate = async () => {
    setLoadingQ(true);
    setError('');
    setEvaluation(null);
    setAnswer('');
    try {
      const res = await apiRequest<{
        questions: { id: string; category: string; difficulty: string; question: string; whatToLookFor: string }[];
      }>('/api/ai/interview-questions', {
        method: 'POST',
        body: JSON.stringify({ candidateId: primary?.id, jobId: targetJob?.id, category }),
      });
      setQuestions(res.questions);
      setActiveIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate mock interview.');
    } finally {
      setLoadingQ(false);
    }
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice recognition is not supported in this browser; please type your response below.');
      return;
    }

    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let chunk = '';
      for (let i = 0; i < event.results.length; i++) {
        chunk += `${event.results[i][0].transcript} `;
      }
      setAnswer(chunk.trim());
    };
    recognition.onend = () => setListening(false);
    recRef.current = recognition;
    recognition.start();
    setListening(true);
    setError('');
  };

  const handleEvaluate = async () => {
    const q = questions[activeIndex];
    if (!q || !answer.trim()) return;
    setEvaluating(true);
    setError('');
    try {
      const res = await apiRequest<MockEvaluation>('/api/ai/mock-interview/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          question: q.question,
          answer,
          roleTitle: targetJob?.title || 'Software Engineer',
          category: q.category,
        }),
      });
      setEvaluation(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  const activeQ = questions[activeIndex];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Mock Interview Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Practice personalized technical, HR, and aptitude questions with voice dictation and instant coaching reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
            <option value="Technical">Technical</option>
            <option value="HR">HR &amp; Behavioral</option>
            <option value="Aptitude">Aptitude</option>
            <option value="Mixed">Mixed</option>
          </select>
          <button
            type="button"
            disabled={loadingQ}
            onClick={() => void handleGenerate()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loadingQ ? 'Generating…' : 'Start New Session'}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

      {!activeQ ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Choose an interview category above and click <strong>Start New Session</strong> to generate tailored questions.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => (
              <button
                key={q.id || idx}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setAnswer('');
                  setEvaluation(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  idx === activeIndex
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Q{idx + 1} · {q.difficulty}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              {activeQ.category} · {activeQ.difficulty}
            </p>
            <h2 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
              {activeQ.question}
            </h2>

            <textarea
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer or click Voice Input to dictate your response…"
              className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleVoice}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium ${
                  listening
                    ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                }`}
              >
                {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {listening ? 'Stop Recording' : 'Voice Input'}
              </button>
              <button
                type="button"
                disabled={evaluating || answer.trim().length < 5}
                onClick={() => void handleEvaluate()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {evaluating ? 'Evaluating…' : 'Evaluate My Answer'}
              </button>
            </div>
          </div>

          {evaluation && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Overall</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {evaluation.overallScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Relevance</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {evaluation.relevanceScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Clarity</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {evaluation.clarityScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Technical Depth</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {evaluation.technicalDepthScore}%
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-700 dark:text-slate-300">{evaluation.coachingNote}</p>
              <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 text-xs sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">Strengths</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                    {evaluation.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-amber-700 dark:text-amber-400">Areas to Improve</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                    {evaluation.improvements.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
              <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                <strong>Model Answer Reference:</strong> {evaluation.sampleStrongAnswer}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------- 5. AI SKILL ASSESSMENT PLATFORM ------------------- */
interface QuizQuestion {
  id: string;
  skill: string;
  type: 'mcq' | 'short';
  question: string;
  options: string[];
  idealAnswer: string;
}

export function SkillAssessmentView({ myResumes }: { myResumes: CandidateRecord[] }) {
  const [roleTitle, setRoleTitle] = useState(myResumes[0]?.currentRole || 'Cloud Backend Engineer');
  const [skillsText, setSkillsText] = useState(
    myResumes[0]?.skills.slice(0, 4).join(', ') || 'Python, AWS Lambda, SQL, REST APIs',
  );
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<AssessmentRecord[]>([]);
  const [latestResult, setLatestResult] = useState<AssessmentRecord | null>(null);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = () => {
    apiRequest<{ assessments: AssessmentRecord[] }>('/api/assessments')
      .then((res) => setHistory(res.assessments))
      .catch(() => undefined);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleGenerate = async () => {
    const skills = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    if (!roleTitle.trim() || skills.length === 0) return;
    setGenerating(true);
    setError('');
    setLatestResult(null);
    setAnswers({});
    try {
      const res = await apiRequest<{ questions: QuizQuestion[] }>('/api/ai/assessments/generate', {
        method: 'POST',
        body: JSON.stringify({ roleTitle, skills }),
      });
      setQuiz(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    setGrading(true);
    setError('');
    try {
      const res = await apiRequest<{ assessment: AssessmentRecord }>('/api/ai/assessments/grade', {
        method: 'POST',
        body: JSON.stringify({
          roleTitle,
          skillsTested: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          items: quiz.map((q) => ({ ...q, userAnswer: answers[q.id] || '(No answer)' })),
        }),
      });
      setLatestResult(res.assessment);
      setQuiz([]);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Grading failed.');
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          AI Skill Assessment Platform
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Take dynamically generated MCQ and scenario assessments to benchmark strong and weak technical areas.
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Target Role" className="rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
        <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="Skills (comma-separated)" className="rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
        <button type="button" disabled={generating} onClick={() => void handleGenerate()} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60">
          {generating ? 'Generating Test…' : 'Generate 5-Question Test'}
        </button>
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}

      {quiz.length > 0 && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          {quiz.map((q, idx) => (
            <div key={q.id} className="border-b border-slate-200 pb-4 last:border-b-0 dark:border-slate-800">
              <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                {q.skill} · {q.type === 'mcq' ? 'Multiple Choice' : 'Short Answer'}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                {idx + 1}. {q.question}
              </p>
              {q.type === 'mcq' && q.options.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  {q.options.map((opt) => (
                    <label key={opt} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Write a concise engineering answer…"
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              )}
            </div>
          ))}
          <button type="button" disabled={grading} onClick={() => void handleSubmit()} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
            {grading ? 'Grading with Gemini…' : 'Submit & Grade Assessment'}
          </button>
        </div>
      )}

      {latestResult && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Assessment Report: {latestResult.roleTitle}
            </h2>
            <span className="font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {latestResult.totalScore}/100
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{latestResult.summary}</p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Strong areas: {latestResult.strongAreas.join(', ') || '—'} · Focus next: {latestResult.weakAreas.join(', ') || '—'}
          </p>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Completed Assessments
        </h2>
        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {history.map((h) => (
            <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{h.roleTitle}</p>
                <p className="text-slate-500">
                  {h.skillsTested.join(', ')} · {new Date(h.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className="font-mono text-base font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {h.totalScore}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------- 6. AI RESUME BUILDER & PDF EXPORT ------------------- */
export function ResumeBuilderView({ user, myResumes }: { user: SafeUser; myResumes: CandidateRecord[] }) {
  const seed = myResumes[0];
  const [template, setTemplate] = useState<'classic' | 'modern'>('classic');
  const [fullName, setFullName] = useState(seed?.name || user.name);
  const [headline, setHeadline] = useState(seed?.currentRole || user.title || 'Software Engineer');
  const [contactLine, setContactLine] = useState(
    `${seed?.email || user.email} · ${seed?.phone || '+91 00000 00000'} · ${seed?.location || 'Remote'}`,
  );
  const [summary, setSummary] = useState(
    seed?.summary || 'Results-oriented software engineer focused on scalable APIs and cloud-native architectures.',
  );
  const [skills, setSkills] = useState(
    seed?.skills.join(', ') || 'Python, TypeScript, React, AWS Lambda, DynamoDB, Docker',
  );
  const [experienceText, setExperienceText] = useState(
    seed?.experience.map((e) => `${e.role} at ${e.company} (${e.duration})\n${e.highlights.map((h) => `- ${h}`).join('\n')}`).join('\n\n') ||
      'Software Engineer at Example Corp (2023 - Present)\n- Built serverless API pipelines using AWS Lambda and Python.\n- Improved query throughput and system reliability.',
  );
  const [educationText, setEducationText] = useState(
    seed?.education.map((e) => `${e.degree} — ${e.institution} (${e.year})`).join('\n') ||
      'B.Tech in Computer Science — State Engineering University (2023)',
  );
  const [enhancing, setEnhancing] = useState<'summary' | 'bullets' | null>(null);
  const [tips, setTips] = useState<string[]>([]);
  const [error, setError] = useState('');

  const handleEnhance = async (mode: 'summary' | 'bullets') => {
    setEnhancing(mode);
    setError('');
    try {
      const res = await apiRequest<{ enhanced: string; tips: string[] }>(
        '/api/ai/resume-builder/enhance',
        {
          method: 'POST',
          body: JSON.stringify({
            mode,
            roleTitle: headline,
            inputText: mode === 'summary' ? summary : experienceText,
            skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
          }),
        },
      );
      if (mode === 'summary') setSummary(res.enhanced);
      else setExperienceText(res.enhanced);
      setTips(res.tips);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enhancement failed.');
    } finally {
      setEnhancing(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Resume Builder
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Craft an ATS-friendly resume with two clean layouts, Gemini bullet enhancement, and instant PDF export.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTemplate('classic')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${template === 'classic' ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            Classic ATS
          </button>
          <button
            type="button"
            onClick={() => setTemplate('modern')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${template === 'modern' ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            Modern Executive
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white dark:bg-slate-100 dark:text-slate-900"
          >
            <Printer className="h-3.5 w-3.5" /> Download PDF
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editor */}
        <div className="no-print space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Target Role Headline" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
          <input value={contactLine} onChange={(e) => setContactLine(e.target.value)} placeholder="Email · Phone · Location" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium">Professional Summary</label>
              <button type="button" disabled={enhancing === 'summary'} onClick={() => void handleEnhance('summary')} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                {enhancing === 'summary' ? 'Enhancing…' : 'Enhance with AI'}
              </button>
            </div>
            <textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-950" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Skills (comma-separated)</label>
            <input value={skills} onChange={(e) => setSkills(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium">Experience</label>
              <button type="button" disabled={enhancing === 'bullets'} onClick={() => void handleEnhance('bullets')} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                {enhancing === 'bullets' ? 'Improving…' : 'Strengthen Bullets with AI'}
              </button>
            </div>
            <textarea rows={7} value={experienceText} onChange={(e) => setExperienceText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-950" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Education</label>
            <textarea rows={2} value={educationText} onChange={(e) => setEducationText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}
          {tips.length > 0 && (
            <div className="rounded-lg bg-blue-50/70 p-3 text-xs text-slate-700 dark:bg-blue-950/40 dark:text-slate-200">
              <p className="font-semibold">AI Writing Tips</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {tips.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          )}
        </div>

        {/* Live Print Preview */}
        <div className="print-area rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-xs">
          <div className={template === 'modern' ? 'border-b-2 border-blue-600 pb-4' : 'border-b border-slate-300 pb-4 text-center'}>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {fullName}
            </h2>
            <p className={`mt-1 text-sm font-medium ${template === 'modern' ? 'text-blue-700' : 'text-slate-700'}`}>
              {headline}
            </p>
            <p className="mt-1 text-xs text-slate-500">{contactLine}</p>
          </div>

          <div className="mt-5 space-y-5 text-xs leading-relaxed">
            <section>
              <h3 className={`mb-1.5 font-display text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-blue-700' : 'text-slate-900'}`}>
                Professional Summary
              </h3>
              <p className="text-slate-700">{summary}</p>
            </section>

            <section>
              <h3 className={`mb-1.5 font-display text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-blue-700' : 'text-slate-900'}`}>
                Technical Skills
              </h3>
              <p className="text-slate-700">{skills}</p>
            </section>

            <section>
              <h3 className={`mb-1.5 font-display text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-blue-700' : 'text-slate-900'}`}>
                Experience
              </h3>
              <div className="whitespace-pre-wrap text-slate-700">{experienceText}</div>
            </section>

            <section>
              <h3 className={`mb-1.5 font-display text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-blue-700' : 'text-slate-900'}`}>
                Education
              </h3>
              <div className="whitespace-pre-wrap text-slate-700">{educationText}</div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
