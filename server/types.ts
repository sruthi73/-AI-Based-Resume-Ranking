export type UserRole = 'recruiter' | 'candidate' | 'admin';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  company?: string;
  title?: string;
  avatarUrl?: string;
  active: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  company?: string;
  title?: string;
  avatarUrl?: string;
  active: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface JobPosting {
  id: string;
  title: string;
  department: string;
  location: string;
  workType: 'Remote' | 'Hybrid' | 'On-site';
  employmentType: 'Full-time' | 'Internship' | 'Contract';
  experienceMin: number;
  experienceMax: number;
  salaryRange: string;
  educationRequired: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  status: 'Active' | 'Paused' | 'Closed';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreBreakdown {
  skillsMatch: number; // out of 40
  experienceRelevance: number; // out of 25
  educationCerts: number; // out of 15
  projectsImpact: number; // out of 10
  atsClarity: number; // out of 10
  explanation: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  duration: string;
  highlights: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  gpa?: string;
}

export interface ProjectItem {
  name: string;
  techStack: string[];
  description: string;
  impact?: string;
}

export interface AtsCheck {
  score: number;
  formattingScore: number;
  readabilityScore: number;
  keywordDensityScore: number;
  issues: string[];
  passedChecks: string[];
}

export interface SkillGapItem {
  skill: string;
  priority: 'High' | 'Medium' | 'Low';
  recommendedResource: string;
  estimatedTime: string;
}

export interface InconsistencyFlag {
  severity: 'Low' | 'Medium' | 'High';
  category: string;
  evidence: string;
  verificationQuestion: string;
}

export interface ResumeVersion {
  version: number;
  fileName: string;
  fileHash: string;
  uploadedAt: string;
  matchScore: number;
  summary: string;
  skillsAdded: string[];
  notes: string;
}

export interface CandidateRecord {
  id: string;
  userId?: string; // linked if candidate owns profile
  jobId: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  currentRole: string;
  yearsExperience: number;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: string[];
  skills: string[];
  softSkills: string[];
  summary: string;
  fileName: string;
  fileMimeType: string;
  storedFileKey?: string;
  fileHash: string;
  isDuplicate: boolean;
  duplicateOfId?: string;
  rawText: string;
  matchScore: number;
  scoreBreakdown: ScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  improvements: string[];
  careerRecommendations: { role: string; fitPercent: number; reason: string }[];
  skillGapRoadmap: SkillGapItem[];
  atsCheck: AtsCheck;
  inconsistencyFlags: InconsistencyFlag[];
  stage: 'New' | 'Screened' | 'Shortlisted' | 'Interview' | 'Offer' | 'Rejected';
  uploadedBy: string;
  uploadedAt: string;
  updatedAt: string;
  versions: ResumeVersion[];
  availability?: string[];
  notes?: string;
}

export interface InterviewRecord {
  id: string;
  candidateId: string;
  candidateName: string;
  jobId: string;
  jobTitle: string;
  scheduledAt: string;
  durationMinutes: number;
  mode: 'Video' | 'Technical Panel' | 'HR Call' | 'On-site';
  interviewerName: string;
  meetingLink?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  feedback?: {
    technicalRating: number;
    communicationRating: number;
    roleFitRating: number;
    notes: string;
    recommendation: 'Strong Hire' | 'Hire' | 'Hold' | 'No Hire';
    submittedBy: string;
    submittedAt: string;
  };
  createdAt: string;
}

export interface AssessmentRecord {
  id: string;
  userId: string;
  userName: string;
  roleTitle: string;
  skillsTested: string[];
  questions: {
    id: string;
    question: string;
    type: 'mcq' | 'short';
    options?: string[];
    userAnswer: string;
    idealAnswer: string;
    score: number;
    feedback: string;
  }[];
  totalScore: number;
  strongAreas: string[];
  weakAreas: string[];
  summary: string;
  createdAt: string;
}

export interface CommunicationRecord {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  type: 'Interview Invite' | 'Selection' | 'Rejection' | 'Follow-up' | 'Custom';
  subject: string;
  body: string;
  status: 'Draft' | 'Queued (Demo)' | 'Sent';
  createdBy: string;
  createdAt: string;
}

export interface UploadHistoryItem {
  id: string;
  batchId: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: string;
  jobId: string;
  jobTitle: string;
  candidateId?: string;
  candidateName?: string;
  status: 'Queued' | 'Processing' | 'Completed' | 'Duplicate' | 'Failed';
  errorMessage?: string;
  matchScore?: number;
  uploadedBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  role?: UserRole;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
  createdAt: string;
}

export interface PlatformSettings {
  autoScreenUploads: boolean;
  duplicateDetectionEnabled: boolean;
  requireHumanVerificationForFlags: boolean;
  dataRetentionDays: number;
  scoringWeights: {
    skillsMatch: number;
    experienceRelevance: number;
    educationCerts: number;
    projectsImpact: number;
    atsClarity: number;
  };
  biasGuardrailNote: string;
}

export interface DatabaseSchema {
  users: UserRecord[];
  jobs: JobPosting[];
  candidates: CandidateRecord[];
  interviews: InterviewRecord[];
  assessments: AssessmentRecord[];
  communications: CommunicationRecord[];
  savedJobs: Record<string, string[]>; // userId -> jobIds[]
  uploadHistory: UploadHistoryItem[];
  auditLogs: AuditLogItem[];
  notifications: NotificationItem[];
  settings: PlatformSettings;
}
