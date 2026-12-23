import { GoogleGenAI } from '@google/genai';
import mammoth from 'mammoth';
import type { CandidateRecord, JobPosting, PlatformSettings } from './types.ts';

let clientInstance: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return clientInstance;
}

const MODEL = 'gemini-helium';

const FAIRNESS_RULE =
  'STRICT FAIRNESS POLICY: Base all extraction, scoring, ranking, and recommendations exclusively on job-related skills, experience, education, certifications, projects, and document clarity. NEVER infer, mention, or weight protected characteristics (age, gender, race, religion, caste, nationality, marital status, or disability). For any suspected resume inconsistency, present objective evidence and a neutral question for human verification rather than rejecting the candidate.';

function parseJsonResponse<T>(rawText: string | undefined, fallbackMsg: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  if (!cleaned) {
    throw new Error(fallbackMsg);
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(`${fallbackMsg} (invalid structured JSON returned)`);
  }
}

export async function extractResumeText(
  buffer: Buffer,
  mimeType: string,
  fileName: string,
): Promise<string> {
  const lower = fileName.toLowerCase();
  if (
    lower.endsWith('.docx') ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value.trim();
    if (!text) throw new Error('Could not extract readable text from the DOCX file.');
    return text;
  }

  if (lower.endsWith('.txt') || mimeType === 'text/plain') {
    const text = buffer.toString('utf-8').trim();
    if (!text) throw new Error('The uploaded text file is empty.');
    return text;
  }

  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: buffer.toString('base64'),
        },
        {
          type: 'text',
          text: 'Extract all readable text from this resume document accurately, preserving headings, dates, contact info, skills, experience bullets, education, projects, and certifications. Return only the extracted plain text without commentary.',
        },
      ],
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error('Could not extract text from the uploaded PDF.');
    }
    return text;
  }

  throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT resume.');
}

export interface AnalyzedResumePayload {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  currentRole: string;
  yearsExperience: number;
  education: { degree: string; institution: string; year: string; gpa: string }[];
  experience: { role: string; company: string; duration: string; highlights: string[] }[];
  projects: { name: string; techStack: string[]; description: string; impact: string }[];
  certifications: string[];
  skills: string[];
  softSkills: string[];
  summary: string;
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
}

export async function analyzeResumeWithAi(
  resumeText: string,
  job: JobPosting,
  weights: PlatformSettings['scoringWeights'],
): Promise<AnalyzedResumePayload> {
  const ai = getAiClient();

  const schema = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string' },
      phone: { type: 'string' },
      location: { type: 'string' },
      linkedinUrl: { type: 'string' },
      githubUrl: { type: 'string' },
      portfolioUrl: { type: 'string' },
      currentRole: { type: 'string' },
      yearsExperience: { type: 'number' },
      education: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            degree: { type: 'string' },
            institution: { type: 'string' },
            year: { type: 'string' },
            gpa: { type: 'string' },
          },
          required: ['degree', 'institution', 'year', 'gpa'],
        },
      },
      experience: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            role: { type: 'string' },
            company: { type: 'string' },
            duration: { type: 'string' },
            highlights: { type: 'array', items: { type: 'string' } },
          },
          required: ['role', 'company', 'duration', 'highlights'],
        },
      },
      projects: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            techStack: { type: 'array', items: { type: 'string' } },
            description: { type: 'string' },
            impact: { type: 'string' },
          },
          required: ['name', 'techStack', 'description', 'impact'],
        },
      },
      certifications: { type: 'array', items: { type: 'string' } },
      skills: { type: 'array', items: { type: 'string' } },
      softSkills: { type: 'array', items: { type: 'string' } },
      summary: { type: 'string' },
      matchScore: { type: 'integer' },
      scoreBreakdown: {
        type: 'object',
        properties: {
          skillsMatch: { type: 'integer' },
          experienceRelevance: { type: 'integer' },
          educationCerts: { type: 'integer' },
          projectsImpact: { type: 'integer' },
          atsClarity: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: [
          'skillsMatch',
          'experienceRelevance',
          'educationCerts',
          'projectsImpact',
          'atsClarity',
          'explanation',
        ],
      },
      matchedSkills: { type: 'array', items: { type: 'string' } },
      missingSkills: { type: 'array', items: { type: 'string' } },
      strengths: { type: 'array', items: { type: 'string' } },
      improvements: { type: 'array', items: { type: 'string' } },
      careerRecommendations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            role: { type: 'string' },
            fitPercent: { type: 'integer' },
            reason: { type: 'string' },
          },
          required: ['role', 'fitPercent', 'reason'],
        },
      },
      skillGapRoadmap: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            skill: { type: 'string' },
            priority: { type: 'string' },
            recommendedResource: { type: 'string' },
            estimatedTime: { type: 'string' },
          },
          required: ['skill', 'priority', 'recommendedResource', 'estimatedTime'],
        },
      },
      atsCheck: {
        type: 'object',
        properties: {
          score: { type: 'integer' },
          formattingScore: { type: 'integer' },
          readabilityScore: { type: 'integer' },
          keywordDensityScore: { type: 'integer' },
          issues: { type: 'array', items: { type: 'string' } },
          passedChecks: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'score',
          'formattingScore',
          'readabilityScore',
          'keywordDensityScore',
          'issues',
          'passedChecks',
        ],
      },
      inconsistencyFlags: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            severity: { type: 'string' },
            category: { type: 'string' },
            evidence: { type: 'string' },
            verificationQuestion: { type: 'string' },
          },
          required: ['severity', 'category', 'evidence', 'verificationQuestion'],
        },
      },
    },
    required: [
      'name',
      'email',
      'phone',
      'location',
      'linkedinUrl',
      'githubUrl',
      'portfolioUrl',
      'currentRole',
      'yearsExperience',
      'education',
      'experience',
      'projects',
      'certifications',
      'skills',
      'softSkills',
      'summary',
      'matchScore',
      'scoreBreakdown',
      'matchedSkills',
      'missingSkills',
      'strengths',
      'improvements',
      'careerRecommendations',
      'skillGapRoadmap',
      'atsCheck',
      'inconsistencyFlags',
    ],
  };

  const prompt = `
Analyze the following candidate resume strictly against the target job description.

Scoring Weights (sum must equal matchScore 0-100):
- skillsMatch: 0 to ${weights.skillsMatch}
- experienceRelevance: 0 to ${weights.experienceRelevance}
- educationCerts: 0 to ${weights.educationCerts}
- projectsImpact: 0 to ${weights.projectsImpact}
- atsClarity: 0 to ${weights.atsClarity}

JOB DESCRIPTION:
Title: ${job.title}
Department: ${job.department}
Experience Required: ${job.experienceMin} to ${job.experienceMax} years
Education Required: ${job.educationRequired}
Required Skills: ${job.requiredSkills.join(', ')}
Preferred Skills: ${job.preferredSkills.join(', ')}
Description: ${job.description}

RESUME TEXT:
${resumeText.slice(0, 18000)}

Instructions:
- If a contact field is absent in the resume, return an empty string "".
- Do NOT invent experience, certifications, or URLs not present in the resume text.
- Set matchScore = skillsMatch + experienceRelevance + educationCerts + projectsImpact + atsClarity (clamped 0-100).
- priority in skillGapRoadmap must be exactly "High", "Medium", or "Low".
- severity in inconsistencyFlags must be exactly "Low", "Medium", or "High". Only include flags when concrete objective evidence exists (like overlapping full-time dates or contradictory graduation/work dates); otherwise return [].
`;

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are a senior technical recruiting evaluator and NLP resume parser. ${FAIRNESS_RULE}`,
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const parsed = parseJsonResponse<AnalyzedResumePayload>(
    interaction.output_text,
    'Resume analysis failed to return structured data.',
  );

  // Normalize score sum strictly
  const sum =
    parsed.scoreBreakdown.skillsMatch +
    parsed.scoreBreakdown.experienceRelevance +
    parsed.scoreBreakdown.educationCerts +
    parsed.scoreBreakdown.projectsImpact +
    parsed.scoreBreakdown.atsClarity;
  parsed.matchScore = Math.max(0, Math.min(100, Math.round(sum)));
  return parsed;
}

export async function generateInterviewQuestions(
  candidate: CandidateRecord,
  job: JobPosting,
  category: 'Mixed' | 'Technical' | 'HR' | 'Aptitude',
): Promise<{
  questions: {
    id: string;
    category: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    question: string;
    whatToLookFor: string;
  }[];
}> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are a principal technical interviewer. ${FAIRNESS_RULE}`,
    input: `Generate 6 tailored ${category} interview questions for candidate ${candidate.name} applying for ${job.title}.
Candidate Skills: ${candidate.skills.join(', ')}
Candidate Summary: ${candidate.summary}
Missing Skills: ${candidate.missingSkills.join(', ')}
Projects: ${candidate.projects.map((p) => p.name).join(', ')}
Job Description: ${job.description}
Required Skills: ${job.requiredSkills.join(', ')}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                category: { type: 'string' },
                difficulty: { type: 'string' },
                question: { type: 'string' },
                whatToLookFor: { type: 'string' },
              },
              required: ['id', 'category', 'difficulty', 'question', 'whatToLookFor'],
            },
          },
        },
        required: ['questions'],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Could not generate interview questions.');
}

export async function evaluateMockAnswer(
  question: string,
  answer: string,
  roleTitle: string,
  category: string,
): Promise<{
  overallScore: number;
  relevanceScore: number;
  clarityScore: number;
  technicalDepthScore: number;
  strengths: string[];
  improvements: string[];
  sampleStrongAnswer: string;
  coachingNote: string;
}> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are an encouraging yet rigorous mock interview coach evaluating candidate answers for a ${roleTitle} role. ${FAIRNESS_RULE}`,
    input: `Category: ${category}
Question: ${question}
Candidate Answer: ${answer}

Score each metric from 0 to 100 fairly based strictly on relevance, clarity, structure, and depth.`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          overallScore: { type: 'integer' },
          relevanceScore: { type: 'integer' },
          clarityScore: { type: 'integer' },
          technicalDepthScore: { type: 'integer' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
          sampleStrongAnswer: { type: 'string' },
          coachingNote: { type: 'string' },
        },
        required: [
          'overallScore',
          'relevanceScore',
          'clarityScore',
          'technicalDepthScore',
          'strengths',
          'improvements',
          'sampleStrongAnswer',
          'coachingNote',
        ],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Could not evaluate mock interview answer.');
}

export async function generateSkillAssessmentQuestions(
  roleTitle: string,
  skills: string[],
): Promise<{
  questions: {
    id: string;
    skill: string;
    type: 'mcq' | 'short';
    question: string;
    options: string[];
    idealAnswer: string;
  }[];
}> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction:
      'You create practical, industry-level technical skill assessments (3 multiple-choice questions and 2 concise short-answer engineering scenario questions).',
    input: `Create 5 assessment questions for role "${roleTitle}" covering these skills: ${skills.join(', ')}. For short-answer questions set options to []. For mcq questions provide 4 clear options and set idealAnswer to the exact matching option text.`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                skill: { type: 'string' },
                type: { type: 'string' },
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                idealAnswer: { type: 'string' },
              },
              required: ['id', 'skill', 'type', 'question', 'options', 'idealAnswer'],
            },
          },
        },
        required: ['questions'],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Could not generate assessment questions.');
}

export async function gradeSkillAssessment(
  roleTitle: string,
  items: {
    id: string;
    skill: string;
    type: 'mcq' | 'short';
    question: string;
    idealAnswer: string;
    userAnswer: string;
  }[],
): Promise<{
  results: { id: string; score: number; feedback: string }[];
  totalScore: number;
  strongAreas: string[];
  weakAreas: string[];
  summary: string;
}> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction:
      'You grade technical skill assessments accurately and constructively. Score each question 0-10 and totalScore 0-100.',
    input: `Role: ${roleTitle}
Submissions:
${JSON.stringify(items, null, 2)}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          results: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                score: { type: 'integer' },
                feedback: { type: 'string' },
              },
              required: ['id', 'score', 'feedback'],
            },
          },
          totalScore: { type: 'integer' },
          strongAreas: { type: 'array', items: { type: 'string' } },
          weakAreas: { type: 'array', items: { type: 'string' } },
          summary: { type: 'string' },
        },
        required: ['results', 'totalScore', 'strongAreas', 'weakAreas', 'summary'],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Could not grade skill assessment.');
}

export async function enhanceResumeContent(
  mode: 'summary' | 'bullets',
  roleTitle: string,
  inputText: string,
  skills: string[],
): Promise<{ enhanced: string; tips: string[] }> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction:
      'You are an executive ATS resume writer. Produce concise, quantified, truthful enhancements without inventing metrics or employers. Use [X%] placeholders where a real number should be inserted by the candidate.',
    input: `Mode: ${mode}
Target Role: ${roleTitle}
Key Skills: ${skills.join(', ')}
Original Draft:
${inputText}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          enhanced: { type: 'string' },
          tips: { type: 'array', items: { type: 'string' } },
        },
        required: ['enhanced', 'tips'],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Could not enhance resume draft.');
}

export async function generateCandidateCommunication(
  type: 'Interview Invite' | 'Selection' | 'Rejection' | 'Follow-up' | 'Custom',
  candidate: CandidateRecord,
  job: JobPosting,
  extraContext: string,
  senderName: string,
): Promise<{ subject: string; body: string }> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction:
      'You write respectful, clear, human-centered recruiting emails. Never mention automated rejection reasons tied to protected traits or fraud flags negatively.',
    input: `Template Type: ${type}
Candidate: ${candidate.name} (${candidate.currentRole})
Role: ${job.title}
Department: ${job.department}
Sender: ${senderName}
Extra Context: ${extraContext || 'None'}
Key Strengths Observed: ${candidate.strengths.slice(0, 2).join('; ')}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          subject: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['subject', 'body'],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Could not generate communication draft.');
}

export async function semanticCandidateSearch(
  query: string,
  candidates: CandidateRecord[],
  jobs: JobPosting[],
): Promise<{
  interpretation: string;
  matches: { candidateId: string; relevance: number; reason: string }[];
}> {
  const ai = getAiClient();
  const compactCandidates = candidates.map((c) => {
    const job = jobs.find((j) => j.id === c.jobId);
    return {
      id: c.id,
      name: c.name,
      role: c.currentRole,
      jobTitle: job?.title || '',
      yearsExperience: c.yearsExperience,
      matchScore: c.matchScore,
      stage: c.stage,
      skills: c.skills,
      certifications: c.certifications,
      location: c.location,
      summary: c.summary,
    };
  });

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You perform semantic candidate search strictly over the provided database records. Return only matching candidateIds that exist in the dataset. ${FAIRNESS_RULE}`,
    input: `Recruiter Query: "${query}"
Candidates JSON:
${JSON.stringify(compactCandidates)}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          interpretation: { type: 'string' },
          matches: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                candidateId: { type: 'string' },
                relevance: { type: 'integer' },
                reason: { type: 'string' },
              },
              required: ['candidateId', 'relevance', 'reason'],
            },
          },
        },
        required: ['interpretation', 'matches'],
      },
    },
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return parseJsonResponse(interaction.output_text, 'Semantic search failed.');
}

export async function chatWithRecruitmentAssistant(
  message: string,
  history: { role: 'user' | 'assistant'; text: string }[],
  contextSummary: string,
  userRole: string,
): Promise<string> {
  const ai = getAiClient();
  const recentHistory = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are TalentCloud AI Assistant helping a ${userRole}.
Answer ONLY using the verified database records provided in CONTEXT below.
If asked about a candidate, skill, or metric not present in CONTEXT, clearly say it is not found in the current records rather than inventing facts.
Keep responses crisp, well-structured, and actionable with transparent job-related explanations.
${FAIRNESS_RULE}`,
    input: `CONTEXT (Live Platform Data):
${contextSummary}

CONVERSATION HISTORY:
${recentHistory || '(New conversation)'}

USER QUESTION:
${message}`,
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI assistant returned an empty response.');
  }
  return text;
}
