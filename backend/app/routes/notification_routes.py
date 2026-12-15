from flask import Blueprint, request, jsonify, g
from app.extensions import get_db
from app.middleware.auth_middleware import token_required
from app.utils.serializers import serialize_doc

notification_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")

@notification_bp.route("", methods=["GET"])
@token_required
def get_user_notifications():
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    limit = int(request.args.get("limit", 40))
    notifs = list(db.notifications.find({"user_id": user_id}).sort("created_at", -1).limit(limit))
    unread_count = db.notifications.count_documents({"user_id": user_id, "is_read": False})

    return jsonify({
        "unread_count": unread_count,
        "total": len(notifs),
        "notifications": [serialize_doc(n) for n in notifs]
    }), 200

@notification_bp.route("/<notification_id>/read", methods=["PUT"])
@token_required
def mark_notification_read(notification_id):
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    db.notifications.update_one(
        {"$or": [{"_id": notification_id}, {"id": notification_id}], "user_id": user_id},
        {"$set": {"is_read": True}}
    )

    unread_count = db.notifications.count_documents({"user_id": user_id, "is_read": False})
    return jsonify({
        "message": "Notification marked as read.",
        "unread_count": unread_count
    }), 200

@notification_bp.route("/read-all", methods=["PUT"])
@token_required
def mark_all_read():
    user = g.current_user
    user_id = str(user.get("_id") or user.get("id"))
    db = get_db()

    db.notifications.update_many(
        {"user_id": user_id, "is_read": False},
        {"$set": {"is_read": True}}
    )

    return jsonify({
        "message": "All notifications marked as read.",
        "unread_count": 0
    }), 200
