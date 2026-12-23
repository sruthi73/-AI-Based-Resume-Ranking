import json
import os
import boto3

dynamodb = boto3.resource("dynamodb")
history_table = dynamodb.Table(os.environ["HISTORY_TABLE"])


def lambda_handler(event, context):
    items = history_table.scan().get("Items", [])
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"history": items[:100]}, default=str),
    }
