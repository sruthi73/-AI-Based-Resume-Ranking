export type UserRole = 'recruiter' | 'candidate' | 'admin';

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
  applicantCount?: number;
  avgScore?: number;
  isSaved?: boolean;
  candidateMatchPercent?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateRecord {
  id: string;
  userId?: string;
  jobId: string;
  jobTitle?: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  currentRole: string;
  yearsExperience: number;
  education: { degree: string; institution: string; year: string; gpa?: string }[];
  experience: { role: string; company: string; duration: string; highlights: string[] }[];
  projects: { name: string; techStack: string[]; description: string; impact?: string }[];
  certifications: string[];
  skills: string[];
  softSkills: string[];
  summary: string;
  fileName: string;
  fileMimeType: string;
  fileHash: string;
  isDuplicate: boolean;
  rawText: string;
  matchScore: number;
  scoreBreakdown: {
    skillsMatch: number;
    experienceRelevance: number;
    educationCerts: number;
    projectsImpact: number;
    atsClarity: number;
    explanation: string;
  };
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  improvements: string[];
  careerRecommendations: { role: string; fitPercent: number; reason: string }[];
  skillGapRoadmap: {
    skill: string;
    priority: 'High' | 'Medium' | 'Low';
    recommendedResource: string;
    estimatedTime: string;
  }[];
  atsCheck: {
    score: number;
    formattingScore: number;
    readabilityScore: number;
    keywordDensityScore: number;
    issues: string[];
    passedChecks: string[];
  };
  inconsistencyFlags: {
    severity: 'Low' | 'Medium' | 'High';
    category: string;
    evidence: string;
    verificationQuestion: string;
  }[];
  stage: 'New' | 'Screened' | 'Shortlisted' | 'Interview' | 'Offer' | 'Rejected';
  uploadedBy: string;
  uploadedAt: string;
  updatedAt: string;
  versions: {
    version: number;
    fileName: string;
    fileHash: string;
    uploadedAt: string;
    matchScore: number;
    summary: string;
    skillsAdded: string[];
    notes: string;
  }[];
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

export type AppView =
  | 'overview'
  | 'upload'
  | 'candidates'
  | 'compare'
  | 'jobs'
  | 'interviews'
  | 'communications'
  | 'chatbot'
  | 'my-resume'
  | 'career'
  | 'mock-interview'
  | 'assessments'
  | 'resume-builder'
  | 'admin'
  | 'architecture';
