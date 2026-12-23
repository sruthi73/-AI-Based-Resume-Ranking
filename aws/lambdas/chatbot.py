import json
import os
import boto3

dynamodb = boto3.resource("dynamodb")
candidates_table = dynamodb.Table(os.environ["CANDIDATES_TABLE"])
jobs_table = dynamodb.Table(os.environ["JOBS_TABLE"])


def lambda_handler(event, context):
    body = json.loads(event.get("body") or "{}")
    question = str(body.get("message", "")).strip()
    if not question:
        return {"statusCode": 400, "body": json.dumps({"error": "Message is required."})}

    candidates = candidates_table.scan().get("Items", [])
    candidates.sort(key=lambda c: c.get("match_score", 0), reverse=True)
    top = candidates[:3]

    # In production, pass `top` and job context to your LLM provider API over HTTPS
    summary = "; ".join(
        f"{c.get('candidate_id')} ({c.get('match_score', 0)}% match)" for c in top
    ) or "No candidates found."

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(
            {
                "question": question,
                "reply": f"Top ranked candidates in DynamoDB: {summary}.",
            }
        ),
    }
