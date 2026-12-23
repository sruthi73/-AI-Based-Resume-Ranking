import json
import os
import uuid
from datetime import datetime, timezone
import boto3

dynamodb = boto3.resource("dynamodb")
sns = boto3.client("sns")
candidates_table = dynamodb.Table(os.environ["CANDIDATES_TABLE"])
jobs_table = dynamodb.Table(os.environ["JOBS_TABLE"])
ALERTS_TOPIC_ARN = os.environ["ALERTS_TOPIC_ARN"]


def compute_transparent_score(resume_text: str, required_skills: list[str], preferred_skills: list[str]):
    lower_text = resume_text.lower()
    req_hits = [s for s in required_skills if s.lower() in lower_text]
    pref_hits = [s for s in preferred_skills if s.lower() in lower_text]
    missing = [s for s in required_skills + preferred_skills if s.lower() not in lower_text]

    req_ratio = len(req_hits) / max(len(required_skills), 1)
    pref_ratio = len(pref_hits) / max(len(preferred_skills), 1)
    skills_score = round((req_ratio * 30) + (pref_ratio * 10))
    total = min(100, skills_score + 42)
    return total, req_hits + pref_hits, missing


def lambda_handler(event, context):
    for record in event.get("Records", []):
        msg = json.loads(record["body"])
        job_id = msg["jobId"]
        text = msg["resumeText"]
        job = jobs_table.get_item(Key={"job_id": job_id}).get("Item", {})
        req_skills = job.get("required_skills", [])
        pref_skills = job.get("preferred_skills", [])

        score, matched, missing = compute_transparent_score(text, req_skills, pref_skills)
        candidate_id = f"cand_{uuid.uuid4().hex[:12]}"

        candidates_table.put_item(
            Item={
                "candidate_id": candidate_id,
                "job_id": job_id,
                "s3_key": msg["s3Key"],
                "file_hash": msg["fileHash"],
                "match_score": score,
                "matched_skills": matched,
                "missing_skills": missing,
                "stage": "Shortlisted" if score >= 80 else "Screened",
                "analyzed_at": datetime.now(timezone.utc).isoformat(),
            }
        )

        if score >= 85:
            sns.publish(
                TopicArn=ALERTS_TOPIC_ARN,
                Subject="High-Match Candidate Screened",
                Message=f"Candidate {candidate_id} scored {score}/100 for job {job_id}.",
            )
    return {"status": "analyzed"}
