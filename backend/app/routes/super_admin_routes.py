from datetime import datetime
from flask import Blueprint, request, jsonify, g
from werkzeug.security import generate_password_hash
from app.extensions import get_db
from app.middleware.auth_middleware import token_required
from app.middleware.role_middleware import roles_required
from app.utils.validators import validate_email, VALID_ROLES
from app.utils.serializers import serialize_doc, serialize_user
from app.services.audit_service import log_audit_event

super_admin_bp = Blueprint("super_admin", __name__, url_prefix="/api/super-admin")

@super_admin_bp.route("/overview", methods=["GET"])
@token_required
@roles_required("SUPER_ADMIN")
def get_super_admin_overview():
    db = get_db()

    total_users = db.users.count_documents({})
    total_residents = db.users.count_documents({"role": "RESIDENT"})
    total_admins = db.users.count_documents({"role": "ADMIN"})
    total_municipal = db.users.count_documents({"role": "MUNICIPAL_AUTHORITY"})

    total_issues = db.issues.count_documents({})
    resolved_issues = db.issues.count_documents({"status": "RESOLVED"})
    pending_issues = db.issues.count_documents({"status": {"$in": ["REPORTED", "PENDING_VERIFICATION", "VERIFIED", "ESCALATED", "ACKNOWLEDGED", "IN_PROGRESS"]}})
    escalated_issues = db.issues.count_documents({"status": "ESCALATED"})

    resolution_rate = round((resolved_issues / total_issues * 100), 1) if total_issues > 0 else 0.0

    # System settings
    settings = db.system_settings.find_one({"name": "general"}) or {
        "duplicate_radius_meters": 50,
        "confirmation_threshold": 10,
        "nearby_radius_meters": 5000,
        "email_alerts_enabled": False
    }

    return jsonify({
        "metrics": {
            "total_users": total_users,
            "total_residents": total_residents,
            "total_admins": total_admins,
            "total_municipal": total_municipal,
            "total_issues": total_issues,
            "resolved_issues": resolved_issues,
            "pending_issues": pending_issues,
            "escalated_issues": escalated_issues,
            "resolution_rate": resolution_rate
        },
        "settings": serialize_doc(settings)
    }), 200

@super_admin_bp.route("/users", methods=["POST"])
@token_required
@roles_required("SUPER_ADMIN")
def create_official_user():
    user = g.current_user
    db = get_db()
    data = request.get_json() or {}

    full_name = (data.get("full_name") or data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    role = (data.get("role") or "").strip().upper()
    password = data.get("password") or "Admin@123"
    department_id = data.get("department_id")
    department_name = data.get("department_name")
    locality = data.get("locality") or "Municipal Headquarters"

    if not full_name:
        return jsonify({"error": "Full name is required"}), 400
    if not validate_email(email):
        return jsonify({"error": "Valid email is required"}), 400
    if role not in ["ADMIN", "MUNICIPAL_AUTHORITY", "SUPER_ADMIN"]:
        return jsonify({"error": "Role must be ADMIN, MUNICIPAL_AUTHORITY, or SUPER_ADMIN"}), 400

    existing = db.users.find_one({"email": email})
    if existing:
        return jsonify({"error": "A user with this email already exists"}), 409

    new_user = {
        "full_name": full_name,
        "email": email,
        "role": role,
        "department_id": department_id,
        "department_name": department_name,
        "locality": locality,
        "is_active": True,
        "password_hash": generate_password_hash(password),
        "created_at": datetime.utcnow(),
        "created_by": str(user.get("_id") or user.get("id"))
    }
    result = db.users.insert_one(new_user)
    new_user["_id"] = str(result.inserted_id)

    log_audit_event(
        user=user,
        action="CREATE_OFFICIAL_USER",
        target_type="USER",
        target_id=new_user["_id"],
        details={"email": email, "role": role, "department": department_name}
    )

    return jsonify({
        "message": f"Official account for {email} ({role}) created successfully.",
        "user": serialize_user(new_user)
    }), 201

@super_admin_bp.route("/users/<user_id>/toggle-status", methods=["PUT"])
@token_required
@roles_required("SUPER_ADMIN")
def toggle_user_status(user_id):
    user = g.current_user
    db = get_db()

    target_user = db.users.find_one({"$or": [{"_id": user_id}, {"id": user_id}]})
    if not target_user:
        return jsonify({"error": "User not found"}), 404

    current_status = target_user.get("is_active", True)
    new_status = not current_status

    db.users.update_one(
        {"$or": [{"_id": user_id}, {"id": user_id}]},
        {"$set": {"is_active": new_status, "updated_at": datetime.utcnow()}}
    )

    log_audit_event(
        user=user,
        action="TOGGLE_USER_STATUS",
        target_type="USER",
        target_id=user_id,
        details={"previous_status": current_status, "new_status": new_status}
    )

    action_label = "activated" if new_status else "deactivated"
    return jsonify({
        "message": f"User account has been {action_label}.",
        "is_active": new_status
    }), 200

@super_admin_bp.route("/settings", methods=["PUT"])
@token_required
@roles_required("SUPER_ADMIN")
def update_system_settings():
    user = g.current_user
    db = get_db()
    data = request.get_json() or {}

    updates = {}
    if "duplicate_radius_meters" in data:
        updates["duplicate_radius_meters"] = int(data["duplicate_radius_meters"])
    if "confirmation_threshold" in data:
        updates["confirmation_threshold"] = int(data["confirmation_threshold"])
    if "nearby_radius_meters" in data:
        updates["nearby_radius_meters"] = int(data["nearby_radius_meters"])
    if "email_alerts_enabled" in data:
        updates["email_alerts_enabled"] = bool(data["email_alerts_enabled"])

    updates["updated_at"] = datetime.utcnow()
    updates["updated_by"] = str(user.get("_id") or user.get("id"))

    db.system_settings.update_one(
        {"name": "general"},
        {"$set": updates},
        upsert=True
    )

    log_audit_event(
        user=user,
        action="UPDATE_SYSTEM_SETTINGS",
        target_type="SETTINGS",
        target_id="general",
        details=updates
    )

    current_settings = db.system_settings.find_one({"name": "general"})
    return jsonify({
        "message": "System settings updated successfully.",
        "settings": serialize_doc(current_settings)
    }), 200
