from datetime import datetime
from flask import Blueprint, request, jsonify, g
from app.extensions import get_db
from app.middleware.auth_middleware import token_required
from app.middleware.role_middleware import roles_required
from app.utils.serializers import serialize_doc, serialize_user
from app.services.notification_service import create_notification, notify_department_officers
from app.services.audit_service import log_audit_event

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

@admin_bp.route("/dashboard", methods=["GET"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def get_admin_dashboard():
    db = get_db()

    total_users = db.users.count_documents({})
    total_issues = db.issues.count_documents({})
    pending_verification = db.issues.count_documents({"status": {"$in": ["REPORTED", "PENDING_VERIFICATION"]}})
    verified = db.issues.count_documents({"status": "VERIFIED"})
    escalated = db.issues.count_documents({"status": "ESCALATED"})
    in_progress = db.issues.count_documents({"status": "IN_PROGRESS"})
    resolved = db.issues.count_documents({"status": "RESOLVED"})
    rejected = db.issues.count_documents({"status": "REJECTED"})

    # Categories breakdown
    all_issues = list(db.issues.find({}))
    categories_count = {}
    localities_count = {}
    for issue in all_issues:
        cat = issue.get("category", "OTHER")
        categories_count[cat] = categories_count.get(cat, 0) + 1
        loc = issue.get("locality", "Unknown")
        localities_count[loc] = localities_count.get(loc, 0) + 1

    # Recent activity
    recent_issues = list(db.issues.find({}).sort("created_at", -1).limit(5))
    recent_audits = list(db.audit_logs.find({}).sort("timestamp", -1).limit(5))

    return jsonify({
        "metrics": {
            "total_users": total_users,
            "total_issues": total_issues,
            "pending_verification": pending_verification,
            "verified": verified,
            "escalated": escalated,
            "in_progress": in_progress,
            "resolved": resolved,
            "rejected": rejected
        },
        "categories_breakdown": categories_count,
        "localities_breakdown": localities_count,
        "recent_issues": [serialize_doc(i) for i in recent_issues],
        "recent_activity": [serialize_doc(a) for a in recent_audits]
    }), 200

@admin_bp.route("/issues", methods=["GET"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def get_admin_issues():
    db = get_db()
    status = request.args.get("status")
    category = request.args.get("category")
    locality = request.args.get("locality")
    search = request.args.get("search")

    query = {}
    if status and status.upper() != "ALL":
        query["status"] = status.upper()
    if category and category.upper() != "ALL":
        query["category"] = category.upper()
    if locality and locality.strip():
        query["locality"] = {"$regex": locality.strip(), "$options": "i"}
    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"issue_id": {"$regex": term, "$options": "i"}},
            {"title": {"$regex": term, "$options": "i"}},
            {"location.address": {"$regex": term, "$options": "i"}}
        ]

    issues = list(db.issues.find(query).sort("created_at", -1))
    return jsonify({
        "count": len(issues),
        "issues": [serialize_doc(doc) for doc in issues]
    }), 200

@admin_bp.route("/issues/<issue_id>/verify", methods=["PUT"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def verify_issue(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    remarks = (data.get("remarks") or "Issue inspected and verified by administration.").strip()

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    now = datetime.utcnow()
    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "VERIFIED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Administrator",
        "updated_by_role": user.get("role"),
        "timestamp": now,
        "remarks": remarks
    }

    db.issues.update_one(
        {"issue_id": issue.get("issue_id")},
        {
            "$set": {
                "status": "VERIFIED",
                "verified_by": user_id,
                "verified_at": now,
                "admin_remarks": remarks,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    log_audit_event(
        user=user,
        action="VERIFY_ISSUE",
        target_type="ISSUE",
        target_id=issue.get("issue_id"),
        details={"remarks": remarks}
    )

    # Notify reporter
    if issue.get("reporter_id"):
        create_notification(
            user_id=issue["reporter_id"],
            title="Issue Verified!",
            message=f"Your reported issue {issue.get('issue_id')} has been officially verified by administrators.",
            issue_id=issue.get("issue_id"),
            notification_type="STATUS_VERIFIED"
        )

    updated = db.issues.find_one({"issue_id": issue.get("issue_id")})
    return jsonify({
        "message": f"Issue {issue.get('issue_id')} successfully verified.",
        "issue": serialize_doc(updated)
    }), 200

@admin_bp.route("/issues/<issue_id>/reject", methods=["PUT"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def reject_issue(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    reason = (data.get("reason") or data.get("remarks") or "").strip()
    if not reason:
        return jsonify({"error": "A rejection reason is strictly required."}), 400

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    now = datetime.utcnow()
    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "REJECTED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Administrator",
        "updated_by_role": user.get("role"),
        "timestamp": now,
        "remarks": f"Rejected: {reason}"
    }

    db.issues.update_one(
        {"issue_id": issue.get("issue_id")},
        {
            "$set": {
                "status": "REJECTED",
                "rejected_by": user_id,
                "rejected_at": now,
                "rejection_reason": reason,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    log_audit_event(
        user=user,
        action="REJECT_ISSUE",
        target_type="ISSUE",
        target_id=issue.get("issue_id"),
        details={"reason": reason}
    )

    if issue.get("reporter_id"):
        create_notification(
            user_id=issue["reporter_id"],
            title="Issue Report Update",
            message=f"Your issue {issue.get('issue_id')} was not approved: {reason}",
            issue_id=issue.get("issue_id"),
            notification_type="STATUS_REJECTED"
        )

    updated = db.issues.find_one({"issue_id": issue.get("issue_id")})
    return jsonify({
        "message": f"Issue {issue.get('issue_id')} rejected.",
        "issue": serialize_doc(updated)
    }), 200

@admin_bp.route("/issues/<issue_id>/escalate", methods=["POST"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def escalate_issue(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    data = request.get_json() or {}
    department_id = data.get("department_id")
    department_name = (data.get("department_name") or "Public Works Department").strip()
    priority = (data.get("priority") or "HIGH").strip().upper()
    admin_notes = (data.get("admin_notes") or data.get("remarks") or "Escalated for immediate municipal action.").strip()

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    now = datetime.utcnow()
    real_issue_id = issue.get("issue_id")

    # Create escalation document
    escalation_doc = {
        "issue_id": real_issue_id,
        "escalated_by": user_id,
        "department_id": department_id,
        "department_name": department_name,
        "priority": priority,
        "notes": admin_notes,
        "created_at": now
    }
    db.escalations.insert_one(escalation_doc)

    new_history = {
        "previous_status": issue.get("status"),
        "new_status": "ESCALATED",
        "updated_by": user_id,
        "updated_by_name": user.get("full_name") or "Administrator",
        "updated_by_role": user.get("role"),
        "timestamp": now,
        "remarks": f"Escalated to {department_name} ({priority} Priority). Notes: {admin_notes}"
    }

    db.issues.update_one(
        {"issue_id": real_issue_id},
        {
            "$set": {
                "status": "ESCALATED",
                "assigned_department_id": department_id,
                "assigned_department_name": department_name,
                "priority": priority,
                "escalated_at": now,
                "escalation_notes": admin_notes,
                "updated_at": now
            },
            "$push": {"status_history": new_history}
        }
    )

    log_audit_event(
        user=user,
        action="ESCALATE_ISSUE",
        target_type="ISSUE",
        target_id=real_issue_id,
        details={
            "department": department_name,
            "priority": priority,
            "notes": admin_notes
        }
    )

    # Notify municipal department officers
    notify_department_officers(
        department_id=department_id,
        title="New Complaint Escalated",
        message=f"Issue {real_issue_id} ('{issue.get('title')}') has been escalated to {department_name}. Priority: {priority}.",
        issue_id=real_issue_id
    )

    # Notify reporter
    if issue.get("reporter_id"):
        create_notification(
            user_id=issue["reporter_id"],
            title="Issue Escalated to Municipal Corporation",
            message=f"Your issue {real_issue_id} has been escalated to {department_name} for repair.",
            issue_id=real_issue_id,
            notification_type="STATUS_ESCALATED"
        )

    updated = db.issues.find_one({"issue_id": real_issue_id})
    return jsonify({
        "message": f"Issue {real_issue_id} successfully escalated to {department_name}.",
        "issue": serialize_doc(updated)
    }), 200

@admin_bp.route("/users", methods=["GET"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def get_all_users():
    db = get_db()
    role = request.args.get("role")
    query = {}
    if role and role.upper() != "ALL":
        query["role"] = role.upper()

    users = list(db.users.find(query).sort("created_at", -1))
    return jsonify({
        "count": len(users),
        "users": [serialize_user(u) for u in users]
    }), 200

@admin_bp.route("/audit-logs", methods=["GET"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def get_audit_logs():
    db = get_db()
    limit = int(request.args.get("limit", 50))
    logs = list(db.audit_logs.find({}).sort("timestamp", -1).limit(limit))
    return jsonify({
        "count": len(logs),
        "audit_logs": [serialize_doc(l) for l in logs]
    }), 200
