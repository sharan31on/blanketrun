import sys
from pathlib import Path

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1] / "lambda")
)

import handler


def call(method, path, body=None):
    import json

    return handler.lambda_handler({
        "httpMethod": method,
        "path": path,
        "body": json.dumps(body) if body is not None else None,
    }, None)


def setup_function():
    handler.LOCAL_DB["donations"].clear()
    handler.LOCAL_DB["requests"].clear()


def test_health():
    result = call("GET", "/health")
    assert result["statusCode"] == 200


def test_create_donation():
    result = call("POST", "/donations", {
        "name": "Test Donor",
        "item": "Blankets",
        "quantity": 10,
        "location": "Salem",
    })
    assert result["statusCode"] == 201
    assert result["body"].find("AVAILABLE") >= 0


def test_reject_invalid_donation():
    result = call("POST", "/donations", {
        "name": "Test Donor",
        "item": "Blankets",
        "quantity": -5,
        "location": "Salem",
    })
    assert result["statusCode"] == 400


def test_volunteer_claim_and_delivery_progress():
    created = call("POST", "/donations", {
        "name": "Test Donor",
        "item": "Blankets",
        "quantity": 10,
        "location": "Salem",
    })

    import json
    donation_id = json.loads(created["body"])["id"]

    claimed = call("PATCH", f"/donations/{donation_id}", {
        "missionVolunteer": "Test Volunteer",
    })
    assert claimed["statusCode"] == 200

    for status in ["COLLECTED", "IN_TRANSIT", "VERIFIED"]:
        result = call("PATCH", f"/donations/{donation_id}", {
            "status": status,
        })
        assert result["statusCode"] == 200


def test_create_shelter_request():
    result = call("POST", "/requests", {
        "shelterName": "North Shelter",
        "item": "Blankets",
        "quantity": 25,
        "location": "Salem",
        "urgency": "HIGH",
    })
    assert result["statusCode"] == 201


def test_impact_summary():
    call("POST", "/donations", {
        "name": "Test Donor",
        "item": "Blankets",
        "quantity": 20,
        "location": "Salem",
    })

    import json
    result = call("GET", "/impact")
    data = json.loads(result["body"])

    assert data["contributions"] == 1
    assert data["totalUnits"] == 20


def test_missing_donation():
    result = call("PATCH", "/donations/not-found", {
        "status": "COLLECTED",
    })
    assert result["statusCode"] == 404
