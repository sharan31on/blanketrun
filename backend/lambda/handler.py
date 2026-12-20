import json
import logging
from decimal import Decimal
import os
import uuid
from pathlib import Path
from datetime import datetime, timezone

import boto3
from boto3.dynamodb.conditions import Attr


# ========================================
# BLANKETRUN BACKEND
# Local development + AWS Lambda
# ========================================

TABLE_NAME = os.environ.get("DYNAMODB_TABLE")

# Local JSON storage is used when no DynamoDB table is configured.
LOCAL_DATA_FILE = Path(__file__).resolve().parents[1] / "local_data.json"

def load_local_db():
    if not LOCAL_DATA_FILE.exists():
        return {"donations": {}, "requests": {}}

    try:
        data = json.loads(LOCAL_DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError) as exc:
        raise RuntimeError(
            f"Cannot load local database: {LOCAL_DATA_FILE}"
        ) from exc

    if not isinstance(data, dict):
        raise RuntimeError("Local database has an invalid format.")

    for key in ("donations", "requests"):
        if not isinstance(data.get(key, {}), dict):
            raise RuntimeError(f"Invalid local database section: {key}")
        data.setdefault(key, {})

    return data

def persist_local_db():
    temporary_file = LOCAL_DATA_FILE.with_suffix(".tmp")
    temporary_file.write_text(
        json.dumps(LOCAL_DB, indent=2),
        encoding="utf-8"
    )
    temporary_file.replace(LOCAL_DATA_FILE)

LOCAL_DB = load_local_db()

FLOW_STAGES = [
    "AVAILABLE",
    "COLLECTED",
    "IN_TRANSIT",
    "VERIFIED",
]


def now():
    return datetime.now(timezone.utc).isoformat()


def json_serializer(value):
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def response(status, data):
    return {
        "statusCode": status,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
        },
        "body": json.dumps(data, default=json_serializer),
    }


def get_body(event):
    try:
        body = event.get("body") or "{}"
        return json.loads(body) if isinstance(body, str) else body
    except (ValueError, TypeError):
        raise ValueError("Invalid JSON request body")


def get_records(record_type):
    if not TABLE_NAME:
        return list(LOCAL_DB[record_type].values())

    table = boto3.resource("dynamodb").Table(TABLE_NAME)
    result = table.scan(
        FilterExpression=Attr("recordType").eq(record_type)
    )
    records = result.get("Items", [])

    while result.get("LastEvaluatedKey"):
        result = table.scan(
            FilterExpression=Attr("recordType").eq(record_type),
            ExclusiveStartKey=result["LastEvaluatedKey"],
        )
        records.extend(result.get("Items", []))

    return records


def save_record(record_type, record):
    if not TABLE_NAME:
        LOCAL_DB[record_type][record["id"]] = record
        persist_local_db()
        return

    table = boto3.resource("dynamodb").Table(TABLE_NAME)
    table.put_item(
        Item={
            **record,
            "pk": f"{record_type.upper()}#{record['id']}",
            "recordType": record_type,
        }
    )


def find_record(record_type, record_id):
    if not TABLE_NAME:
        return LOCAL_DB[record_type].get(record_id)

    table = boto3.resource("dynamodb").Table(TABLE_NAME)
    result = table.get_item(
        Key={"pk": f"{record_type.upper()}#{record_id}"}
    )
    return result.get("Item")


def create_donation(body):
    name = str(body.get("name", "")).strip()
    item = str(body.get("item", "")).strip()
    location = str(body.get("location", "")).strip()
    quantity = body.get("quantity")

    if not name or not item or not location:
        raise ValueError("Name, item and location are required")

    if (
        isinstance(quantity, bool)
        or not isinstance(quantity, int)
        or quantity < 1
        or quantity > 10000
    ):
        raise ValueError("Quantity must be an integer from 1 to 10000")

    created_at = now()

    donation = {
        "id": str(uuid.uuid4()),
        "name": name,
        "item": item,
        "quantity": quantity,
        "location": location,
        "status": "AVAILABLE",
        "createdAt": created_at,
        "history": [
            {
                "status": "AVAILABLE",
                "timestamp": created_at,
            }
        ],
    }

    save_record("donations", donation)
    return donation


def update_donation(donation_id, body):
    donation = find_record("donations", donation_id)

    if not donation:
        return None

    status = body.get("status")

    if status is not None:
        current = donation.get("status", "AVAILABLE")

        if current not in FLOW_STAGES:
            raise ValueError("Invalid current donation status")

        current_index = FLOW_STAGES.index(current)

        if (
            current_index >= len(FLOW_STAGES) - 1
            or status != FLOW_STAGES[current_index + 1]
        ):
            raise ValueError("Donation must advance one stage at a time")

        timestamp = now()

        history = donation.get("history")

        if not isinstance(history, list) or not history:
            history = [
                {
                    "status": current,
                    "timestamp": (
                        donation.get("updatedAt")
                        or donation.get("createdAt")
                        or timestamp
                    ),
                }
            ]

        donation["history"] = history + [
            {
                "status": status,
                "timestamp": timestamp,
            }
        ]

        donation["status"] = status
        donation["updatedAt"] = timestamp

    volunteer = body.get("missionVolunteer")

    if volunteer is not None:
        volunteer = str(volunteer).strip()

        if not volunteer:
            raise ValueError("Volunteer name cannot be empty")

        if donation.get("missionVolunteer"):
            raise ValueError("Mission has already been claimed")

        if donation.get("status", "AVAILABLE") != "AVAILABLE":
            raise ValueError("Only available donations can be claimed")

        donation["missionVolunteer"] = volunteer
        donation["missionClaimedAt"] = now()

    if status is None and volunteer is None:
        raise ValueError("No valid update provided")

    save_record("donations", donation)
    return donation


def create_request(body):
    shelter = str(body.get("shelterName", "")).strip()
    item = str(body.get("item", "")).strip()
    location = str(body.get("location", "")).strip()
    quantity = body.get("quantity")
    urgency = str(body.get("urgency", "NORMAL")).upper()

    if not shelter or not item or not location:
        raise ValueError("Shelter name, item and location are required")

    if (
        isinstance(quantity, bool)
        or not isinstance(quantity, int)
        or quantity < 1
        or quantity > 10000
    ):
        raise ValueError("Quantity must be an integer from 1 to 10000")

    if urgency not in {"LOW", "NORMAL", "HIGH", "CRITICAL"}:
        raise ValueError("Invalid urgency level")

    request = {
        "id": str(uuid.uuid4()),
        "shelterName": shelter,
        "item": item,
        "quantity": quantity,
        "location": location,
        "urgency": urgency,
        "status": "OPEN",
        "createdAt": now(),
    }

    save_record("requests", request)
    return request



def update_request(request_id, body):
    request = find_record("requests", request_id)

    if not request:
        return None

    status = str(body.get("status", "")).upper().strip()
    allowed_statuses = {"OPEN", "VERIFIED", "FULFILLED", "REJECTED"}

    if status not in allowed_statuses:
        raise ValueError("Invalid request status")

    request["status"] = status
    request["updatedAt"] = now()

    save_record("requests", request)
    return request


def lambda_handler(event, context):
    try:
        method = event.get("httpMethod")

        if not method:
            method = event.get("requestContext", {}).get(
                "http", {}
            ).get("method", "GET")

        path = event.get("path") or event.get(
            "rawPath", "/"
        )

        if method == "OPTIONS":
            return response(200, {"message": "CORS ready"})

        if method == "GET" and path == "/health":
            return response(200, {
                "status": "healthy",
                "storage": "dynamodb" if TABLE_NAME else "local",
                "service": "BlanketRun API",
            })

        if method == "GET" and path == "/donations":
            return response(200, {"donations": get_records("donations")})

        if method == "POST" and path == "/donations":
            donation = create_donation(get_body(event))
            return response(201, donation)

        if method == "PATCH" and path.startswith("/donations/"):
            donation_id = path.rsplit("/", 1)[-1]
            donation = update_donation(
                donation_id, get_body(event)
            )

            if not donation:
                return response(404, {"error": "Donation not found"})

            return response(200, donation)

        if method == "GET" and path == "/requests":
            return response(200, {"requests": get_records("requests")})

        if method == "POST" and path == "/requests":
            request = create_request(get_body(event))
            return response(201, request)

        if method == "PATCH" and path.startswith("/requests/"):
            request_id = path.rsplit("/", 1)[-1]
            request = update_request(request_id, get_body(event))

            if not request:
                return response(404, {"error": "Request not found"})

            return response(200, request)

        if method == "GET" and path == "/impact":
            donations = get_records("donations")
            return response(200, {
                "contributions": len(donations),
                "totalUnits": sum(
                    int(d.get("quantity", 0)) for d in donations
                ),
                "verifiedContributions": sum(
                    1 for d in donations
                    if d.get("status") == "VERIFIED"
                ),
                "volunteers": len({
                    d.get("missionVolunteer")
                    for d in donations
                    if d.get("missionVolunteer")
                }),
            })

        return response(404, {"error": "Route not found"})

    except ValueError as error:
        return response(400, {"error": str(error)})

    except Exception:
        logging.exception("BlanketRun API request failed")
        # Keep internal details out of API responses.
        return response(500, {"error": "Internal server error"})


# AWS Lambda entry point
handler = lambda_handler
