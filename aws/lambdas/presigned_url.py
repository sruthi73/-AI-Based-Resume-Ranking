import json
import os
import re
import uuid
from datetime import datetime, timezone
import boto3

s3 = boto3.client("s3")
dynamodb = boto3.resource("dynamodb")
history_table = dynamodb.Table(os.environ["HISTORY_TABLE"])
BUCKET = os.environ["RESUME_BUCKET"]
ALLOWED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


def lambda_handler(event, context):
    body = json.loads(event.get("body") or "{}")
    file_name = re.sub(r"[^a-zA-Z0-9._-]", "_", str(body.get("fileName", "resume.pdf")))
    content_type = str(body.get("contentType", "application/pdf"))
    job_id = str(body.get("jobId", "general"))

    if content_type not in ALLOWED_TYPES:
        return {
            "statusCode": 400,
            "body": json.dumps({"error": "Only PDF and DOCX files are allowed."}),
        }

    upload_id = f"upl_{uuid.uuid4().hex[:12]}"
    object_key = f"resumes/{job_id}/{upload_id}_{file_name}"

    presigned_url = s3.generate_presigned_url(
        ClientMethod="put_object",
        Params={"Bucket": BUCKET, "Key": object_key, "ContentType": content_type},
        ExpiresIn=300,
    )

    history_table.put_item(
        Item={
            "upload_id": upload_id,
            "job_id": job_id,
            "file_name": file_name,
            "s3_key": object_key,
            "status": "AwaitingUpload",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"uploadId": upload_id, "s3Key": object_key, "uploadUrl": presigned_url}),
    }
