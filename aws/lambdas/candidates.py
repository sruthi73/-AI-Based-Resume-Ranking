import json
import os
import boto3
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource("dynamodb")
candidates_table = dynamodb.Table(os.environ["CANDIDATES_TABLE"])


def lambda_handler(event, context):
    params = event.get("queryStringParameters") or {}
    job_id = params.get("jobId")

    if job_id:
        res = candidates_table.query(
            IndexName="JobScoreIndex",
            KeyConditionExpression=Key("job_id").eq(job_id),
            ScanIndexForward=False,
        )
        items = res.get("Items", [])
    else:
        items = candidates_table.scan().get("Items", [])
        items.sort(key=lambda x: x.get("match_score", 0), reverse=True)

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"candidates": items}, default=str),
    }
