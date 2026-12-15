from datetime import datetime
import random
from flask import Blueprint, request, jsonify, g
from app.extensions import get_db
from app.utils.validators import validate_coordinates, validate_category, VALID_CATEGORIES
from app.utils.serializers import serialize_doc
from app.services.gps_service import reverse_geocode, calculate_haversine_distance, create_geojson_point
from app.services.duplicate_detection import check_for_duplicate_issue
from app.services.image_service import save_multiple_images
from app.services.notification_service import create_notification, notify_all_admins
from app.middleware.auth_middleware import token_required

issue_bp = Blueprint("issues", __name__, url_prefix="/api/issues")

def generate_issue_id(db):
    """Generates unique STF-2026-XXXX format ID"""
    year = datetime.utcnow().year
    count = db.issues.count_documents({}) + 1
    # Ensure uniqueness
    for _ in range(50):
        candidate_id = f"STF-{year}-{count:04d}"
        if not db.issues.find_one({"issue_id": candidate_id}):
            return candidate_id
        count += 1
    return f"STF-{year}-{random.randint(1000, 9999)}"

@issue_bp.route("/check-duplicate", methods=["POST"])
def check_duplicate():
    data = request.get_json() or {}
    lat = data.get("latitude")
    lng = data.get("longitude")
    category = data.get("category")

    valid_lat, valid_lng = validate_coordinates(lat, lng)
    if valid_lat is None or valid_lng is None:
        return jsonify({"error": "Invalid or missing GPS coordinates"}), 400
    if not validate_category(category):
        return jsonify({"error": "Invalid or missing issue category"}), 400

    result = check_for_duplicate_issue(valid_lat, valid_lng, category)
    return jsonify(result), 200

@issue_bp.route("", methods=["POST"])
@token_required
def report_issue():
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    # Supports both multipart/form-data and json
    if request.content_type and "multipart/form-data" in request.content_type:
        form = request.form
        files = request.files.getlist("images")
    else:
        form = request.get_json() or {}
        files = []

    title = (form.get("title") or "").strip()
    description = (form.get("description") or "").strip()
    category = (form.get("category") or "").strip().upper()
    lat = form.get("latitude")
    lng = form.get("longitude")
    address = (form.get("address") or "").strip()
    locality = (form.get("locality") or user.get("locality") or "").strip()
    priority = (form.get("priority") or "MEDIUM").strip().upper()
    force_submit = form.get("force_submit") in [True, "true", "True", "1"]

    # Validations
    if not title:
        return jsonify({"error": "Issue title is required"}), 400
    if not description:
        return jsonify({"error": "Detailed issue description is required"}), 400
    if not validate_category(category):
        return jsonify({"error": f"Invalid category. Must be one of: {', '.join(VALID_CATEGORIES)}"}), 400

    valid_lat, valid_lng = validate_coordinates(lat, lng)
    if valid_lat is None or valid_lng is None:
        return jsonify({"error": "Compulsory GPS location is missing or invalid. Please allow device GPS or select location on map."}), 400

    # Duplicate check if not force submitted
    if not force_submit:
        dup_check = check_for_duplicate_issue(valid_lat, valid_lng, category)
        if dup_check["duplicate_found"]:
            return jsonify({
                "duplicate_warning": True,
                "message": dup_check["message"],
                "existing_issue": dup_check["existing_issue"],
                "distance_meters": dup_check["distance_meters"]
            }), 409

    # Handle image uploads (max 3)
    image_urls = []
    if files:
        try:
            image_urls = save_multiple_images(files, subfolder="issues", max_count=3)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    # Reverse geocode if address not provided
    if not address or address.startswith("Coordinates:"):
        address = reverse_geocode(valid_lat, valid_lng)

    issue_id = generate_issue_id(db)
    now = datetime.utcnow()

    initial_history_record = {
        "previous_status": None,
        "new_status": "REPORTED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Resident",
        "updated_by_role": "RESIDENT",
        "timestamp": now,
        "remarks": "Issue reported by resident."
    }

    issue_doc = {
        "issue_id": issue_id,
        "title": title,
        "description": description,
        "category": category,
        "reporter_id": user_id,
        "reporter_name": user.get("full_name", "Resident"),
        "locality": locality or "Central District",
        "images": image_urls,
        "location": {
            "type": "Point",
            "coordinates": [valid_lng, valid_lat],
            "address": address
        },
        "confirmation_count": 0,
        "confirmed_by_users": [],
        "status": "REPORTED",
        "priority": priority if priority in ["LOW", "MEDIUM", "HIGH", "URGENT"] else "MEDIUM",
        "status_history": [initial_history_record],
        "created_at": now,
        "updated_at": now
    }

    result = db.issues.insert_one(issue_doc)
    issue_doc["_id"] = str(result.inserted_id)

    # In-app notification to the reporter
    create_notification(
        user_id=user_id,
        title="Issue Submitted Successfully",
        message=f"Your issue '{title}' has been registered as {issue_id}. Our team will review it shortly.",
        issue_id=issue_id,
        notification_type="ISSUE_SUBMITTED"
    )

    # Notify admins about the new submission
    notify_all_admins(
        title="New Issue Reported",
        message=f"New report {issue_id}: '{title}' in {locality} awaits verification.",
        issue_id=issue_id,
        notification_type="NEW_REPORT"
    )

    return jsonify({
        "message": "Issue submitted successfully! Thank you for helping improve our city.",
        "issue": serialize_doc(issue_doc)
    }), 201

@issue_bp.route("", methods=["GET"])
def get_issues():
    db = get_db()
    category = request.args.get("category")
    status = request.args.get("status")
    locality = request.args.get("locality")
    search = request.args.get("search")
    limit = int(request.args.get("limit", 50))
    skip = int(request.args.get("skip", 0))

    query = {}
    if category and category.upper() != "ALL":
        query["category"] = category.upper()
    if status and status.upper() != "ALL":
        query["status"] = status.upper()
    if locality and locality.strip():
        query["locality"] = {"$regex": locality.strip(), "$options": "i"}
    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"issue_id": {"$regex": term, "$options": "i"}},
            {"title": {"$regex": term, "$options": "i"}},
            {"description": {"$regex": term, "$options": "i"}},
            {"location.address": {"$regex": term, "$options": "i"}}
        ]

    total_count = db.issues.count_documents(query)
    issues_cursor = db.issues.find(query).sort("created_at", -1).skip(skip).limit(limit)
    issues = [serialize_doc(doc) for doc in issues_cursor]

    # Privacy filter: do not expose reporter personal contact details in public list
    for item in issues:
        item.pop("reporter_phone", None)
        item.pop("reporter_email", None)

    return jsonify({
        "total": total_count,
        "count": len(issues),
        "issues": issues
    }), 200

@issue_bp.route("/nearby", methods=["GET"])
def get_nearby_issues():
    lat = request.args.get("latitude") or request.args.get("lat")
    lng = request.args.get("longitude") or request.args.get("lng")
    radius_meters = float(request.args.get("radius", 5000))

    valid_lat, valid_lng = validate_coordinates(lat, lng)
    if valid_lat is None or valid_lng is None:
        return jsonify({"error": "Valid latitude and longitude are required for nearby discovery"}), 400

    db = get_db()
    all_issues = list(db.issues.find({}))
    nearby_list = []

    for issue in all_issues:
        coords = issue.get("location", {}).get("coordinates", [])
        if len(coords) >= 2:
            issue_lng, issue_lat = coords[0], coords[1]
            dist = calculate_haversine_distance(valid_lat, valid_lng, issue_lat, issue_lng)
            if dist <= radius_meters:
                serialized = serialize_doc(issue)
                serialized["distance_meters"] = round(dist, 1)
                # Privacy filter
                serialized.pop("reporter_phone", None)
                serialized.pop("reporter_email", None)
                nearby_list.append(serialized)

    nearby_list.sort(key=lambda x: x["distance_meters"])

    return jsonify({
        "radius_meters": radius_meters,
        "count": len(nearby_list),
        "issues": nearby_list
    }), 200

@issue_bp.route("/my-reports", methods=["GET"])
@token_required
def get_my_reports():
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    reports = list(db.issues.find({"reporter_id": user_id}).sort("created_at", -1))
    return jsonify({
        "count": len(reports),
        "issues": [serialize_doc(doc) for doc in reports]
    }), 200

@issue_bp.route("/<issue_id>", methods=["GET"])
def get_issue_detail(issue_id):
    db = get_db()
    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": f"Issue '{issue_id}' not found"}), 404

    serialized = serialize_doc(issue)
    # Reporter privacy
    serialized.pop("reporter_phone", None)
    serialized.pop("reporter_email", None)

    return jsonify({"issue": serialized}), 200

@issue_bp.route("/<issue_id>/reopen", methods=["POST"])
@token_required
def request_reopen(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    reason = (data.get("reason") or "").strip()
    if not reason:
        return jsonify({"error": "Please provide a reason explaining why this issue should be reopened"}), 400

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    if issue.get("status") != "RESOLVED":
        return jsonify({"error": "Only resolved issues can be requested for reopening"}), 400

    now = datetime.utcnow()
    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "REOPENED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Resident",
        "updated_by_role": "RESIDENT",
        "timestamp": now,
        "remarks": f"Reopen requested: {reason}"
    }

    db.issues.update_one(
        {"$or": [{"issue_id": issue_id}, {"_id": issue_id}]},
        {
            "$set": {
                "status": "REOPENED",
                "reopened_reason": reason,
                "reopened_at": now,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    # Notify admins
    notify_all_admins(
        title="Issue Reopening Requested",
        message=f"Resident requested reopening of {issue.get('issue_id')}: {reason}",
        issue_id=issue.get("issue_id"),
        notification_type="REOPEN_REQUEST"
    )

    create_notification(
        user_id=user_id,
        title="Reopening Request Submitted",
        message=f"Your request to reopen issue {issue.get('issue_id')} has been submitted for administrative review.",
        issue_id=issue.get("issue_id"),
        notification_type="REOPEN_SUBMITTED"
    )

    updated = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    return jsonify({
        "message": "Reopening request registered successfully",
        "issue": serialize_doc(updated)
    }), 200
