import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  addAuditLog,
  getDb,
  makeId,
  resolveSafeUploadPath,
  saveDb,
  sha256,
  toSafeUser,
} from './server/db.ts';
import type { CandidateRecord, SafeUser, UploadHistoryItem, UserRole } from './server/types.ts';
import {
  analyzeResumeWithAi,
  chatWithRecruitmentAssistant,
  enhanceResumeContent,
  evaluateMockAnswer,
  extractResumeText,
  generateCandidateCommunication,
  generateInterviewQuestions,
  generateSkillAssessmentQuestions,
  gradeSkillAssessment,
  semanticCandidateSearch,
} from './server/ai.ts';

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const IS_PROD = process.env.NODE_ENV === 'production';

interface AuthedRequest extends Request {
  user?: SafeUser;
}

// Simple in-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'anon'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and retry.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Periodic cleanup of expired rate limit buckets
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now > v.resetAt) rateBuckets.delete(k);
  }
}, 60_000).unref();

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Only PDF, DOCX, and TXT resume files are supported.'));
      return;
    }
    cb(null, true);
  },
});

function signToken(user: SafeUser): string {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: '12h',
  });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    const db = getDb();
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user || !user.active) {
      res.status(401).json({ error: 'Session is no longer active. Please sign in again.' });
      return;
    }
    req.user = toSafeUser(user);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  // Guard against CSV formula injection
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${guarded.replace(/"/g, '""')}"`;
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'An unexpected server error occurred.';
}

async function processUploadedResumeJob(
  historyId: string,
  fileBuffer: Buffer,
  originalName: string,
  mimeType: string,
  jobId: string,
  actor: SafeUser,
  existingCandidateId?: string,
): Promise<void> {
  const db = getDb();
  const entry = db.uploadHistory.find((h) => h.id === historyId);
  if (!entry) return;

  entry.status = 'Processing';
  saveDb(db);

  try {
    const job = db.jobs.find((j) => j.id === jobId) || db.jobs[0];
    if (!job) throw new Error('Target job posting was not found.');

    const fileHash = sha256(fileBuffer);
    const dupCandidate = db.candidates.find(
      (c) => c.fileHash === fileHash && c.jobId === job.id && c.id !== existingCandidateId,
    );

    if (db.settings.duplicateDetectionEnabled && dupCandidate) {
      entry.status = 'Duplicate';
      entry.candidateId = dupCandidate.id;
      entry.candidateName = dupCandidate.name;
      entry.matchScore = dupCandidate.matchScore;
      entry.errorMessage = `Identical file already uploaded as ${dupCandidate.name} (${dupCandidate.fileName}).`;
      entry.completedAt = new Date().toISOString();
      saveDb(db);
      addAuditLog(
        actor,
        'DUPLICATE_RESUME_DETECTED',
        'resume',
        dupCandidate.id,
        `Detected duplicate upload "${originalName}" matching ${dupCandidate.name}.`,
      );
      return;
    }

    const rawText = await extractResumeText(fileBuffer, mimeType, originalName);
    const analysis = await analyzeResumeWithAi(rawText, job, db.settings.scoringWeights);

    const ext = path.extname(originalName).toLowerCase() || '.pdf';
    const storedFileKey = `${makeId('file')}${ext}`;
    const targetPath = resolveSafeUploadPath(storedFileKey);
    fs.writeFileSync(targetPath, fileBuffer);

    const now = new Date().toISOString();
    const existingById = existingCandidateId
      ? db.candidates.find((c) => c.id === existingCandidateId)
      : undefined;
    const existingByEmail =
      !existingById && analysis.email
        ? db.candidates.find(
            (c) => c.email.toLowerCase() === analysis.email.toLowerCase() && c.jobId === job.id,
          )
        : undefined;
    const targetCandidate = existingById || existingByEmail;

    let savedCandidate: CandidateRecord;
    if (targetCandidate) {
      const prevSkills = new Set(targetCandidate.skills.map((s) => s.toLowerCase()));
      const skillsAdded = analysis.skills.filter((s) => !prevSkills.has(s.toLowerCase()));
      const nextVersion = (targetCandidate.versions?.length || 1) + 1;
      const versionEntry = {
        version: nextVersion,
        fileName: originalName,
        fileHash,
        uploadedAt: now,
        matchScore: analysis.matchScore,
        summary: analysis.summary,
        skillsAdded,
        notes: `Re-evaluated against ${job.title} (${analysis.matchScore - targetCandidate.matchScore >= 0 ? '+' : ''}${analysis.matchScore - targetCandidate.matchScore} pts).`,
      };
      Object.assign(targetCandidate, {
        ...analysis,
        rawText,
        fileName: originalName,
        fileMimeType: mimeType,
        storedFileKey,
        fileHash,
        isDuplicate: false,
        updatedAt: now,
        versions: [...(targetCandidate.versions || []), versionEntry],
      });
      savedCandidate = targetCandidate;
    } else {
      savedCandidate = {
        id: makeId('cand'),
        userId: actor.role === 'candidate' ? actor.id : undefined,
        jobId: job.id,
        ...analysis,
        fileName: originalName,
        fileMimeType: mimeType,
        storedFileKey,
        fileHash,
        isDuplicate: false,
        rawText,
        stage: analysis.matchScore >= 85 ? 'Shortlisted' : 'Screened',
        uploadedBy: actor.id,
        uploadedAt: now,
        updatedAt: now,
        versions: [
          {
            version: 1,
            fileName: originalName,
            fileHash,
            uploadedAt: now,
            matchScore: analysis.matchScore,
            summary: analysis.summary,
            skillsAdded: [],
            notes: 'Initial AI evaluation completed.',
          },
        ],
      };
      db.candidates.unshift(savedCandidate);
    }

    entry.status = 'Completed';
    entry.candidateId = savedCandidate.id;
    entry.candidateName = savedCandidate.name;
    entry.matchScore = savedCandidate.matchScore;
    entry.completedAt = now;

    if (savedCandidate.inconsistencyFlags.length > 0) {
      db.notifications.unshift({
        id: makeId('not'),
        role: 'recruiter',
        title: 'Human Verification Requested',
        message: `${savedCandidate.name}'s resume has ${savedCandidate.inconsistencyFlags.length} item(s) requiring manual review before hiring decisions.`,
        type: 'warning',
        read: false,
        createdAt: now,
      });
    } else {
      db.notifications.unshift({
        id: makeId('not'),
        role: 'recruiter',
        title: 'Resume Screened',
        message: `${savedCandidate.name} scored ${savedCandidate.matchScore}% for ${job.title}.`,
        type: 'success',
        read: false,
        createdAt: now,
      });
    }

    saveDb(db);
    addAuditLog(
      actor,
      targetCandidate ? 'RESUME_VERSION_UPLOADED' : 'RESUME_SCREENED',
      'candidate',
      savedCandidate.id,
      `Screened "${originalName}" for ${job.title} — match score ${savedCandidate.matchScore}/100.`,
    );
  } catch (err) {
    entry.status = 'Failed';
    entry.errorMessage = errorMessage(err);
    entry.completedAt = new Date().toISOString();
    saveDb(db);
  }
}

async function startServer(): Promise<void> {
  // Ensure DB initializes and seeds cleanly
  getDb();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Minimal API request timing metadata for Admin performance metrics
  const apiMetrics = { totalRequests: 0, errorCount: 0, totalDurationMs: 0 };
  app.use('/api', (req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      apiMetrics.totalRequests += 1;
      apiMetrics.totalDurationMs += Date.now() - start;
      if (res.statusCode >= 400) apiMetrics.errorCount += 1;
    });
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    const db = getDb();
    res.json({
      status: 'ok',
      service: 'TalentCloud AI Platform API',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      candidatesCount: db.candidates.length,
      jobsCount: db.jobs.length,
      timestamp: new Date().toISOString(),
    });
  });

  // Auth status (checks whether admin exists so UI can show first-run claim option)
  app.get('/api/auth/status', (_req, res) => {
    const db = getDb();
    const hasAdmin = db.users.some((u) => u.role === 'admin');
    res.json({
      hasAdmin,
      adminEnvOverride: Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Register (Recruiter or Candidate)
  app.post('/api/auth/register', rateLimit(20, 60_000), (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        email: z.string().trim().email().max(120),
        password: z.string().min(8).max(128),
        role: z.enum(['recruiter', 'candidate']),
        company: z.string().trim().max(100).optional(),
        title: z.string().trim().max(100).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const db = getDb();
    const emailLower = parsed.data.email.toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = bcrypt.hashSync(parsed.data.password, 10);
    const userRecord = {
      id: makeId('usr'),
      name: parsed.data.name,
      email: emailLower,
      passwordHash,
      role: parsed.data.role,
      company: parsed.data.company || '',
      title: parsed.data.title || (parsed.data.role === 'recruiter' ? 'Technical Recruiter' : 'Software Candidate'),
      active: true,
      createdAt: new Date().toISOString(),
    };

    db.users.push(userRecord);
    saveDb(db);
    const safeUser = toSafeUser(userRecord);
    const token = signToken(safeUser);
    addAuditLog(safeUser, 'USER_REGISTERED', 'user', safeUser.id, `New ${safeUser.role} account registered.`);
    res.status(201).json({ token, user: safeUser });
  });

  // Login
  app.post('/api/auth/login', rateLimit(20, 60_000), (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(1),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid email and password.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
    if (!user || !bcrypt.compareSync(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.active) {
      res.status(403).json({ error: 'This account has been deactivated by an administrator.' });
      return;
    }

    const safeUser = toSafeUser(user);
    const token = signToken(safeUser);
    addAuditLog(safeUser, 'USER_LOGIN', 'user', safeUser.id, `${safeUser.role} signed in.`);
    res.json({ token, user: safeUser });
  });

  // Demo quick sign-in (non-privileged demo recruiter/candidate workspaces only)
  app.post('/api/auth/demo-login', rateLimit(30, 60_000), (req, res) => {
    const parsed = z.object({ role: z.enum(['recruiter', 'candidate']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Select recruiter or candidate demo mode.' });
      return;
    }
    const db = getDb();
    const targetId = parsed.data.role === 'recruiter' ? 'usr_recruiter_demo' : 'usr_candidate_demo';
    const user = db.users.find((u) => u.id === targetId && u.isDemo);
    if (!user) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const safeUser = toSafeUser(user);
    const token = signToken(safeUser);
    res.json({ token, user: safeUser });
  });

  // First-run Admin Setup / Claim (locks automatically once an admin account exists or if env passcode is set)
  app.post('/api/auth/admin-setup', rateLimit(10, 60_000), (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        email: z.string().trim().email().max(120),
        password: z.string().min(8).max(128),
        passcode: z.string().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin details.' });
      return;
    }

    const db = getDb();
    const existingAdmin = db.users.find((u) => u.role === 'admin');
    const envPasscode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();

    if (envPasscode) {
      if (parsed.data.passcode !== envPasscode) {
        res.status(403).json({ error: 'Invalid admin bootstrap passcode.' });
        return;
      }
    } else if (existingAdmin) {
      res.status(409).json({
        error: 'An administrator account has already been claimed. Please sign in with your admin email and password.',
      });
      return;
    }

    const emailLower = parsed.data.email.toLowerCase();
    const passwordHash = bcrypt.hashSync(parsed.data.password, 10);
    const existingUser = db.users.find((u) => u.email.toLowerCase() === emailLower);
    let adminRecord;
    if (existingUser) {
      existingUser.role = 'admin';
      existingUser.passwordHash = passwordHash;
      existingUser.name = parsed.data.name;
      existingUser.active = true;
      adminRecord = existingUser;
    } else {
      adminRecord = {
        id: makeId('usr_admin'),
        name: parsed.data.name,
        email: emailLower,
        passwordHash,
        role: 'admin' as const,
        company: 'TalentCloud Platform',
        title: 'Platform Administrator',
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(adminRecord);
    }

    saveDb(db);
    const safeUser = toSafeUser(adminRecord);
    const token = signToken(safeUser);
    addAuditLog(safeUser, 'ADMIN_ACCOUNT_CLAIMED', 'user', safeUser.id, 'Platform administrator account configured.');
    res.status(201).json({ token, user: safeUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  // Public job listings preview for landing page
  app.get('/api/jobs/public', (_req, res) => {
    const db = getDb();
    const active = db.jobs
      .filter((j) => j.status === 'Active')
      .map((j) => ({
        id: j.id,
        title: j.title,
        department: j.department,
        location: j.location,
        workType: j.workType,
        employmentType: j.employmentType,
        salaryRange: j.salaryRange,
        requiredSkills: j.requiredSkills.slice(0, 4),
      }));
    res.json({ jobs: active });
  });

  // Dashboard Summary Analytics
  app.get('/api/dashboard/summary', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const role = req.user!.role;
    const candidates = db.candidates;
    const jobs = db.jobs;

    const totalCandidates = candidates.length;
    const totalResumes = db.uploadHistory.length;
    const avgScore =
      totalCandidates > 0
        ? Math.round(candidates.reduce((acc, c) => acc + c.matchScore, 0) / totalCandidates)
        : 0;
    const shortlisted = candidates.filter((c) => c.stage === 'Shortlisted' || c.stage === 'Interview' || c.stage === 'Offer').length;
    const pendingEvaluations = candidates.filter((c) => c.stage === 'New' || c.inconsistencyFlags.length > 0).length;
    const flaggedCount = candidates.filter((c) => c.inconsistencyFlags.length > 0).length;

    // Skill distribution
    const skillCounts = new Map<string, number>();
    for (const c of candidates) {
      for (const s of c.skills) {
        skillCounts.set(s, (skillCounts.get(s) || 0) + 1);
      }
    }
    const skillDistribution = Array.from(skillCounts.entries())
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Job-wise stats
    const jobStats = jobs.map((j) => {
      const jc = candidates.filter((c) => c.jobId === j.id);
      const jAvg = jc.length > 0 ? Math.round(jc.reduce((s, c) => s + c.matchScore, 0) / jc.length) : 0;
      return {
        jobId: j.id,
        title: j.title.length > 26 ? `${j.title.slice(0, 24)}…` : j.title,
        fullTitle: j.title,
        applicants: jc.length,
        avgScore: jAvg,
        shortlisted: jc.filter((c) => ['Shortlisted', 'Interview', 'Offer'].includes(c.stage)).length,
      };
    });

    // Pipeline stage breakdown
    const stages = ['New', 'Screened', 'Shortlisted', 'Interview', 'Offer', 'Rejected'] as const;
    const pipeline = stages.map((stage) => ({
      stage,
      count: candidates.filter((c) => c.stage === stage).length,
    }));

    // Score distribution histogram
    const scoreBands = [
      { band: '90-100', count: candidates.filter((c) => c.matchScore >= 90).length },
      { band: '75-89', count: candidates.filter((c) => c.matchScore >= 75 && c.matchScore < 90).length },
      { band: '60-74', count: candidates.filter((c) => c.matchScore >= 60 && c.matchScore < 75).length },
      { band: '<60', count: candidates.filter((c) => c.matchScore < 60).length },
    ];

    const topCandidates = [...candidates]
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5)
      .map((c) => ({
        id: c.id,
        name: c.name,
        currentRole: c.currentRole,
        jobTitle: jobs.find((j) => j.id === c.jobId)?.title || 'General',
        matchScore: c.matchScore,
        stage: c.stage,
        atsScore: c.atsCheck.score,
      }));

    if (role === 'candidate') {
      const myResumes = candidates.filter((c) => c.userId === req.user!.id);
      const mySaved = db.savedJobs[req.user!.id] || [];
      const myInterviews = db.interviews.filter((i) =>
        myResumes.some((r) => r.id === i.candidateId),
      );
      const myAssessments = db.assessments.filter((a) => a.userId === req.user!.id);
      res.json({
        role,
        metrics: {
          resumesUploaded: myResumes.length,
          bestMatchScore: myResumes.reduce((m, c) => Math.max(m, c.matchScore), 0),
          savedJobsCount: mySaved.length,
          upcomingInterviews: myInterviews.filter((i) => i.status === 'Scheduled').length,
          assessmentsTaken: myAssessments.length,
        },
        myResumes,
        myInterviews,
        myAssessments,
        activeJobsCount: jobs.filter((j) => j.status === 'Active').length,
      });
      return;
    }

    res.json({
      role,
      metrics: {
        totalCandidates,
        totalResumes,
        avgScore,
        shortlisted,
        pendingEvaluations,
        flaggedCount,
        activeJobs: jobs.filter((j) => j.status === 'Active').length,
        upcomingInterviews: db.interviews.filter((i) => i.status === 'Scheduled').length,
      },
      skillDistribution,
      jobStats,
      pipeline,
      scoreBands,
      topCandidates,
      recentActivity: db.auditLogs.slice(0, 8),
    });
  });

  // Jobs CRUD
  app.get('/api/jobs', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const savedSet = new Set(db.savedJobs[req.user!.id] || []);
    const candidateProfile =
      req.user!.role === 'candidate'
        ? db.candidates.find((c) => c.userId === req.user!.id)
        : undefined;

    const jobs = db.jobs.map((job) => {
      const applicants = db.candidates.filter((c) => c.jobId === job.id);
      let candidateMatchPercent: number | null = null;
      if (candidateProfile) {
        const lowerSkills = new Set(candidateProfile.skills.map((s) => s.toLowerCase()));
        const reqHits = job.requiredSkills.filter((s) => lowerSkills.has(s.toLowerCase())).length;
        const prefHits = job.preferredSkills.filter((s) => lowerSkills.has(s.toLowerCase())).length;
        const reqRatio = job.requiredSkills.length ? reqHits / job.requiredSkills.length : 0.5;
        const prefRatio = job.preferredSkills.length ? prefHits / job.preferredSkills.length : 0.5;
        candidateMatchPercent = Math.round(reqRatio * 75 + prefRatio * 25);
      }
      return {
        ...job,
        applicantCount: applicants.length,
        avgScore:
          applicants.length > 0
            ? Math.round(applicants.reduce((s, c) => s + c.matchScore, 0) / applicants.length)
            : 0,
        isSaved: savedSet.has(job.id),
        candidateMatchPercent,
      };
    });

    res.json({ jobs });
  });

  app.post('/api/jobs', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(120),
        department: z.string().trim().min(2).max(80),
        location: z.string().trim().min(2).max(100),
        workType: z.enum(['Remote', 'Hybrid', 'On-site']),
        employmentType: z.enum(['Full-time', 'Internship', 'Contract']),
        experienceMin: z.number().min(0).max(30),
        experienceMax: z.number().min(0).max(30),
        salaryRange: z.string().trim().max(80).default('Competitive'),
        educationRequired: z.string().trim().max(200).default('Relevant degree or equivalent experience'),
        description: z.string().trim().min(20).max(5000),
        requiredSkills: z.array(z.string().trim().min(1)).min(1),
        preferredSkills: z.array(z.string().trim().min(1)).default([]),
        status: z.enum(['Active', 'Paused', 'Closed']).default('Active'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid job posting data.' });
      return;
    }

    const db = getDb();
    const now = new Date().toISOString();
    const job = {
      id: makeId('job'),
      ...parsed.data,
      createdBy: req.user!.id,
      createdAt: now,
      updatedAt: now,
    };
    db.jobs.unshift(job);
    saveDb(db);
    addAuditLog(req.user!, 'JOB_CREATED', 'job', job.id, `Created job posting "${job.title}".`);
    res.status(201).json({ job });
  });

  app.put('/api/jobs/:id', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ error: 'Job posting not found.' });
      return;
    }
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(120).optional(),
        department: z.string().trim().min(2).max(80).optional(),
        location: z.string().trim().min(2).max(100).optional(),
        workType: z.enum(['Remote', 'Hybrid', 'On-site']).optional(),
        employmentType: z.enum(['Full-time', 'Internship', 'Contract']).optional(),
        experienceMin: z.number().min(0).max(30).optional(),
        experienceMax: z.number().min(0).max(30).optional(),
        salaryRange: z.string().trim().max(80).optional(),
        educationRequired: z.string().trim().max(200).optional(),
        description: z.string().trim().min(20).max(5000).optional(),
        requiredSkills: z.array(z.string().trim().min(1)).optional(),
        preferredSkills: z.array(z.string().trim().min(1)).optional(),
        status: z.enum(['Active', 'Paused', 'Closed']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update data.' });
      return;
    }
    Object.assign(job, parsed.data, { updatedAt: new Date().toISOString() });
    saveDb(db);
    addAuditLog(req.user!, 'JOB_UPDATED', 'job', job.id, `Updated job posting "${job.title}".`);
    res.json({ job });
  });

  app.delete('/api/jobs/:id', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const idx = db.jobs.findIndex((j) => j.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Job posting not found.' });
      return;
    }
    const [removed] = db.jobs.splice(idx, 1);
    saveDb(db);
    addAuditLog(req.user!, 'JOB_DELETED', 'job', removed.id, `Deleted job posting "${removed.title}".`);
    res.json({ deleted: true, id: removed.id });
  });

  // Save/Unsave job (candidate)
  app.post('/api/jobs/:id/toggle-save', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    const list = db.savedJobs[req.user!.id] || [];
    const exists = list.includes(job.id);
    db.savedJobs[req.user!.id] = exists ? list.filter((id) => id !== job.id) : [...list, job.id];
    saveDb(db);
    res.json({ saved: !exists, savedJobIds: db.savedJobs[req.user!.id] });
  });

  // Candidates list
  app.get('/api/candidates', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    let list = [...db.candidates];

    if (req.user!.role === 'candidate') {
      list = list.filter((c) => c.userId === req.user!.id);
    }

    const search = String(req.query.search || '').trim().toLowerCase();
    const jobId = String(req.query.jobId || '').trim();
    const stage = String(req.query.stage || '').trim();
    const sortBy = String(req.query.sortBy || 'matchScore');
    const flaggedOnly = req.query.flaggedOnly === 'true';

    if (jobId && jobId !== 'all') list = list.filter((c) => c.jobId === jobId);
    if (stage && stage !== 'all') list = list.filter((c) => c.stage === stage);
    if (flaggedOnly) list = list.filter((c) => c.inconsistencyFlags.length > 0);
    if (search) {
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search) ||
          c.currentRole.toLowerCase().includes(search) ||
          c.location.toLowerCase().includes(search) ||
          c.skills.some((s) => s.toLowerCase().includes(search)),
      );
    }

    if (sortBy === 'matchScore') list.sort((a, b) => b.matchScore - a.matchScore);
    else if (sortBy === 'atsScore') list.sort((a, b) => b.atsCheck.score - a.atsCheck.score);
    else if (sortBy === 'experience') list.sort((a, b) => b.yearsExperience - a.yearsExperience);
    else if (sortBy === 'newest') list.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

    const enriched = list.map((c) => ({
      ...c,
      jobTitle: db.jobs.find((j) => j.id === c.jobId)?.title || 'General Pool',
    }));

    res.json({ candidates: enriched });
  });

  app.get('/api/candidates/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const c = db.candidates.find((cand) => cand.id === req.params.id);
    if (!c) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    if (req.user!.role === 'candidate' && c.userId !== req.user!.id) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const job = db.jobs.find((j) => j.id === c.jobId);
    res.json({ candidate: { ...c, jobTitle: job?.title || 'General Pool' }, job });
  });

  app.patch('/api/candidates/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const c = db.candidates.find((cand) => cand.id === req.params.id);
    if (!c) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    const isOwner = req.user!.role === 'candidate' && c.userId === req.user!.id;
    const isStaff = req.user!.role === 'recruiter' || req.user!.role === 'admin';
    if (!isStaff && !isOwner) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const parsed = z
      .object({
        stage: z.enum(['New', 'Screened', 'Shortlisted', 'Interview', 'Offer', 'Rejected']).optional(),
        notes: z.string().max(2000).optional(),
        availability: z.array(z.string().max(120)).max(10).optional(),
        phone: z.string().max(40).optional(),
        location: z.string().max(100).optional(),
        linkedinUrl: z.string().max(250).optional(),
        githubUrl: z.string().max(250).optional(),
        portfolioUrl: z.string().max(250).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid candidate update.' });
      return;
    }

    if (parsed.data.stage && !isStaff) {
      res.status(403).json({ error: 'Only recruiters or administrators can change hiring stages.' });
      return;
    }

    Object.assign(c, parsed.data, { updatedAt: new Date().toISOString() });
    saveDb(db);
    addAuditLog(
      req.user!,
      parsed.data.stage ? 'CANDIDATE_STAGE_UPDATED' : 'CANDIDATE_UPDATED',
      'candidate',
      c.id,
      parsed.data.stage
        ? `Updated ${c.name} stage to ${parsed.data.stage}.`
        : `Updated profile details for ${c.name}.`,
    );
    res.json({ candidate: c });
  });

  app.delete('/api/candidates/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const idx = db.candidates.findIndex((cand) => cand.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    const target = db.candidates[idx];
    const isOwner = req.user!.role === 'candidate' && target.userId === req.user!.id;
    const isStaff = req.user!.role === 'recruiter' || req.user!.role === 'admin';
    if (!isStaff && !isOwner) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    if (target.storedFileKey) {
      try {
        const filePath = resolveSafeUploadPath(target.storedFileKey);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch { /* ignore */ }
    }
    db.candidates.splice(idx, 1);
    saveDb(db);
    addAuditLog(req.user!, 'CANDIDATE_DELETED', 'candidate', target.id, `Deleted resume record for ${target.name}.`);
    res.json({ deleted: true });
  });

  // Download or preview stored resume file
  app.get('/api/candidates/:id/file', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const c = db.candidates.find((cand) => cand.id === req.params.id);
    if (!c) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    if (req.user!.role === 'candidate' && c.userId !== req.user!.id) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    if (c.storedFileKey) {
      try {
        const resolved = resolveSafeUploadPath(c.storedFileKey);
        if (fs.existsSync(resolved)) {
          res.setHeader('Content-Type', c.fileMimeType || 'application/octet-stream');
          res.setHeader('Content-Disposition', `attachment; filename="${path.basename(c.fileName).replace(/"/g, '')}"`);
          res.sendFile(resolved);
          return;
        }
      } catch { /* fallback to extracted text download */ }
    }

    // For seeded sample resumes without binary files, serve the structured resume text cleanly
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${path.basename(c.fileName).replace(/\.[^.]+$/, '')}_extracted.txt"`,
    );
    res.send(
      `${c.name}\n${c.currentRole} | ${c.location}\nEmail: ${c.email} | Phone: ${c.phone}\n\nSummary:\n${c.summary}\n\nSkills:\n${c.skills.join(', ')}\n\nRaw Resume Extract:\n${c.rawText}`,
    );
  });

  // Upload Single or Multiple Resumes (Async queue mirroring S3 + SQS + Lambda)
  app.post(
    '/api/resumes/upload',
    requireAuth,
    rateLimit(15, 60_000),
    upload.array('files', 10),
    (req: AuthedRequest, res) => {
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please select at least one PDF, DOCX, or TXT resume file.' });
        return;
      }

      const db = getDb();
      const jobId = String(req.body.jobId || db.jobs[0]?.id || '');
      const existingCandidateId = req.body.existingCandidateId
        ? String(req.body.existingCandidateId)
        : undefined;
      const job = db.jobs.find((j) => j.id === jobId);
      if (!job) {
        res.status(400).json({ error: 'Please select a valid target job posting.' });
        return;
      }

      const batchId = makeId('batch');
      const now = new Date().toISOString();
      const queuedItems: UploadHistoryItem[] = [];

      for (const file of files) {
        const item: UploadHistoryItem = {
          id: makeId('upl'),
          batchId,
          fileName: path.basename(file.originalname),
          fileSizeBytes: file.size,
          fileType: file.mimetype || 'application/octet-stream',
          jobId: job.id,
          jobTitle: job.title,
          status: 'Queued',
          uploadedBy: req.user!.id,
          createdAt: now,
        };
        db.uploadHistory.unshift(item);
        queuedItems.push(item);
      }
      saveDb(db);

      // Process sequentially in the background like SQS worker consumers
      void (async () => {
        for (let i = 0; i < files.length; i++) {
          await processUploadedResumeJob(
            queuedItems[i].id,
            files[i].buffer,
            path.basename(files[i].originalname),
            files[i].mimetype,
            job.id,
            req.user!,
            existingCandidateId,
          );
        }
      })();

      res.status(202).json({
        batchId,
        message: `${files.length} resume(s) queued for AI extraction and scoring.`,
        items: queuedItems,
      });
    },
  );

  // Re-evaluate existing candidate resume against any job (multi-job matching)
  app.post(
    '/api/candidates/:id/rematch',
    requireAuth,
    requireRole('recruiter', 'admin', 'candidate'),
    rateLimit(15, 60_000),
    async (req: AuthedRequest, res) => {
      try {
        const db = getDb();
        const candidate = db.candidates.find((c) => c.id === req.params.id);
        if (!candidate) {
          res.status(404).json({ error: 'Candidate not found.' });
          return;
        }
        if (req.user!.role === 'candidate' && candidate.userId !== req.user!.id) {
          res.status(403).json({ error: 'Access denied.' });
          return;
        }
        const job = db.jobs.find((j) => j.id === String(req.body.jobId || candidate.jobId));
        if (!job) {
          res.status(404).json({ error: 'Target job not found.' });
          return;
        }

        const analysis = await analyzeResumeWithAi(candidate.rawText, job, db.settings.scoringWeights);
        Object.assign(candidate, analysis, {
          jobId: job.id,
          updatedAt: new Date().toISOString(),
        });
        saveDb(db);
        res.json({ candidate: { ...candidate, jobTitle: job.title } });
      } catch (err) {
        res.status(500).json({ error: errorMessage(err) });
      }
    },
  );

  // Upload History & Async Batch Polling
  app.get('/api/uploads/history', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const list =
      req.user!.role === 'candidate'
        ? db.uploadHistory.filter((h) => h.uploadedBy === req.user!.id)
        : db.uploadHistory;
    res.json({ history: list.slice(0, 100) });
  });

  app.get('/api/uploads/status/:batchId', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const items = db.uploadHistory.filter((h) => h.batchId === req.params.batchId);
    const done = items.every((i) => ['Completed', 'Duplicate', 'Failed'].includes(i.status));
    res.json({ batchId: req.params.batchId, done, items });
  });

  // Semantic / Natural-language Candidate Search
  app.post(
    '/api/search/semantic',
    requireAuth,
    requireRole('recruiter', 'admin'),
    rateLimit(20, 60_000),
    async (req: AuthedRequest, res) => {
      try {
        const query = String(req.body.query || '').trim();
        if (query.length < 3) {
          res.status(400).json({ error: 'Enter a natural-language search query (at least 3 characters).' });
          return;
        }
        const db = getDb();
        const result = await semanticCandidateSearch(query, db.candidates, db.jobs);
        const enrichedMatches = result.matches
          .map((m) => {
            const candidate = db.candidates.find((c) => c.id === m.candidateId);
            if (!candidate) return null;
            return {
              ...m,
              candidate: {
                ...candidate,
                jobTitle: db.jobs.find((j) => j.id === candidate.jobId)?.title || 'General',
              },
            };
          })
          .filter(Boolean);
        res.json({ interpretation: result.interpretation, matches: enrichedMatches });
      } catch (err) {
        res.status(500).json({ error: errorMessage(err) });
      }
    },
  );

  // Side-by-side Candidate Comparison
  app.post('/api/compare', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const ids: string[] = Array.isArray(req.body.candidateIds)
      ? req.body.candidateIds.map(String).slice(0, 4)
      : [];
    const db = getDb();
    const selected = ids
      .map((id: string) => db.candidates.find((c) => c.id === id))
      .filter((c): c is CandidateRecord => Boolean(c))
      .map((c: CandidateRecord) => ({
        ...c,
        jobTitle: db.jobs.find((j) => j.id === c.jobId)?.title || 'General Pool',
      }));
    res.json({ candidates: selected });
  });

  // Interviews & Feedback
  app.get('/api/interviews', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    let list = [...db.interviews];
    if (req.user!.role === 'candidate') {
      const myCandidateIds = new Set(db.candidates.filter((c) => c.userId === req.user!.id).map((c) => c.id));
      list = list.filter((i) => myCandidateIds.has(i.candidateId));
    }
    list.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
    res.json({ interviews: list });
  });

  app.post('/api/interviews', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        candidateId: z.string().min(1),
        scheduledAt: z.string().min(1),
        durationMinutes: z.number().min(15).max(240).default(45),
        mode: z.enum(['Video', 'Technical Panel', 'HR Call', 'On-site']),
        interviewerName: z.string().trim().min(2).max(100),
        meetingLink: z.string().trim().max(300).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid interview details.' });
      return;
    }

    const db = getDb();
    const candidate = db.candidates.find((c) => c.id === parsed.data.candidateId);
    if (!candidate) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    const job = db.jobs.find((j) => j.id === candidate.jobId);
    const interview = {
      id: makeId('int'),
      candidateId: candidate.id,
      candidateName: candidate.name,
      jobId: candidate.jobId,
      jobTitle: job?.title || 'General Pool',
      scheduledAt: parsed.data.scheduledAt,
      durationMinutes: parsed.data.durationMinutes,
      mode: parsed.data.mode,
      interviewerName: parsed.data.interviewerName,
      meetingLink: parsed.data.meetingLink || '',
      status: 'Scheduled' as const,
      createdAt: new Date().toISOString(),
    };

    db.interviews.unshift(interview);
    if (['New', 'Screened', 'Shortlisted'].includes(candidate.stage)) {
      candidate.stage = 'Interview';
      candidate.updatedAt = new Date().toISOString();
    }
    saveDb(db);
    addAuditLog(req.user!, 'INTERVIEW_SCHEDULED', 'interview', interview.id, `Scheduled ${interview.mode} with ${candidate.name}.`);
    res.status(201).json({ interview });
  });

  app.patch('/api/interviews/:id', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const interview = db.interviews.find((i) => i.id === req.params.id);
    if (!interview) {
      res.status(404).json({ error: 'Interview not found.' });
      return;
    }
    const parsed = z
      .object({
        status: z.enum(['Scheduled', 'Completed', 'Cancelled']).optional(),
        feedback: z
          .object({
            technicalRating: z.number().min(1).max(5),
            communicationRating: z.number().min(1).max(5),
            roleFitRating: z.number().min(1).max(5),
            notes: z.string().trim().min(3).max(2000),
            recommendation: z.enum(['Strong Hire', 'Hire', 'Hold', 'No Hire']),
          })
          .optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid interview update.' });
      return;
    }

    if (parsed.data.status) interview.status = parsed.data.status;
    if (parsed.data.feedback) {
      interview.feedback = {
        ...parsed.data.feedback,
        submittedBy: req.user!.name,
        submittedAt: new Date().toISOString(),
      };
      interview.status = 'Completed';
    }
    saveDb(db);
    addAuditLog(req.user!, 'INTERVIEW_UPDATED', 'interview', interview.id, `Updated interview status/feedback for ${interview.candidateName}.`);
    res.json({ interview });
  });

  // AI Interview Questions Generator
  app.post('/api/ai/interview-questions', requireAuth, rateLimit(20, 60_000), async (req: AuthedRequest, res) => {
    try {
      const db = getDb();
      const candidate =
        db.candidates.find((c) => c.id === String(req.body.candidateId || '')) ||
        (req.user!.role === 'candidate'
          ? db.candidates.find((c) => c.userId === req.user!.id)
          : db.candidates[0]);
      if (!candidate) {
        res.status(404).json({ error: 'No candidate profile found.' });
        return;
      }
      if (req.user!.role === 'candidate' && candidate.userId !== req.user!.id) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      const job = db.jobs.find((j) => j.id === String(req.body.jobId || candidate.jobId)) || db.jobs[0];
      const category = (['Mixed', 'Technical', 'HR', 'Aptitude'].includes(req.body.category)
        ? req.body.category
        : 'Mixed') as 'Mixed' | 'Technical' | 'HR' | 'Aptitude';

      const data = await generateInterviewQuestions(candidate, job, category);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: errorMessage(err) });
    }
  });

  // AI Mock Interview Answer Evaluation
  app.post('/api/ai/mock-interview/evaluate', requireAuth, rateLimit(25, 60_000), async (req: AuthedRequest, res) => {
    try {
      const parsed = z
        .object({
          question: z.string().min(5).max(1000),
          answer: z.string().min(5).max(5000),
          roleTitle: z.string().min(2).max(150),
          category: z.string().max(60).default('Technical'),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide both the question and your answer.' });
        return;
      }
      const evaluation = await evaluateMockAnswer(
        parsed.data.question,
        parsed.data.answer,
        parsed.data.roleTitle,
        parsed.data.category,
      );
      res.json(evaluation);
    } catch (err) {
      res.status(500).json({ error: errorMessage(err) });
    }
  });

  // AI Skill Assessments
  app.get('/api/assessments', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const list =
      req.user!.role === 'candidate'
        ? db.assessments.filter((a) => a.userId === req.user!.id)
        : db.assessments;
    res.json({ assessments: list });
  });

  app.post('/api/ai/assessments/generate', requireAuth, rateLimit(15, 60_000), async (req: AuthedRequest, res) => {
    try {
      const parsed = z
        .object({
          roleTitle: z.string().trim().min(2).max(120),
          skills: z.array(z.string().trim().min(1)).min(1).max(8),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Provide a role title and at least one skill.' });
        return;
      }
      const generated = await generateSkillAssessmentQuestions(parsed.data.roleTitle, parsed.data.skills);
      res.json(generated);
    } catch (err) {
      res.status(500).json({ error: errorMessage(err) });
    }
  });

  app.post('/api/ai/assessments/grade', requireAuth, rateLimit(15, 60_000), async (req: AuthedRequest, res) => {
    try {
      const parsed = z
        .object({
          roleTitle: z.string().trim().min(2).max(120),
          skillsTested: z.array(z.string()),
          items: z
            .array(
              z.object({
                id: z.string(),
                skill: z.string(),
                type: z.enum(['mcq', 'short']),
                question: z.string(),
                options: z.array(z.string()).optional(),
                idealAnswer: z.string(),
                userAnswer: z.string(),
              }),
            )
            .min(1),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid assessment submission.' });
        return;
      }
      const graded = await gradeSkillAssessment(parsed.data.roleTitle, parsed.data.items);
      const db = getDb();
      const record = {
        id: makeId('asmt'),
        userId: req.user!.id,
        userName: req.user!.name,
        roleTitle: parsed.data.roleTitle,
        skillsTested: parsed.data.skillsTested,
        questions: parsed.data.items.map((item) => {
          const r = graded.results.find((x) => x.id === item.id);
          return {
            id: item.id,
            question: item.question,
            type: item.type,
            options: item.options,
            userAnswer: item.userAnswer,
            idealAnswer: item.idealAnswer,
            score: r?.score ?? 0,
            feedback: r?.feedback ?? '',
          };
        }),
        totalScore: graded.totalScore,
        strongAreas: graded.strongAreas,
        weakAreas: graded.weakAreas,
        summary: graded.summary,
        createdAt: new Date().toISOString(),
      };
      db.assessments.unshift(record);
      saveDb(db);
      res.status(201).json({ assessment: record });
    } catch (err) {
      res.status(500).json({ error: errorMessage(err) });
    }
  });

  // AI Resume Builder Enhancement
  app.post('/api/ai/resume-builder/enhance', requireAuth, rateLimit(20, 60_000), async (req: AuthedRequest, res) => {
    try {
      const parsed = z
        .object({
          mode: z.enum(['summary', 'bullets']),
          roleTitle: z.string().trim().min(2).max(120),
          inputText: z.string().trim().min(5).max(4000),
          skills: z.array(z.string()).max(20).default([]),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Provide a role title and draft text to enhance.' });
        return;
      }
      const data = await enhanceResumeContent(
        parsed.data.mode,
        parsed.data.roleTitle,
        parsed.data.inputText,
        parsed.data.skills,
      );
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: errorMessage(err) });
    }
  });

  // AI Communication Assistant
  app.get('/api/communications', requireAuth, requireRole('recruiter', 'admin'), (_req, res) => {
    const db = getDb();
    res.json({ communications: db.communications });
  });

  app.post(
    '/api/ai/communication/generate',
    requireAuth,
    requireRole('recruiter', 'admin'),
    rateLimit(20, 60_000),
    async (req: AuthedRequest, res) => {
      try {
        const parsed = z
          .object({
            candidateId: z.string().min(1),
            type: z.enum(['Interview Invite', 'Selection', 'Rejection', 'Follow-up', 'Custom']),
            extraContext: z.string().max(1000).default(''),
          })
          .safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Select a candidate and message type.' });
          return;
        }
        const db = getDb();
        const candidate = db.candidates.find((c) => c.id === parsed.data.candidateId);
        if (!candidate) {
          res.status(404).json({ error: 'Candidate not found.' });
          return;
        }
        const job = db.jobs.find((j) => j.id === candidate.jobId) || db.jobs[0];
        const draft = await generateCandidateCommunication(
          parsed.data.type,
          candidate,
          job,
          parsed.data.extraContext,
          req.user!.name,
        );
        res.json(draft);
      } catch (err) {
        res.status(500).json({ error: errorMessage(err) });
      }
    },
  );

  app.post('/api/communications', requireAuth, requireRole('recruiter', 'admin'), (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        candidateId: z.string().min(1),
        type: z.enum(['Interview Invite', 'Selection', 'Rejection', 'Follow-up', 'Custom']),
        subject: z.string().trim().min(2).max(200),
        body: z.string().trim().min(5).max(5000),
        status: z.enum(['Draft', 'Queued (Demo)', 'Sent']).default('Queued (Demo)'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid communication payload.' });
      return;
    }
    const db = getDb();
    const candidate = db.candidates.find((c) => c.id === parsed.data.candidateId);
    if (!candidate) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    const record = {
      id: makeId('comm'),
      candidateId: candidate.id,
      candidateName: candidate.name,
      candidateEmail: candidate.email,
      type: parsed.data.type,
      subject: parsed.data.subject,
      body: parsed.data.body,
      status: parsed.data.status,
      createdBy: req.user!.id,
      createdAt: new Date().toISOString(),
    };
    db.communications.unshift(record);
    saveDb(db);
    addAuditLog(req.user!, 'COMMUNICATION_SAVED', 'communication', record.id, `Saved ${record.type} email for ${candidate.name}.`);
    res.status(201).json({ communication: record });
  });

  // Grounded AI Recruitment Chatbot
  app.post('/api/ai/chat', requireAuth, rateLimit(30, 60_000), async (req: AuthedRequest, res) => {
    try {
      const parsed = z
        .object({
          message: z.string().trim().min(1).max(2000),
          history: z
            .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(4000) }))
            .max(12)
            .default([]),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }

      const db = getDb();
      const visibleCandidates =
        req.user!.role === 'candidate'
          ? db.candidates.filter((c) => c.userId === req.user!.id)
          : db.candidates;

      const contextSummary = JSON.stringify(
        {
          jobs: db.jobs.map((j) => ({
            id: j.id,
            title: j.title,
            department: j.department,
            status: j.status,
            requiredSkills: j.requiredSkills,
            preferredSkills: j.preferredSkills,
          })),
          candidates: visibleCandidates.map((c) => ({
            id: c.id,
            name: c.name,
            email: c.email,
            jobId: c.jobId,
            jobTitle: db.jobs.find((j) => j.id === c.jobId)?.title || '',
            currentRole: c.currentRole,
            yearsExperience: c.yearsExperience,
            matchScore: c.matchScore,
            scoreBreakdown: c.scoreBreakdown,
            atsScore: c.atsCheck.score,
            stage: c.stage,
            skills: c.skills,
            matchedSkills: c.matchedSkills,
            missingSkills: c.missingSkills,
            strengths: c.strengths,
            improvements: c.improvements,
            inconsistencyFlags: c.inconsistencyFlags,
            summary: c.summary,
          })),
          scoringWeights: db.settings.scoringWeights,
        },
        null,
        0,
      );

      const reply = await chatWithRecruitmentAssistant(
        parsed.data.message,
        parsed.data.history,
        contextSummary,
        req.user!.role,
      );
      res.json({ reply });
    } catch (err) {
      res.status(500).json({ error: errorMessage(err) });
    }
  });

  // Notifications
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const list = db.notifications.filter(
      (n) =>
        n.userId === req.user!.id ||
        n.role === req.user!.role ||
        (req.user!.role === 'admin' && !n.userId),
    );
    res.json({ notifications: list.slice(0, 30) });
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const item = db.notifications.find((n) => n.id === req.params.id);
    if (item) {
      item.read = true;
      saveDb(db);
    }
    res.json({ ok: true });
  });

  // Export CSV (sanitized against formula injection)
  app.get('/api/export/candidates.csv', requireAuth, requireRole('recruiter', 'admin'), (_req, res) => {
    const db = getDb();
    const headers = [
      'Name',
      'Email',
      'Role',
      'Job Title',
      'Match Score',
      'ATS Score',
      'Stage',
      'Experience Years',
      'Matched Skills',
      'Missing Skills',
      'Location',
      'Flags Count',
    ];
    const rows = db.candidates.map((c) => {
      const jobTitle = db.jobs.find((j) => j.id === c.jobId)?.title || '';
      return [
        c.name,
        c.email,
        c.currentRole,
        jobTitle,
        c.matchScore,
        c.atsCheck.score,
        c.stage,
        c.yearsExperience,
        c.matchedSkills.join('; '),
        c.missingSkills.join('; '),
        c.location,
        c.inconsistencyFlags.length,
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="talentcloud_candidates_report.csv"');
    res.send(csv);
  });

  // Admin Console Routes
  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    const db = getDb();
    const avgLatencyMs =
      apiMetrics.totalRequests > 0 ? Math.round(apiMetrics.totalDurationMs / apiMetrics.totalRequests) : 0;
    const totalUploadBytes = db.uploadHistory.reduce((s, h) => s + (h.fileSizeBytes || 0), 0);
    res.json({
      users: db.users.map(toSafeUser),
      auditLogs: db.auditLogs.slice(0, 120),
      settings: db.settings,
      metrics: {
        totalUsers: db.users.length,
        recruiters: db.users.filter((u) => u.role === 'recruiter').length,
        candidates: db.users.filter((u) => u.role === 'candidate').length,
        totalJobs: db.jobs.length,
        totalCandidatesScreened: db.candidates.length,
        totalUploadMB: Number((totalUploadBytes / (1024 * 1024)).toFixed(2)),
        apiRequests: apiMetrics.totalRequests,
        apiErrors: apiMetrics.errorCount,
        avgApiLatencyMs: avgLatencyMs,
      },
    });
  });

  app.patch('/api/admin/users/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const parsed = z
      .object({
        role: z.enum(['recruiter', 'candidate', 'admin']).optional(),
        active: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid user update.' });
      return;
    }
    if (parsed.data.role) user.role = parsed.data.role;
    if (typeof parsed.data.active === 'boolean') user.active = parsed.data.active;
    saveDb(db);
    addAuditLog(
      req.user!,
      'ADMIN_USER_UPDATED',
      'user',
      user.id,
      `Updated ${user.email}: role=${user.role}, active=${user.active}.`,
    );
    res.json({ user: toSafeUser(user) });
  });

  app.patch('/api/admin/settings', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        autoScreenUploads: z.boolean().optional(),
        duplicateDetectionEnabled: z.boolean().optional(),
        requireHumanVerificationForFlags: z.boolean().optional(),
        dataRetentionDays: z.number().min(30).max(1825).optional(),
        scoringWeights: z
          .object({
            skillsMatch: z.number().min(10).max(70),
            experienceRelevance: z.number().min(5).max(50),
            educationCerts: z.number().min(0).max(30),
            projectsImpact: z.number().min(0).max(30),
            atsClarity: z.number().min(0).max(30),
          })
          .optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid platform settings.' });
      return;
    }
    const db = getDb();
    if (parsed.data.scoringWeights) {
      const sum = Object.values(parsed.data.scoringWeights).reduce((a, b) => a + b, 0);
      if (sum !== 100) {
        res.status(400).json({ error: `Scoring weights must total 100 (currently ${sum}).` });
        return;
      }
    }
    Object.assign(db.settings, parsed.data);
    saveDb(db);
    addAuditLog(req.user!, 'ADMIN_SETTINGS_UPDATED', 'settings', 'global', 'Updated platform configuration & scoring weights.');
    res.json({ settings: db.settings });
  });

  // Expose AWS Python Lambda / SAM reference files cleanly for the Architecture Viewer
  app.get('/api/architecture/files', requireAuth, (_req, res) => {
    const awsRoot = path.resolve(process.cwd(), 'aws');
    const files: { name: string; path: string; language: string; content: string }[] = [];
    const readSafe = (rel: string, language: string) => {
      const target = path.resolve(awsRoot, rel);
      if (!target.startsWith(awsRoot + path.sep) || !fs.existsSync(target)) return;
      files.push({
        name: rel,
        path: `aws/${rel}`,
        language,
        content: fs.readFileSync(target, 'utf-8'),
      });
    };
    readSafe('template.yaml', 'yaml');
    readSafe('ARCHITECTURE.md', 'markdown');
    readSafe('lambdas/register.py', 'python');
    readSafe('lambdas/login.py', 'python');
    readSafe('lambdas/presigned_url.py', 'python');
    readSafe('lambdas/process_resume.py', 'python');
    readSafe('lambdas/analyze_resume.py', 'python');
    readSafe('lambdas/candidates.py', 'python');
    readSafe('lambdas/history.py', 'python');
    readSafe('lambdas/chatbot.py', 'python');
    res.json({ files });
  });

  // Error handler for multer & unexpected errors
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `Upload error: ${err.message}` });
      return;
    }
    res.status(400).json({ error: err.message || 'Bad request.' });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TalentCloud AI server running at http://localhost:${PORT}`);
  });
}

void startServer();
