import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { DatabaseSchema, SafeUser, UserRecord } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function sha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function toSafeUser(user: UserRecord): SafeUser {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

function buildSeedDatabase(): DatabaseSchema {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000).toISOString();

  // Demo accounts use random runtime bcrypt hashes; users sign into demo via /api/auth/demo-login
  // or register their own password-protected accounts. No admin account is seeded with a hardcoded password.
  const recruiterHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);
  const candidateHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);

  const jobs: DatabaseSchema['jobs'] = [
    {
      id: 'job_cloud_eng',
      title: 'Senior Cloud Backend Engineer',
      department: 'Platform Infrastructure',
      location: 'Bengaluru / Remote',
      workType: 'Hybrid',
      employmentType: 'Full-time',
      experienceMin: 3,
      experienceMax: 7,
      salaryRange: '$95k - $135k',
      educationRequired: 'B.Tech / B.S. in Computer Science or equivalent experience',
      description:
        'Design and operate serverless data pipelines, REST APIs, and event-driven architectures on AWS. Collaborate closely with AI engineers to deploy scalable resume parsing and semantic retrieval services with strict IAM and observability standards.',
      requiredSkills: ['Python', 'AWS Lambda', 'Amazon DynamoDB', 'REST APIs', 'Docker', 'SQL'],
      preferredSkills: ['AWS SAM', 'Amazon SQS', 'Terraform', 'CI/CD', 'TypeScript', 'Kubernetes'],
      status: 'Active',
      createdBy: 'usr_recruiter_demo',
      createdAt: daysAgo(24),
      updatedAt: daysAgo(3),
    },
    {
      id: 'job_fullstack_ai',
      title: 'Full-Stack AI Product Engineer',
      department: 'Product Engineering',
      location: 'Hyderabad / Hybrid',
      workType: 'Hybrid',
      employmentType: 'Full-time',
      experienceMin: 2,
      experienceMax: 5,
      salaryRange: '$85k - $120k',
      educationRequired: 'B.S. in Computer Science, Software Engineering, or related field',
      description:
        'Build responsive React and TypeScript interfaces backed by Node.js or Python microservices integrating LLM workflows, structured extraction, and interactive analytics dashboards.',
      requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'REST APIs', 'Git'],
      preferredSkills: ['Python', 'AWS', 'PostgreSQL', 'NLP', 'Playwright', 'Vite'],
      status: 'Active',
      createdBy: 'usr_recruiter_demo',
      createdAt: daysAgo(19),
      updatedAt: daysAgo(2),
    },
    {
      id: 'job_ml_nlp',
      title: 'Applied NLP & ML Engineer',
      department: 'AI Research & Modeling',
      location: 'Pune / Remote',
      workType: 'Remote',
      employmentType: 'Full-time',
      experienceMin: 2,
      experienceMax: 6,
      salaryRange: '$90k - $130k',
      educationRequired: 'B.S. or M.S. in CS, Data Science, AI/ML, or Mathematics',
      description:
        'Develop named entity recognition, semantic embeddings, cosine similarity ranking, and explainable evaluation pipelines for enterprise document intelligence.',
      requiredSkills: ['Python', 'NLP', 'Machine Learning', 'Embeddings', 'PyTorch', 'Scikit-learn'],
      preferredSkills: ['Transformers', 'FastAPI', 'AWS SageMaker', 'Vector Search', 'Evaluation Metrics'],
      status: 'Active',
      createdBy: 'usr_recruiter_demo',
      createdAt: daysAgo(15),
      updatedAt: daysAgo(1),
    },
    {
      id: 'job_frontend_intern',
      title: 'Frontend Engineering Intern',
      department: 'Design Systems',
      location: 'Remote',
      workType: 'Remote',
      employmentType: 'Internship',
      experienceMin: 0,
      experienceMax: 1,
      salaryRange: '$24k - $32k annualized',
      educationRequired: 'Pursuing B.Tech / B.S. / M.C.A. in CS or related discipline',
      description:
        'Contribute reusable accessible React components, interactive data visualizations, and responsive SaaS workflows alongside senior engineers.',
      requiredSkills: ['JavaScript', 'React', 'HTML', 'CSS', 'Git'],
      preferredSkills: ['TypeScript', 'Tailwind CSS', 'Figma', 'Accessibility', 'Testing'],
      status: 'Active',
      createdBy: 'usr_recruiter_demo',
      createdAt: daysAgo(11),
      updatedAt: daysAgo(1),
    },
    {
      id: 'job_data_analyst',
      title: 'People Analytics & Data Engineer',
      department: 'Operations Analytics',
      location: 'Chennai / On-site',
      workType: 'On-site',
      employmentType: 'Full-time',
      experienceMin: 1,
      experienceMax: 4,
      salaryRange: '$65k - $92k',
      educationRequired: 'B.S. in Data Science, Statistics, Economics, or Engineering',
      description:
        'Build automated ETL reporting pipelines, recruitment funnel analytics, and fair-hiring audit dashboards powered by SQL and Python.',
      requiredSkills: ['SQL', 'Python', 'Data Visualization', 'Statistics', 'ETL'],
      preferredSkills: ['Amazon QuickSight', 'AWS S3', 'Pandas', 'Airflow', 'dbt'],
      status: 'Paused',
      createdBy: 'usr_recruiter_demo',
      createdAt: daysAgo(29),
      updatedAt: daysAgo(5),
    },
  ];

  const candidates: DatabaseSchema['candidates'] = [
    {
      id: 'cand_ananya_rao',
      userId: 'usr_candidate_demo',
      jobId: 'job_cloud_eng',
      name: 'Ananya Rao',
      email: 'ananya.rao@example.edu',
      phone: '+91 98401 22310',
      location: 'Bengaluru, IN',
      linkedinUrl: 'https://linkedin.com/in/ananya-rao-cloud',
      githubUrl: 'https://github.com/ananyarao-dev',
      currentRole: 'Cloud Backend Engineer',
      yearsExperience: 4,
      education: [
        { degree: 'B.Tech in Computer Science', institution: 'NIT Surathkal', year: '2022', gpa: '8.9/10' },
      ],
      experience: [
        {
          role: 'Cloud Backend Engineer',
          company: 'StrataPay Systems',
          duration: '2022 - Present',
          highlights: [
            'Architected event-driven invoice extraction pipeline using AWS Lambda, SQS, S3, and DynamoDB handling 180k docs/month.',
            'Cut p95 API Gateway latency by 42% through DynamoDB GSI redesign and Lambda connection reuse.',
            'Enforced least-privilege IAM policies and CloudWatch structured alarms across 14 microservices.',
          ],
        },
        {
          role: 'Software Engineering Intern',
          company: 'KiteWorks Cloud',
          duration: 'Summer 2021',
          highlights: [
            'Built Python REST APIs packaged with Docker and deployed via GitHub Actions CI/CD.',
          ],
        },
      ],
      projects: [
        {
          name: 'Serverless DocuPulse',
          techStack: ['Python', 'AWS SAM', 'Lambda', 'DynamoDB', 'SQS'],
          description: 'Async PDF/DOCX processing pipeline with pre-signed S3 upload URLs and dead-letter queue retries.',
          impact: '99.7% processing success rate across 25k sample resumes.',
        },
      ],
      certifications: ['AWS Certified Solutions Architect – Associate', 'AWS Certified Developer – Associate'],
      skills: ['Python', 'AWS Lambda', 'Amazon DynamoDB', 'REST APIs', 'Docker', 'SQL', 'AWS SAM', 'Amazon SQS', 'CI/CD', 'Git', 'CloudWatch'],
      softSkills: ['System Design', 'Technical Documentation', 'Cross-team Collaboration'],
      summary: 'Cloud backend engineer with 4 years of hands-on AWS serverless experience delivering high-throughput Python microservices, DynamoDB schemas, and secure event-driven document pipelines.',
      fileName: 'Ananya_Rao_Cloud_Resume_v2.pdf',
      fileMimeType: 'application/pdf',
      fileHash: sha256('seed_ananya_rao_v2'),
      isDuplicate: false,
      rawText: 'Ananya Rao. Cloud Backend Engineer. Python, AWS Lambda, DynamoDB, SQS, S3, AWS SAM, Docker, SQL, REST APIs, CI/CD. 4 years experience at StrataPay Systems. NIT Surathkal B.Tech CS 2022.',
      matchScore: 93,
      scoreBreakdown: {
        skillsMatch: 38,
        experienceRelevance: 24,
        educationCerts: 14,
        projectsImpact: 9,
        atsClarity: 8,
        explanation: 'Matches 6/6 required skills and 3/6 preferred skills with direct production AWS serverless document-pipeline experience and two relevant AWS certifications.',
      },
      matchedSkills: ['Python', 'AWS Lambda', 'Amazon DynamoDB', 'REST APIs', 'Docker', 'SQL', 'AWS SAM', 'Amazon SQS', 'CI/CD'],
      missingSkills: ['Terraform', 'Kubernetes', 'TypeScript'],
      strengths: [
        'Proven production ownership of AWS Lambda + SQS + DynamoDB document pipelines.',
        'Quantified latency (-42%) and reliability (99.7%) engineering outcomes.',
        'Two current AWS certifications directly aligned to the infrastructure stack.',
      ],
      improvements: [
        'Add Terraform / Infrastructure-as-Code examples if pursuing multi-cloud platform roles.',
        'Include Kubernetes / ECS container orchestration exposure for broader scaling readiness.',
        'Add a brief architecture diagram link or benchmark note in the Serverless DocuPulse entry.',
      ],
      careerRecommendations: [
        { role: 'Senior Cloud Backend Engineer', fitPercent: 93, reason: 'Direct match across AWS Lambda, DynamoDB, SQS, and Python API design.' },
        { role: 'Solutions Architect (Associate)', fitPercent: 86, reason: 'Strong system architecture track record plus verified AWS certifications.' },
        { role: 'DevOps / Platform Engineer', fitPercent: 78, reason: 'Solid Docker, IAM, CloudWatch, and CI/CD foundation; Terraform would elevate fit.' },
      ],
      skillGapRoadmap: [
        { skill: 'Terraform', priority: 'High', recommendedResource: 'HashiCorp Terraform Associate Labs & AWS VPC Module', estimatedTime: '3 weeks' },
        { skill: 'Kubernetes', priority: 'Medium', recommendedResource: 'Amazon EKS Workshop & Pod Autoscaling Guide', estimatedTime: '4 weeks' },
        { skill: 'TypeScript', priority: 'Low', recommendedResource: 'Full-stack Node/TS Serverless CDK Mini-Project', estimatedTime: '2 weeks' },
      ],
      atsCheck: {
        score: 91,
        formattingScore: 94,
        readabilityScore: 90,
        keywordDensityScore: 89,
        issues: ['Header contact section could include a concise role headline directly under the name.'],
        passedChecks: ['Standard single-column section layout', 'Clear chronological experience dates', 'Quantified action verbs in bullets', 'High keyword alignment with cloud backend role'],
      },
      inconsistencyFlags: [],
      stage: 'Shortlisted',
      uploadedBy: 'usr_recruiter_demo',
      uploadedAt: daysAgo(4),
      updatedAt: daysAgo(1),
      versions: [
        {
          version: 1,
          fileName: 'Ananya_Rao_Cloud_Resume_v1.pdf',
          fileHash: sha256('seed_ananya_rao_v1'),
          uploadedAt: daysAgo(14),
          matchScore: 84,
          summary: 'Initial upload before adding AWS SAM and CloudWatch latency metrics.',
          skillsAdded: [],
          notes: 'Strong backend base, missing measurable impact figures.',
        },
        {
          version: 2,
          fileName: 'Ananya_Rao_Cloud_Resume_v2.pdf',
          fileHash: sha256('seed_ananya_rao_v2'),
          uploadedAt: daysAgo(4),
          matchScore: 93,
          summary: 'Updated with quantified p95 latency gains, SQS dead-letter design, and Developer certification.',
          skillsAdded: ['AWS SAM', 'Amazon SQS', 'CloudWatch'],
          notes: 'Score improved by +9 points.',
        },
      ],
      availability: ['Tomorrow 10:00 AM - 1:00 PM IST', 'Thursday 3:00 PM - 6:00 PM IST'],
      notes: 'Recommended for technical architecture panel.',
    },
    {
      id: 'cand_rohan_mehta',
      jobId: 'job_cloud_eng',
      name: 'Rohan Mehta',
      email: 'rohan.mehta@example.io',
      phone: '+91 97123 44109',
      location: 'Mumbai, IN',
      githubUrl: 'https://github.com/rohanmehta',
      currentRole: 'Backend Software Engineer',
      yearsExperience: 3,
      education: [
        { degree: 'B.E. in Information Technology', institution: 'SPIT Mumbai', year: '2023', gpa: '8.4/10' },
      ],
      experience: [
        {
          role: 'Backend Software Engineer',
          company: 'FinLedger Tech',
          duration: '2023 - Present',
          highlights: [
            'Built Python FastAPI microservices containerized in Docker handling ledger reconciliation.',
            'Migrated reporting queries from SQL monolith to partitioned PostgreSQL tables, improving throughput 2.1x.',
          ],
        },
      ],
      projects: [
        {
          name: 'QueueTrack Worker',
          techStack: ['Python', 'Redis', 'Docker', 'PostgreSQL'],
          description: 'Distributed background task runner with exponential backoff and Prometheus metrics.',
          impact: 'Processes 40k daily webhook jobs cleanly.',
        },
      ],
      certifications: ['HashiCorp Certified: Terraform Associate'],
      skills: ['Python', 'REST APIs', 'Docker', 'SQL', 'PostgreSQL', 'Terraform', 'Git', 'FastAPI', 'Redis'],
      softSkills: ['Problem Solving', 'Ownership'],
      summary: 'Backend engineer with 3 years building reliable Python FastAPI and PostgreSQL systems with strong containerization and Terraform IaC experience.',
      fileName: 'Rohan_Mehta_Backend_2026.pdf',
      fileMimeType: 'application/pdf',
      fileHash: sha256('seed_rohan_mehta'),
      isDuplicate: false,
      rawText: 'Rohan Mehta. Backend Software Engineer. Python, FastAPI, Docker, PostgreSQL, SQL, REST APIs, Terraform, Redis. 3 years at FinLedger Tech.',
      matchScore: 76,
      scoreBreakdown: {
        skillsMatch: 29,
        experienceRelevance: 19,
        educationCerts: 12,
        projectsImpact: 8,
        atsClarity: 8,
        explanation: 'Meets 4/6 required skills and brings Terraform IaC, though direct production AWS Lambda and DynamoDB experience is not listed.',
      },
      matchedSkills: ['Python', 'REST APIs', 'Docker', 'SQL', 'Terraform'],
      missingSkills: ['AWS Lambda', 'Amazon DynamoDB', 'AWS SAM', 'Amazon SQS', 'Kubernetes'],
      strengths: ['Solid Python FastAPI and relational SQL optimization skills.', 'Certified in Terraform IaC.'],
      improvements: ['Highlight any AWS hands-on labs or serverless API prototypes.', 'Quantify uptime or API error-rate reductions.'],
      careerRecommendations: [
        { role: 'Backend Engineer (Python/FastAPI)', fitPercent: 89, reason: 'Core day-to-day strength in Python APIs, SQL, and Docker.' },
        { role: 'Infrastructure Automation Engineer', fitPercent: 79, reason: 'Terraform certification and container workflow skills.' },
      ],
      skillGapRoadmap: [
        { skill: 'AWS Lambda', priority: 'High', recommendedResource: 'AWS Serverless Developer Learning Plan', estimatedTime: '2 weeks' },
        { skill: 'Amazon DynamoDB', priority: 'High', recommendedResource: 'DynamoDB Single-Table Design Guide', estimatedTime: '2 weeks' },
      ],
      atsCheck: {
        score: 84,
        formattingScore: 86,
        readabilityScore: 85,
        keywordDensityScore: 80,
        issues: ['Missing AWS-specific terminology requested in the job description.'],
        passedChecks: ['Concise 1-page layout', 'Clean bullet grammar', 'Valid contact metadata'],
      },
      inconsistencyFlags: [],
      stage: 'Screened',
      uploadedBy: 'usr_recruiter_demo',
      uploadedAt: daysAgo(6),
      updatedAt: daysAgo(3),
      versions: [
        {
          version: 1,
          fileName: 'Rohan_Mehta_Backend_2026.pdf',
          fileHash: sha256('seed_rohan_mehta'),
          uploadedAt: daysAgo(6),
          matchScore: 76,
          summary: 'Initial upload.',
          skillsAdded: [],
          notes: 'Strong backend fundamentals; verify cloud ramp-up.',
        },
      ],
    },
    {
      id: 'cand_priya_nair',
      jobId: 'job_fullstack_ai',
      name: 'Priya Nair',
      email: 'priya.nair@example.dev',
      phone: '+91 98204 55981',
      location: 'Hyderabad, IN',
      linkedinUrl: 'https://linkedin.com/in/priyanair-fe',
      githubUrl: 'https://github.com/priyanair',
      currentRole: 'Full-Stack Software Engineer',
      yearsExperience: 3.5,
      education: [
        { degree: 'B.Tech in Electronics & CS', institution: 'IIIT Hyderabad', year: '2022', gpa: '8.7/10' },
      ],
      experience: [
        {
          role: 'Full-Stack Software Engineer',
          company: 'MetricFlow Analytics',
          duration: '2022 - Present',
          highlights: [
            'Built interactive SaaS analytics workspace using React, TypeScript, Vite, and Tailwind CSS for 12k active seats.',
            'Developed Node.js Express API routes integrating LLM document summarization with streaming SSE UX.',
          ],
        },
      ],
      projects: [
        {
          name: 'EvalStudio Dashboard',
          techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'PostgreSQL', 'Playwright'],
          description: 'End-to-end rubric evaluation platform with real-time charting and automated E2E CI suites.',
          impact: 'Reduced manual QA review time by 35%.',
        },
      ],
      certifications: ['Meta Front-End Developer Professional Certificate'],
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'REST APIs', 'Git', 'Vite', 'PostgreSQL', 'Playwright', 'Python'],
      softSkills: ['Product Thinking', 'Mentoring', 'Accessible UI Design'],
      summary: 'Product-minded full-stack engineer with 3.5 years shipping responsive React/TypeScript SaaS dashboards and Node.js AI-powered APIs.',
      fileName: 'Priya_Nair_FullStack_AI.docx',
      fileMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileHash: sha256('seed_priya_nair'),
      isDuplicate: false,
      rawText: 'Priya Nair. Full-Stack Software Engineer. React, TypeScript, Tailwind CSS, Node.js, Vite, PostgreSQL, Playwright, Python, REST APIs.',
      matchScore: 95,
      scoreBreakdown: {
        skillsMatch: 39,
        experienceRelevance: 24,
        educationCerts: 13,
        projectsImpact: 10,
        atsClarity: 9,
        explanation: 'Matches 6/6 required and 4/6 preferred skills with directly relevant SaaS analytics UI and Node.js AI workflow shipping experience.',
      },
      matchedSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'REST APIs', 'Git', 'Python', 'PostgreSQL', 'Playwright', 'Vite'],
      missingSkills: ['AWS', 'NLP'],
      strengths: ['Direct stack alignment across React, TypeScript, Tailwind, Vite, Node.js, and Playwright.', 'Built production AI streaming document summarization UX.'],
      improvements: ['Elaborate on AWS deployment and IAM/security architecture experience.', 'Note any formal NLP evaluation metrics used in EvalStudio.'],
      careerRecommendations: [
        { role: 'Full-Stack AI Product Engineer', fitPercent: 95, reason: 'Exceptional alignment across modern frontend, Node.js APIs, and AI UX.' },
        { role: 'Senior Frontend Engineer', fitPercent: 90, reason: 'Proven scale on interactive analytics apps with accessibility and Playwright testing.' },
      ],
      skillGapRoadmap: [
        { skill: 'AWS Serverless', priority: 'Medium', recommendedResource: 'AWS API Gateway + Lambda + S3 Deployment Tutorial', estimatedTime: '2 weeks' },
        { skill: 'NLP Evaluation', priority: 'Low', recommendedResource: 'Practical Embedding & Retrieval Evaluation Guide', estimatedTime: '2 weeks' },
      ],
      atsCheck: {
        score: 94,
        formattingScore: 96,
        readabilityScore: 94,
        keywordDensityScore: 92,
        issues: [],
        passedChecks: ['ATS-friendly DOCX structure', 'Strong role keyword coverage', 'Quantified business metrics', 'Clean section headers'],
      },
      inconsistencyFlags: [],
      stage: 'Interview',
      uploadedBy: 'usr_recruiter_demo',
      uploadedAt: daysAgo(5),
      updatedAt: daysAgo(1),
      versions: [
        {
          version: 1,
          fileName: 'Priya_Nair_FullStack_AI.docx',
          fileHash: sha256('seed_priya_nair'),
          uploadedAt: daysAgo(5),
          matchScore: 95,
          summary: 'Initial upload.',
          skillsAdded: [],
          notes: 'Top-ranked candidate for Full-Stack AI role.',
        },
      ],
    },
    {
      id: 'cand_dev_kulkarni',
      jobId: 'job_ml_nlp',
      name: 'Dev Kulkarni',
      email: 'dev.kulkarni@example.ai',
      phone: '+91 96650 77812',
      location: 'Pune, IN',
      githubUrl: 'https://github.com/devkulkarni-ml',
      currentRole: 'NLP Engineer',
      yearsExperience: 4,
      education: [
        { degree: 'M.S. in Data Science', institution: 'IISc Bengaluru', year: '2022', gpa: '9.1/10' },
      ],
      experience: [
        {
          role: 'NLP Engineer',
          company: 'Verba Intelligence',
          duration: '2022 - Present',
          highlights: [
            'Trained NER skill extraction pipelines raising F1 score from 0.78 to 0.91 across 40k job descriptions.',
            'Built semantic embedding retrieval using cosine similarity and PyTorch sentence encoders.',
          ],
        },
      ],
      projects: [
        {
          name: 'OpenResumeNER',
          techStack: ['Python', 'PyTorch', 'Transformers', 'FastAPI', 'Vector Search'],
          description: 'Explainable entity extraction toolkit for resumes with section-aware confidence scoring.',
          impact: 'Used by 1,200+ developers on GitHub.',
        },
      ],
      certifications: ['DeepLearning.AI Natural Language Processing Specialization'],
      skills: ['Python', 'NLP', 'Machine Learning', 'Embeddings', 'PyTorch', 'Scikit-learn', 'Transformers', 'FastAPI', 'Vector Search'],
      softSkills: ['Research Rigor', 'Bias Auditing', 'Technical Writing'],
      summary: 'Applied NLP specialist with an M.S. in Data Science and 4 years deploying production NER, sentence embedding retrieval, and explainable scoring pipelines.',
      fileName: 'Dev_Kulkarni_NLP_Engineer.pdf',
      fileMimeType: 'application/pdf',
      fileHash: sha256('seed_dev_kulkarni'),
      isDuplicate: false,
      rawText: 'Dev Kulkarni. NLP Engineer. Python, PyTorch, NLP, Embeddings, Transformers, Scikit-learn, FastAPI, Vector Search. M.S. IISc Bengaluru.',
      matchScore: 92,
      scoreBreakdown: {
        skillsMatch: 38,
        experienceRelevance: 23,
        educationCerts: 15,
        projectsImpact: 9,
        atsClarity: 7,
        explanation: 'Matches 6/6 required skills and 3/5 preferred skills with rare hands-on resume NER and cosine similarity retrieval experience.',
      },
      matchedSkills: ['Python', 'NLP', 'Machine Learning', 'Embeddings', 'PyTorch', 'Scikit-learn', 'Transformers', 'FastAPI', 'Vector Search'],
      missingSkills: ['AWS SageMaker', 'Evaluation Metrics'],
      strengths: ['Direct domain fit in resume NER and semantic embedding search.', 'Strong M.S. academic foundation plus production FastAPI delivery.'],
      improvements: ['Specify cloud deployment tooling (AWS SageMaker, Lambda, or EKS).', 'Document latency/cost benchmarks per 1,000 resumes processed.'],
      careerRecommendations: [
        { role: 'Applied NLP & ML Engineer', fitPercent: 92, reason: 'Outstanding fit for embeddings, NER, and explainable scoring.' },
        { role: 'AI Platform Architect', fitPercent: 84, reason: 'Strong research-to-production bridge with open-source credibility.' },
      ],
      skillGapRoadmap: [
        { skill: 'AWS SageMaker', priority: 'Medium', recommendedResource: 'SageMaker Inference Endpoints & Serverless Deployments', estimatedTime: '3 weeks' },
      ],
      atsCheck: {
        score: 88,
        formattingScore: 86,
        readabilityScore: 88,
        keywordDensityScore: 90,
        issues: ['Two-column academic publication block can occasionally reorder during legacy ATS parsing.'],
        passedChecks: ['High domain keyword alignment', 'Clear metric improvements (F1 0.78 -> 0.91)'],
      },
      inconsistencyFlags: [],
      stage: 'Offer',
      uploadedBy: 'usr_recruiter_demo',
      uploadedAt: daysAgo(9),
      updatedAt: daysAgo(1),
      versions: [
        {
          version: 1,
          fileName: 'Dev_Kulkarni_NLP_Engineer.pdf',
          fileHash: sha256('seed_dev_kulkarni'),
          uploadedAt: daysAgo(9),
          matchScore: 92,
          summary: 'Initial upload.',
          skillsAdded: [],
          notes: 'Extended offer pending final compensation review.',
        },
      ],
    },
    {
      id: 'cand_kabir_verma',
      jobId: 'job_cloud_eng',
      name: 'Kabir Verma',
      email: 'kabir.verma@example.net',
      phone: '+91 99100 32145',
      location: 'Noida, IN',
      currentRole: 'Cloud Support Associate',
      yearsExperience: 2.5,
      education: [
        { degree: 'B.Tech in Computer Science', institution: 'JIIT Noida', year: '2023', gpa: '7.8/10' },
      ],
      experience: [
        {
          role: 'Cloud Developer',
          company: 'NovaScale Labs',
          duration: 'Jan 2023 - Present',
          highlights: ['Led complete AWS multi-region migration for 60 microservices as principal architect.'],
        },
        {
          role: 'Junior Systems Engineer',
          company: 'CoreIT Solutions',
          duration: 'Jun 2022 - Dec 2023',
          highlights: ['Maintained Linux EC2 instances, bash scripts, and SQL backups.'],
        },
      ],
      projects: [
        {
          name: 'S3 Backup Script',
          techStack: ['Python', 'AWS S3'],
          description: 'CLI utility syncing nightly SQL dumps to S3.',
        },
      ],
      certifications: ['AWS Certified Cloud Practitioner'],
      skills: ['Python', 'SQL', 'Docker', 'AWS S3', 'Linux', 'Bash'],
      softSkills: ['Adaptability'],
      summary: 'Cloud-focused developer with Linux, Python, SQL, and AWS S3 operations background transitioning into serverless backend development.',
      fileName: 'Kabir_Verma_Resume.pdf',
      fileMimeType: 'application/pdf',
      fileHash: sha256('seed_kabir_verma'),
      isDuplicate: false,
      rawText: 'Kabir Verma. Cloud Developer at NovaScale Labs Jan 2023 - Present. Junior Systems Engineer at CoreIT Solutions Jun 2022 - Dec 2023. Python, SQL, Docker, AWS S3.',
      matchScore: 54,
      scoreBreakdown: {
        skillsMatch: 18,
        experienceRelevance: 13,
        educationCerts: 11,
        projectsImpact: 5,
        atsClarity: 7,
        explanation: 'Meets 3/6 required skills (Python, SQL, Docker) but lacks direct AWS Lambda, DynamoDB, and REST API engineering depth.',
      },
      matchedSkills: ['Python', 'SQL', 'Docker'],
      missingSkills: ['AWS Lambda', 'Amazon DynamoDB', 'REST APIs', 'AWS SAM', 'Amazon SQS', 'Terraform', 'Kubernetes', 'CI/CD'],
      strengths: ['Foundational AWS S3, Linux, and SQL operational knowledge.'],
      improvements: ['Clarify overlapping employment dates between CoreIT Solutions and NovaScale Labs.', 'Add concrete project metrics and REST API / Lambda code samples.'],
      careerRecommendations: [
        { role: 'Cloud Support Engineer', fitPercent: 81, reason: 'Strong operational foundation in Linux, S3, and SQL backups.' },
        { role: 'Junior Backend Developer', fitPercent: 64, reason: 'Growing Python and Docker skill set; needs API and serverless portfolio depth.' },
      ],
      skillGapRoadmap: [
        { skill: 'AWS Lambda & API Gateway', priority: 'High', recommendedResource: 'AWS Serverless Workshop (Free Tier)', estimatedTime: '3 weeks' },
        { skill: 'Amazon DynamoDB', priority: 'High', recommendedResource: 'AWS DynamoDB Core Concepts Lab', estimatedTime: '2 weeks' },
      ],
      atsCheck: {
        score: 69,
        formattingScore: 72,
        readabilityScore: 70,
        keywordDensityScore: 64,
        issues: ['Overlapping employment period (Jan 2023 - Dec 2023) without concurrent/part-time clarification.', 'Limited quantified outcomes across experience bullets.'],
        passedChecks: ['Basic contact details detected', 'Standard PDF text layer'],
      },
      inconsistencyFlags: [
        {
          severity: 'Medium',
          category: 'Employment Timeline Overlap',
          evidence: 'NovaScale Labs (Jan 2023 - Present) overlaps 12 months with CoreIT Solutions (Jun 2022 - Dec 2023) with both listed as full-time roles.',
          verificationQuestion: 'Please clarify with the candidate whether one engagement was part-time/contract or if there is a typo in the year (e.g., Dec 2022).',
        },
        {
          severity: 'Low',
          category: 'Scope Verification Needed',
          evidence: 'Resume lists "principal architect for 60 microservices" immediately upon graduating in 2023.',
          verificationQuestion: 'Ask candidate to walk through their specific individual contributions vs. team scope during the technical screen.',
        },
      ],
      stage: 'New',
      uploadedBy: 'usr_recruiter_demo',
      uploadedAt: daysAgo(2),
      updatedAt: daysAgo(2),
      versions: [
        {
          version: 1,
          fileName: 'Kabir_Verma_Resume.pdf',
          fileHash: sha256('seed_kabir_verma'),
          uploadedAt: daysAgo(2),
          matchScore: 54,
          summary: 'Initial upload flagged for human date-overlap verification.',
          skillsAdded: [],
          notes: 'Hold pending recruiter review of timeline overlap.',
        },
      ],
    },
    {
      id: 'cand_meera_iyer',
      jobId: 'job_frontend_intern',
      name: 'Meera Iyer',
      email: 'meera.iyer@example.edu',
      phone: '+91 94441 88920',
      location: 'Chennai, IN',
      githubUrl: 'https://github.com/meeraiyer-ui',
      currentRole: 'Final-Year CS Student',
      yearsExperience: 0.5,
      education: [
        { degree: 'B.Tech in Computer Science (Expected 2027)', institution: 'Anna University', year: '2027', gpa: '9.0/10' },
      ],
      experience: [
        {
          role: 'Web Development Intern',
          company: 'CampusBridge EdTech',
          duration: 'May 2026 - Aug 2026',
          highlights: [
            'Built responsive student dashboard cards in React and Tailwind CSS with keyboard accessibility.',
          ],
        },
      ],
      projects: [
        {
          name: 'StudyGrid Planner',
          techStack: ['React', 'JavaScript', 'Tailwind CSS', 'HTML', 'CSS', 'Git'],
          description: 'Accessible Pomodoro and course tracker deployed as a static web app.',
          impact: '450+ active student users in campus club.',
        },
      ],
      certifications: ['Responsive Web Design — freeCodeCamp'],
      skills: ['JavaScript', 'React', 'HTML', 'CSS', 'Git', 'Tailwind CSS', 'Accessibility'],
      softSkills: ['Fast Learner', 'Visual Attention to Detail'],
      summary: 'Final-year computer science student with internship experience in accessible React and Tailwind CSS interfaces and strong academic standing.',
      fileName: 'Meera_Iyer_Frontend_Intern.pdf',
      fileMimeType: 'application/pdf',
      fileHash: sha256('seed_meera_iyer'),
      isDuplicate: false,
      rawText: 'Meera Iyer. B.Tech CS Anna University 2027. JavaScript, React, HTML, CSS, Tailwind CSS, Git, Accessibility.',
      matchScore: 89,
      scoreBreakdown: {
        skillsMatch: 37,
        experienceRelevance: 21,
        educationCerts: 14,
        projectsImpact: 9,
        atsClarity: 8,
        explanation: 'Strong entry-level alignment matching 5/5 required skills and 2/5 preferred skills with real campus product usage.',
      },
      matchedSkills: ['JavaScript', 'React', 'HTML', 'CSS', 'Git', 'Tailwind CSS', 'Accessibility'],
      missingSkills: ['TypeScript', 'Figma', 'Testing'],
      strengths: ['Meets every core frontend requirement with live user adoption.', 'Demonstrated commitment to web accessibility.'],
      improvements: ['Convert StudyGrid Planner to TypeScript to showcase strong typing.', 'Add unit tests using Vitest or React Testing Library.'],
      careerRecommendations: [
        { role: 'Frontend Engineering Intern', fitPercent: 89, reason: 'Direct match in React, HTML/CSS, Tailwind, and accessibility.' },
        { role: 'UI Developer (Entry-level)', fitPercent: 84, reason: 'Strong visual polish and responsive design fundamentals.' },
      ],
      skillGapRoadmap: [
        { skill: 'TypeScript', priority: 'High', recommendedResource: 'TypeScript for React Developers Official Handbook', estimatedTime: '2 weeks' },
        { skill: 'Component Testing', priority: 'Medium', recommendedResource: 'React Testing Library & Vitest Quickstart', estimatedTime: '1 week' },
      ],
      atsCheck: {
        score: 86,
        formattingScore: 90,
        readabilityScore: 88,
        keywordDensityScore: 80,
        issues: ['Add live demo URLs next to GitHub repository links.'],
        passedChecks: ['Clean single-page student format', 'Relevant coursework and internship dates'],
      },
      inconsistencyFlags: [],
      stage: 'Shortlisted',
      uploadedBy: 'usr_recruiter_demo',
      uploadedAt: daysAgo(3),
      updatedAt: daysAgo(1),
      versions: [
        {
          version: 1,
          fileName: 'Meera_Iyer_Frontend_Intern.pdf',
          fileHash: sha256('seed_meera_iyer'),
          uploadedAt: daysAgo(3),
          matchScore: 89,
          summary: 'Initial upload.',
          skillsAdded: [],
          notes: 'Promising intern applicant.',
        },
      ],
    },
  ];

  const interviews: DatabaseSchema['interviews'] = [
    {
      id: 'int_priya_01',
      candidateId: 'cand_priya_nair',
      candidateName: 'Priya Nair',
      jobId: 'job_fullstack_ai',
      jobTitle: 'Full-Stack AI Product Engineer',
      scheduledAt: daysAhead(1),
      durationMinutes: 60,
      mode: 'Technical Panel',
      interviewerName: 'Vikram Deshmukh',
      meetingLink: 'https://meet.example.com/talentcloud-priya-panel',
      status: 'Scheduled',
      createdAt: daysAgo(2),
    },
    {
      id: 'int_ananya_01',
      candidateId: 'cand_ananya_rao',
      candidateName: 'Ananya Rao',
      jobId: 'job_cloud_eng',
      jobTitle: 'Senior Cloud Backend Engineer',
      scheduledAt: daysAhead(2),
      durationMinutes: 45,
      mode: 'Video',
      interviewerName: 'Elena Vance',
      meetingLink: 'https://meet.example.com/talentcloud-ananya-arch',
      status: 'Scheduled',
      createdAt: daysAgo(1),
    },
    {
      id: 'int_dev_01',
      candidateId: 'cand_dev_kulkarni',
      candidateName: 'Dev Kulkarni',
      jobId: 'job_ml_nlp',
      jobTitle: 'Applied NLP & ML Engineer',
      scheduledAt: daysAgo(4),
      durationMinutes: 60,
      mode: 'Technical Panel',
      interviewerName: 'Dr. Arun Menon',
      status: 'Completed',
      feedback: {
        technicalRating: 5,
        communicationRating: 4,
        roleFitRating: 5,
        notes: 'Deep mastery of entity extraction evaluation, latency budgets, and fair scoring guardrails.',
        recommendation: 'Strong Hire',
        submittedBy: 'Dr. Arun Menon',
        submittedAt: daysAgo(3),
      },
      createdAt: daysAgo(8),
    },
  ];

  const uploadHistory: DatabaseSchema['uploadHistory'] = candidates.map((c) => {
    const job = jobs.find((j) => j.id === c.jobId);
    return {
      id: `upl_${c.id}`,
      batchId: 'batch_initial_seed',
      fileName: c.fileName,
      fileSizeBytes: 184320 + c.rawText.length * 42,
      fileType: c.fileMimeType,
      jobId: c.jobId,
      jobTitle: job?.title || 'General Pool',
      candidateId: c.id,
      candidateName: c.name,
      status: 'Completed',
      matchScore: c.matchScore,
      uploadedBy: c.uploadedBy,
      createdAt: c.uploadedAt,
      completedAt: c.uploadedAt,
    };
  });

  const auditLogs: DatabaseSchema['auditLogs'] = [
    {
      id: 'aud_01',
      actorId: 'usr_recruiter_demo',
      actorName: 'Elena Vance',
      actorRole: 'recruiter',
      action: 'CANDIDATE_STAGE_UPDATED',
      resourceType: 'candidate',
      resourceId: 'cand_dev_kulkarni',
      details: 'Moved Dev Kulkarni to Offer stage following Strong Hire panel review.',
      createdAt: daysAgo(1),
    },
    {
      id: 'aud_02',
      actorId: 'usr_recruiter_demo',
      actorName: 'Elena Vance',
      actorRole: 'recruiter',
      action: 'FLAG_HUMAN_REVIEW_REQUIRED',
      resourceType: 'candidate',
      resourceId: 'cand_kabir_verma',
      details: 'System flagged timeline overlap in Kabir Verma resume for manual recruiter verification.',
      createdAt: daysAgo(2),
    },
    {
      id: 'aud_03',
      actorId: 'usr_recruiter_demo',
      actorName: 'Elena Vance',
      actorRole: 'recruiter',
      action: 'INTERVIEW_SCHEDULED',
      resourceType: 'interview',
      resourceId: 'int_ananya_01',
      details: 'Scheduled 45m video architecture interview for Ananya Rao.',
      createdAt: daysAgo(1),
    },
  ];

  const notifications: DatabaseSchema['notifications'] = [
    {
      id: 'not_01',
      role: 'recruiter',
      title: 'Human Verification Requested',
      message: 'Kabir Verma resume contains a 12-month employment date overlap requiring manual review.',
      type: 'warning',
      read: false,
      createdAt: daysAgo(2),
    },
    {
      id: 'not_02',
      role: 'recruiter',
      title: 'Upcoming Architecture Interview',
      message: 'Ananya Rao (93% match) is scheduled for Senior Cloud Backend Engineer.',
      type: 'info',
      read: false,
      createdAt: daysAgo(1),
    },
    {
      id: 'not_03',
      userId: 'usr_candidate_demo',
      title: 'Resume Shortlisted',
      message: 'Your v2 resume matched 93% for Senior Cloud Backend Engineer and has been shortlisted.',
      type: 'success',
      read: false,
      createdAt: daysAgo(1),
    },
  ];

  return {
    users: [
      {
        id: 'usr_recruiter_demo',
        name: 'Elena Vance',
        email: 'recruiter@talentcloud.demo',
        passwordHash: recruiterHash,
        role: 'recruiter',
        company: 'TalentCloud Demo Org',
        title: 'Lead Technical Recruiter',
        avatarUrl: '/src/assets/images/avatar_recruiter_1798032002714.jpg',
        active: true,
        isDemo: true,
        createdAt: daysAgo(30),
      },
      {
        id: 'usr_candidate_demo',
        name: 'Ananya Rao',
        email: 'candidate@talentcloud.demo',
        passwordHash: candidateHash,
        role: 'candidate',
        title: 'Cloud Backend Engineer',
        avatarUrl: '/src/assets/images/avatar_candidate_1798032005162.jpg',
        active: true,
        isDemo: true,
        createdAt: daysAgo(20),
      },
    ],
    jobs,
    candidates,
    interviews,
    assessments: [
      {
        id: 'asmt_seed_01',
        userId: 'usr_candidate_demo',
        userName: 'Ananya Rao',
        roleTitle: 'Senior Cloud Backend Engineer',
        skillsTested: ['AWS Lambda', 'DynamoDB', 'SQS'],
        questions: [
          {
            id: 'q1',
            question: 'Why use an Amazon SQS Dead-Letter Queue (DLQ) in a bulk resume processing pipeline?',
            type: 'short',
            userAnswer: 'To isolate poison-pill messages that fail repeatedly after maxReceiveCount so they do not block valid resumes and can be inspected safely.',
            idealAnswer: 'Isolates repeatedly failing messages after maxReceiveCount to prevent infinite retry loops, control Lambda cost, and enable CloudWatch alerting and replay.',
            score: 9,
            feedback: 'Clear, production-grade answer highlighting fault isolation and observability.',
          },
        ],
        totalScore: 90,
        strongAreas: ['Fault-tolerant SQS design', 'AWS Lambda retry mechanics'],
        weakAreas: ['DynamoDB hot-partition mitigation strategies'],
        summary: 'Strong serverless systems readiness with minor room to deepen high-write DynamoDB partitioning specifics.',
        createdAt: daysAgo(7),
      },
    ],
    communications: [
      {
        id: 'comm_01',
        candidateId: 'cand_ananya_rao',
        candidateName: 'Ananya Rao',
        candidateEmail: 'ananya.rao@example.edu',
        type: 'Interview Invite',
        subject: 'Interview Invitation: Senior Cloud Backend Engineer at TalentCloud Demo Org',
        body: 'Hi Ananya,\n\nWe were impressed by your AWS Lambda, SQS, and DynamoDB architecture work at StrataPay Systems. We would love to invite you to a 45-minute technical architecture conversation.\n\nBest regards,\nElena Vance',
        status: 'Queued (Demo)',
        createdBy: 'usr_recruiter_demo',
        createdAt: daysAgo(1),
      },
    ],
    savedJobs: {
      usr_candidate_demo: ['job_cloud_eng', 'job_fullstack_ai'],
    },
    uploadHistory,
    auditLogs,
    notifications,
    settings: {
      autoScreenUploads: true,
      duplicateDetectionEnabled: true,
      requireHumanVerificationForFlags: true,
      dataRetentionDays: 180,
      scoringWeights: {
        skillsMatch: 40,
        experienceRelevance: 25,
        educationCerts: 15,
        projectsImpact: 10,
        atsClarity: 10,
      },
      biasGuardrailNote:
        'Scoring evaluates strictly job-related skills, experience, education, certifications, projects, and document clarity. Protected personal attributes (age, gender, race, religion, caste, nationality, marital status, disability) are never used in scoring or ranking.',
    },
  };
}

let cachedDb: DatabaseSchema | null = null;

export function getDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      cachedDb = JSON.parse(raw) as DatabaseSchema;
      return cachedDb;
    } catch {
      // Corrupt file backup before re-seeding
      const backup = `${DB_FILE}.bak.${Date.now()}`;
      try { fs.copyFileSync(DB_FILE, backup); } catch { /* ignore */ }
    }
  }
  cachedDb = buildSeedDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): void {
  ensureDirs();
  cachedDb = db;
  const tmpFile = `${DB_FILE}.tmp.${process.pid}`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function addAuditLog(
  actor: { id: string; name: string; role: string },
  action: string,
  resourceType: string,
  resourceId: string,
  details: string,
): void {
  const db = getDb();
  db.auditLogs.unshift({
    id: makeId('aud'),
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    resourceType,
    resourceId,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 250) {
    db.auditLogs = db.auditLogs.slice(0, 250);
  }
  saveDb(db);
}

export function resolveSafeUploadPath(key: string): string {
  ensureDirs();
  const safeName = path.basename(key);
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid file path');
  }
  return resolved;
}
