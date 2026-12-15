from datetime import datetime, timedelta
import jwt
from flask import Blueprint, request, jsonify, g
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import get_db
from app.config import Config
from app.utils.validators import validate_email
from app.utils.serializers import serialize_user
from app.middleware.auth_middleware import token_required
from app.services.audit_service import log_audit_event

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    
    full_name = (data.get("full_name") or data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""
    locality = (data.get("locality") or "").strip()

    # Validations
    if not full_name:
        return jsonify({"error": "Full Name is required"}), 400
    if not validate_email(email):
        return jsonify({"error": "A valid email address is required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long"}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match"}), 400
    if not locality:
        return jsonify({"error": "Locality/Neighborhood is required"}), 400

    db = get_db()
    existing_user = db.users.find_one({"email": email})
    if existing_user:
        return jsonify({"error": "An account with this email address already exists"}), 409

    hashed_pw = generate_password_hash(password)

    # Security requirement: public registration MUST ALWAYS assign RESIDENT role
    new_user = {
        "full_name": full_name,
        "email": email,
        "phone": phone,
        "locality": locality,
        "role": "RESIDENT",
        "is_active": True,
        "password_hash": hashed_pw,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }

    result = db.users.insert_one(new_user)
    user_id = str(result.inserted_id)
    new_user["_id"] = user_id

    # Generate JWT
    token_payload = {
        "user_id": user_id,
        "email": email,
        "role": "RESIDENT",
        "exp": datetime.utcnow() + Config.JWT_ACCESS_TOKEN_EXPIRES
    }
    token = jwt.encode(token_payload, Config.JWT_SECRET_KEY, algorithm="HS256")

    return jsonify({
        "message": "Registration successful! Welcome to StreetFix.",
        "token": token,
        "user": serialize_user(new_user)
    }), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    db = get_db()
    user = db.users.find_one({"email": email})
    if not user:
        return jsonify({"error": "Invalid email or password"}), 401

    if not check_password_hash(user.get("password_hash", ""), password):
        return jsonify({"error": "Invalid email or password"}), 401

    if not user.get("is_active", True):
        return jsonify({"error": "Your account has been deactivated. Please contact an administrator."}), 403

    user_id = str(user.get("_id") or user.get("id"))
    token_payload = {
        "user_id": user_id,
        "email": user["email"],
        "role": user.get("role", "RESIDENT"),
        "exp": datetime.utcnow() + Config.JWT_ACCESS_TOKEN_EXPIRES
    }
    token = jwt.encode(token_payload, Config.JWT_SECRET_KEY, algorithm="HS256")

    return jsonify({
        "message": "Login successful",
        "token": token,
        "user": serialize_user(user)
    }), 200

@auth_bp.route("/me", methods=["GET"])
@token_required
def get_current_user():
    return jsonify({
        "user": serialize_user(g.current_user)
    }), 200

@auth_bp.route("/profile", methods=["PUT"])
@token_required
def update_profile():
    data = request.get_json() or {}
    user_id = str(g.current_user.get("_id") or g.current_user.get("id"))

    allowed_updates = {}
    if "full_name" in data and data["full_name"].strip():
        allowed_updates["full_name"] = data["full_name"].strip()
    if "phone" in data:
        allowed_updates["phone"] = data["phone"].strip()
    if "locality" in data and data["locality"].strip():
        allowed_updates["locality"] = data["locality"].strip()

    if not allowed_updates:
        return jsonify({"error": "No valid fields provided for update"}), 400

    allowed_updates["updated_at"] = datetime.utcnow()

    db = get_db()
    db.users.update_one({"$or": [{"_id": user_id}, {"id": user_id}]}, {"$set": allowed_updates})
    updated_user = db.users.find_one({"$or": [{"_id": user_id}, {"id": user_id}]})

    return jsonify({
        "message": "Profile updated successfully",
        "user": serialize_user(updated_user)
    }), 200
