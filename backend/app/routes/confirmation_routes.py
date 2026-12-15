from datetime import datetime
from flask import Blueprint, request, jsonify, g
from app.extensions import get_db
from app.config import Config
from app.middleware.auth_middleware import token_required
from app.services.notification_service import create_notification, notify_all_admins
from app.utils.serializers import serialize_doc

confirmation_bp = Blueprint("confirmations", __name__, url_prefix="/api/issues")

@confirmation_bp.route("/<issue_id>/confirm", methods=["POST"])
@token_required
def confirm_issue(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    real_issue_id = issue.get("issue_id")

    # Check if resident has already confirmed
    existing_conf = db.confirmations.find_one({
        "resident_id": user_id,
        "issue_id": real_issue_id
    })
    if existing_conf:
        return jsonify({
            "already_confirmed": True,
            "message": "You have already confirmed this issue.",
            "confirmation_count": issue.get("confirmation_count", 0)
        }), 400

    now = datetime.utcnow()
    # Insert confirmation record
    db.confirmations.insert_one({
        "resident_id": user_id,
        "resident_name": user.get("full_name", "Resident"),
        "issue_id": real_issue_id,
        "confirmed_at": now
    })

    # Increment confirmation count on the issue
    db.issues.update_one(
        {"issue_id": real_issue_id},
        {
            "$inc": {"confirmation_count": 1},
            "$push": {"confirmed_by_users": user_id},
            "$set": {"updated_at": now}
        }
    )

    updated_issue = db.issues.find_one({"issue_id": real_issue_id})
    new_count = updated_issue.get("confirmation_count", 1)

    # Check confirmation threshold
    threshold = Config.DEFAULT_CONFIRMATION_THRESHOLD
    if new_count >= threshold and not updated_issue.get("threshold_alert_sent"):
        db.issues.update_one(
            {"issue_id": real_issue_id},
            {"$set": {"threshold_alert_sent": True}}
        )
        notify_all_admins(
            title="Escalation Threshold Reached!",
            message=f"Issue {real_issue_id} ('{updated_issue.get('title')}') has reached {new_count} crowd confirmations! Priority escalation recommended.",
            issue_id=real_issue_id,
            notification_type="THRESHOLD_ALERT"
        )

    # Notify reporter
    reporter_id = updated_issue.get("reporter_id")
    if reporter_id and reporter_id != user_id:
        create_notification(
            user_id=reporter_id,
            title="New Crowd Confirmation",
            message=f"Another resident confirmed your issue '{updated_issue.get('title')}'. Total confirmations: {new_count}.",
            issue_id=real_issue_id,
            notification_type="ISSUE_CONFIRMED"
        )

    return jsonify({
        "message": f"Issue confirmed! {new_count} resident(s) have confirmed this problem.",
        "confirmation_count": new_count,
        "confirmed": True
    }), 200

@confirmation_bp.route("/<issue_id>/confirm", methods=["DELETE"])
@token_required
def unconfirm_issue(issue_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    issue = db.issues.find_one({"$or": [{"issue_id": issue_id}, {"_id": issue_id}]})
    if not issue:
        return jsonify({"error": "Issue not found"}), 404

    real_issue_id = issue.get("issue_id")

    del_res = db.confirmations.delete_one({
        "resident_id": user_id,
        "issue_id": real_issue_id
    })

    if getattr(del_res, "deleted_count", 0) > 0:
        db.issues.update_one(
            {"issue_id": real_issue_id},
            {
                "$inc": {"confirmation_count": -1},
                "$pull": {"confirmed_by_users": user_id},
                "$set": {"updated_at": datetime.utcnow()}
            }
        )

    updated_issue = db.issues.find_one({"issue_id": real_issue_id})
    return jsonify({
        "message": "Confirmation removed",
        "confirmation_count": max(0, updated_issue.get("confirmation_count", 0)),
        "confirmed": False
    }), 200

@confirmation_bp.route("/my-confirmations", methods=["GET"])
@token_required
def get_my_confirmations():
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    confs = list(db.confirmations.find({"resident_id": user_id}))
    issue_ids = [c["issue_id"] for c in confs]

    issues = list(db.issues.find({"issue_id": {"$in": issue_ids}}))
    return jsonify({
        "count": len(issues),
        "issues": [serialize_doc(i) for i in issues]
    }), 200
