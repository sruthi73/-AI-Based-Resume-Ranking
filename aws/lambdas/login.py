import json
import os
from datetime import datetime, timedelta, timezone
import bcrypt
import boto3
import jwt

dynamodb = boto3.resource("dynamodb")
users_table = dynamodb.Table(os.environ["USERS_TABLE"])
JWT_SECRET = os.environ["JWT_SECRET"]


def response(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body),
    }


def lambda_handler(event, context):
    try:
        body = json.loads(event.get("body") or "{}")
        email = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))

        res = users_table.query(
            IndexName="EmailIndex",
            KeyConditionExpression=boto3.dynamodb.conditions.Key("email").eq(email),
        )
        items = res.get("Items", [])
        if not items:
            return response(401, {"error": "Invalid credentials."})

        user = items[0]
        if not bcrypt.checkpw(password.encode("utf-8"), user["password_hash"].encode("utf-8")):
            return response(401, {"error": "Invalid credentials."})

        if not user.get("active", True):
            return response(403, {"error": "Account disabled."})

        token = jwt.encode(
            {
                "sub": user["user_id"],
                "email": user["email"],
                "role": user["role"],
                "exp": datetime.now(timezone.utc) + timedelta(hours=12),
            },
            JWT_SECRET,
            algorithm="HS256",
        )
        return response(
            200,
            {
                "token": token,
                "user": {
                    "user_id": user["user_id"],
                    "name": user["name"],
                    "email": user["email"],
                    "role": user["role"],
                },
            },
        )
    except Exception as exc:
        print(json.dumps({"level": "ERROR", "fn": "login", "error": str(exc)}))
        return response(500, {"error": "Login error."})
