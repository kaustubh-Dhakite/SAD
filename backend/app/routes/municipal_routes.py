from datetime import datetime
from flask import Blueprint, request, jsonify, g
from app.extensions import get_db
from app.middleware.auth_middleware import token_required
from app.middleware.role_middleware import roles_required
from app.utils.serializers import serialize_doc
from app.services.image_service import save_multiple_images
from app.services.notification_service import create_notification, notify_all_admins
from app.services.audit_service import log_audit_event

municipal_bp = Blueprint("municipal", __name__, url_prefix="/api/municipal")

@municipal_bp.route("/dashboard", methods=["GET"])
@token_required
@roles_required("MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN")
def get_municipal_dashboard():
    user = g.current_user
    db = get_db()
    dept_id = user.get("department_id")

    query = {"status": {"$in": ["ESCALATED", "ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED"]}}
    if dept_id and user.get("role") == "MUNICIPAL_AUTHORITY":
        query["$or"] = [
            {"assigned_department_id": dept_id},
            {"assigned_department_id": {"$exists": False}},
            {"status": {"$in": ["ESCALATED", "ACKNOWLEDGED", "IN_PROGRESS"]}}
        ]

    total_assigned = db.issues.count_documents(query)
    new_escalations = db.issues.count_documents({"status": "ESCALATED"})
    acknowledged = db.issues.count_documents({"status": "ACKNOWLEDGED"})
    in_progress = db.issues.count_documents({"status": "IN_PROGRESS"})
    resolved = db.issues.count_documents({"status": "RESOLVED"})

    # Check for overdue complaints (in progress > 7 days or past target_date)
    overdue_count = 0
    in_progress_issues = list(db.issues.find({"status": "IN_PROGRESS"}))
    now = datetime.utcnow()
    for item in in_progress_issues:
        target = item.get("target_completion_date")
        if target:
            try:
                target_dt = datetime.fromisoformat(target) if isinstance(target, str) else target
                if target_dt < now:
                    overdue_count += 1
            except Exception:
                pass

    recent_assigned = list(db.issues.find(query).sort("updated_at", -1).limit(5))

    return jsonify({
        "metrics": {
            "total_assigned": total_assigned,
            "new_escalations": new_escalations,
            "acknowledged": acknowledged,
            "in_progress": in_progress,
            "resolved": resolved,
            "overdue": overdue_count
        },
        "recent_complaints": [serialize_doc(i) for i in recent_assigned]
    }), 200

@municipal_bp.route("/complaints", methods=["GET"])
@token_required
@roles_required("MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN")
def get_municipal_complaints():
    db = get_db()
    status = request.args.get("status")
    priority = request.args.get("priority")
    search = request.args.get("search")

    query = {"status": {"$in": ["ESCALATED", "ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED"]}}
    if status and status.upper() != "ALL":
        query["status"] = status.upper()
    if priority and priority.upper() != "ALL":
        query["priority"] = priority.upper()
    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"issue_id": {"$regex": term, "$options": "i"}},
            {"title": {"$regex": term, "$options": "i"}},
            {"location.address": {"$regex": term, "$options": "i"}}
        ]

    complaints = list(db.issues.find(query).sort("updated_at", -1))
    return jsonify({
        "count": len(complaints),
        "complaints": [serialize_doc(c) for c in complaints]
    }), 200

@municipal_bp.route("/complaints/<issue_id>/acknowledge", methods=["PUT"])
@token_required
@roles_required("MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN")
def acknowledge_complaint(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    remarks = (data.get("remarks") or "Complaint acknowledged by municipal authority.").strip()

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    now = datetime.utcnow()
    real_issue_id = issue.get("issue_id")

    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "ACKNOWLEDGED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Municipal Officer",
        "updated_by_role": "MUNICIPAL_AUTHORITY",
        "timestamp": now,
        "remarks": remarks
    }

    db.issues.update_one(
        {"issue_id": real_issue_id},
        {
            "$set": {
                "status": "ACKNOWLEDGED",
                "acknowledged_by": user_id,
                "acknowledged_by_name": user.get("full_name", "Municipal Officer"),
                "acknowledged_at": now,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    log_audit_event(
        user=user,
        action="ACKNOWLEDGE_COMPLAINT",
        target_type="ISSUE",
        target_id=real_issue_id,
        details={"remarks": remarks}
    )

    if issue.get("reporter_id"):
        create_notification(
            user_id=issue["reporter_id"],
            title="Complaint Acknowledged",
            message=f"Municipal authorities have acknowledged your complaint {real_issue_id} and queued it for action.",
            issue_id=real_issue_id,
            notification_type="STATUS_ACKNOWLEDGED"
        )

    updated = db.issues.find_one({"issue_id": real_issue_id})
    return jsonify({
        "message": f"Complaint {real_issue_id} acknowledged successfully.",
        "issue": serialize_doc(updated)
    }), 200

@municipal_bp.route("/complaints/<issue_id>/assign", methods=["PUT"])
@token_required
@roles_required("MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN")
def assign_staff_or_contractor(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    assigned_to = (data.get("assigned_to") or "").strip()
    contractor_name = (data.get("contractor_name") or "").strip()
    target_date = data.get("target_completion_date")
    remarks = (data.get("remarks") or "").strip()

    if not assigned_to and not contractor_name:
        return jsonify({"error": "Please specify an assigned officer or contractor."}), 400

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    now = datetime.utcnow()
    real_issue_id = issue.get("issue_id")

    assignee = contractor_name or assigned_to
    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "IN_PROGRESS",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Municipal Officer",
        "updated_by_role": "MUNICIPAL_AUTHORITY",
        "timestamp": now,
        "remarks": f"Assigned to {assignee}. Target date: {target_date or 'TBD'}. {remarks}"
    }

    db.issues.update_one(
        {"issue_id": real_issue_id},
        {
            "$set": {
                "status": "IN_PROGRESS",
                "assigned_officer_or_contractor": assignee,
                "target_completion_date": target_date,
                "work_started_at": now,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    log_audit_event(
        user=user,
        action="ASSIGN_STAFF",
        target_type="ISSUE",
        target_id=real_issue_id,
        details={"assignee": assignee, "target_date": target_date}
    )

    if issue.get("reporter_id"):
        create_notification(
            user_id=issue["reporter_id"],
            title="Work In Progress",
            message=f"Repairs have commenced for {real_issue_id}. Assigned team: {assignee}.",
            issue_id=real_issue_id,
            notification_type="STATUS_IN_PROGRESS"
        )

    updated = db.issues.find_one({"issue_id": real_issue_id})
    return jsonify({
        "message": f"Complaint {real_issue_id} assigned and moved to IN_PROGRESS.",
        "issue": serialize_doc(updated)
    }), 200

@municipal_bp.route("/complaints/<issue_id>/progress", methods=["PUT"])
@token_required
@roles_required("MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN")
def update_progress(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    progress_notes = (data.get("progress_notes") or data.get("remarks") or "").strip()

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    now = datetime.utcnow()
    real_issue_id = issue.get("issue_id")

    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "IN_PROGRESS",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Municipal Officer",
        "updated_by_role": "MUNICIPAL_AUTHORITY",
        "timestamp": now,
        "remarks": f"Progress update: {progress_notes}"
    }

    db.issues.update_one(
        {"issue_id": real_issue_id},
        {
            "$set": {
                "status": "IN_PROGRESS",
                "latest_progress_notes": progress_notes,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    updated = db.issues.find_one({"issue_id": real_issue_id})
    return jsonify({
        "message": "Progress update recorded.",
        "issue": serialize_doc(updated)
    }), 200

@municipal_bp.route("/complaints/<issue_id>/resolve", methods=["PUT"])
@token_required
@roles_required("MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN")
def resolve_complaint(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    # Supports multipart/form-data or json
    if request.content_type and "multipart/form-data" in request.content_type:
        form = request.form
        files = request.files.getlist("resolution_images")
    else:
        form = request.get_json() or {}
        files = []

    resolution_remarks = (form.get("resolution_remarks") or form.get("remarks") or "").strip()
    if not resolution_remarks:
        return jsonify({"error": "Resolution remarks and description of work completed are required."}), 400

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    # Save resolution evidence photos
    resolution_image_urls = []
    if files:
        try:
            resolution_image_urls = save_multiple_images(files, subfolder="resolutions", max_count=3)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    now = datetime.utcnow()
    real_issue_id = issue.get("issue_id")

    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "RESOLVED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Municipal Officer",
        "updated_by_role": "MUNICIPAL_AUTHORITY",
        "timestamp": now,
        "remarks": f"Resolved: {resolution_remarks}"
    }

    db.issues.update_one(
        {"issue_id": real_issue_id},
        {
            "$set": {
                "status": "RESOLVED",
                "resolved_at": now,
                "resolved_by": user_id,
                "resolved_by_name": user.get("full_name", "Municipal Officer"),
                "resolution_remarks": resolution_remarks,
                "resolution_images": resolution_image_urls,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    log_audit_event(
        user=user,
        action="RESOLVE_COMPLAINT",
        target_type="ISSUE",
        target_id=real_issue_id,
        details={
            "remarks": resolution_remarks,
            "images_count": len(resolution_image_urls)
        }
    )

    # Notify original reporter
    if issue.get("reporter_id"):
        create_notification(
            user_id=issue["reporter_id"],
            title="Issue Resolved! 🎉",
            message=f"Great news! Your issue {real_issue_id} ('{issue.get('title')}') has been resolved. Evidence photos have been uploaded for your review.",
            issue_id=real_issue_id,
            notification_type="STATUS_RESOLVED"
        )

    # Notify all confirming residents
    for conf_user_id in issue.get("confirmed_by_users", []):
        create_notification(
            user_id=conf_user_id,
            title="Confirmed Issue Resolved! 🎉",
            message=f"The issue {real_issue_id} you confirmed has been resolved by municipal authorities.",
            issue_id=real_issue_id,
            notification_type="STATUS_RESOLVED"
        )

    # Notify admin
    notify_all_admins(
        title="Issue Resolved by Municipal Department",
        message=f"{user.get('full_name')} marked {real_issue_id} as RESOLVED.",
        issue_id=real_issue_id,
        notification_type="ISSUE_RESOLVED"
    )

    updated = db.issues.find_one({"issue_id": real_issue_id})
    return jsonify({
        "message": f"Issue {real_issue_id} marked as RESOLVED successfully! Resolution evidence uploaded.",
        "issue": serialize_doc(updated)
    }), 200
