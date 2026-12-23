import hashlib
import io
import json
import os
import boto3
from pypdf import PdfReader
import docx

s3 = boto3.client("s3")
sqs = boto3.client("sqs")
dynamodb = boto3.resource("dynamodb")
history_table = dynamodb.Table(os.environ["HISTORY_TABLE"])
QUEUE_URL = os.environ["PROCESS_QUEUE_URL"]


def extract_text(content_bytes: bytes, key: str) -> str:
    lower = key.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(content_bytes))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    if lower.endswith(".docx"):
        doc = docx.Document(io.BytesIO(content_bytes))
        return "\n".join(p.text for p in doc.paragraphs).strip()
    return content_bytes.decode("utf-8", errors="ignore").strip()


def lambda_handler(event, context):
    for record in event.get("Records", []):
        bucket = record["s3"]["bucket"]["name"]
        key = record["s3"]["object"]["key"]
        obj = s3.get_object(Bucket=bucket, Key=key)
        data = obj["Body"].read()
        sha256_hash = hashlib.sha256(data).hexdigest()
        text = extract_text(data, key)

        parts = key.split("/")
        job_id = parts[1] if len(parts) > 2 else "general"

        sqs.send_message(
            QueueUrl=QUEUE_URL,
            MessageBody=json.dumps(
                {
                    "s3Key": key,
                    "jobId": job_id,
                    "fileHash": sha256_hash,
                    "resumeText": text[:20000],
                }
            ),
        )
        print(json.dumps({"level": "INFO", "fn": "process_resume", "s3Key": key, "chars": len(text)}))
    return {"status": "queued"}
