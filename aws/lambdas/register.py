import json
import os
import uuid
from datetime import datetime, timezone
import bcrypt
import boto3

dynamodb = boto3.resource("dynamodb")
users_table = dynamodb.Table(os.environ["USERS_TABLE"])


def response(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body),
    }


def lambda_handler(event, context):
    try:
        body = json.loads(event.get("body") or "{}")
        name = str(body.get("name", "")).strip()
        email = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))
        role = str(body.get("role", "candidate")).lower()

        if role not in ("recruiter", "candidate"):
            return response(400, {"error": "Invalid role requested."})
        if not name or "@" not in email or len(password) < 8:
            return response(400, {"error": "Valid name, email, and 8+ char password required."})

        existing = users_table.query(
            IndexName="EmailIndex",
            KeyConditionExpression=boto3.dynamodb.conditions.Key("email").eq(email),
        )
        if existing.get("Items"):
            return response(409, {"error": "Email already registered."})

        password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(10)).decode("utf-8")
        user_id = f"usr_{uuid.uuid4().hex[:12]}"
        item = {
            "user_id": user_id,
            "name": name,
            "email": email,
            "password_hash": password_hash,
            "role": role,
            "active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        users_table.put_item(Item=item)
        return response(201, {"user_id": user_id, "name": name, "email": email, "role": role})
    except Exception as exc:
        print(json.dumps({"level": "ERROR", "fn": "register", "error": str(exc)}))
        return response(500, {"error": "Registration failed."})
