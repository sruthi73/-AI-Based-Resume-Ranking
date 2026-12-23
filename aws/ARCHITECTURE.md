# TalentCloud AI — AWS Serverless Architecture & Engineering Guide

## 1. System Architecture Diagram

```
[ React + Vite + Tailwind SPA ]
              |
              v (JWT Bearer + HTTPS)
[ Amazon API Gateway (HTTP API) ]
   |          |           |             |
   v          v           v             v
register.py login.py presigned_url.py candidates.py / chatbot.py
   |          |           |
   +----------+-----------+---> [ Amazon DynamoDB (Encrypted, GSIs) ]
                          |
                          v (5-min pre-signed PUT URL)
                 [ Amazon S3 (AES-256 Encrypted Bucket) ]
                          |
                          v (s3:ObjectCreated:*)
                 [ process_resume.py Lambda ]  (PDF/DOCX text + SHA-256)
                          |
                          v
                 [ Amazon SQS + DLQ (Async Queue) ]
                          |
                          v
                 [ analyze_resume.py Lambda ]  (Explainable AI Scoring)
                   |                  |
                   v                  v
        [ DynamoDB Results ]   [ Amazon SNS Alerts ]
                                      |
                                      v
                         [ Amazon CloudWatch Alarms ]
```

## 2. Database Entity-Relationship Design

- **Users (`user_id` PK, GSI `EmailIndex`)**: id, name, email, `password_hash` (bcrypt), role (`recruiter` | `candidate` | `admin`), active, created_at.
- **Jobs (`job_id` PK)**: title, department, location, work_type, experience_min/max, required_skills, preferred_skills, description, status.
- **Candidates (`candidate_id` PK, GSI `JobScoreIndex`: `job_id` HASH + `match_score` RANGE)**: parsed contact info, education, experience, projects, certifications, matched/missing skills, score breakdown, ATS report, inconsistency flags, stage, version history.
- **UploadHistory (`upload_id` PK)**: batch_id, s3_key, file_hash (SHA-256 duplicate detection), status (`Queued` | `Processing` | `Completed` | `Duplicate` | `Failed`).
- **Interviews, Assessments, Communications, Notifications, AuditLogs**: normalized by `candidate_id` / `user_id` / `job_id`.

## 3. Responsible AI & Transparency Policy

- Scoring sums 5 transparent, job-related criteria:
  - Skills Match (40%)
  - Experience Relevance (25%)
  - Education & Certifications (15%)
  - Projects & Impact (10%)
  - ATS Formatting & Clarity (10%)
- Protected personal characteristics (age, gender, race, religion, caste, nationality, marital status, disability) are **never** used for scoring or ranking.
- Suspected resume inconsistencies surface objective evidence and a neutral verification question for **human recruiter review** rather than auto-rejection.

## 4. Deployment Commands (AWS SAM)

```bash
cd aws
sam build
sam deploy --guided \
  --parameter-overrides JwtSecretParam="<STRONG_SECRET_FROM_SSM>"
```

## 5. Security Checklist

- Password hashing with `bcrypt` (cost factor 10+).
- Signed JWT tokens with short TTL and RBAC enforcement.
- S3 Block Public Access + SSE-AES256 + 5-minute pre-signed PUT URLs.
- Least-privilege IAM policies scoped per Lambda function.
- CSV formula-injection neutralization and strict upload MIME/extension validation.
- Structured CloudWatch JSON logging and SQS Dead-Letter Queue retries.
