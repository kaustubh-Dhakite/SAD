from datetime import datetime
from flask import Blueprint, request, jsonify, g
from app.extensions import get_db
from app.middleware.auth_middleware import token_required
from app.middleware.role_middleware import roles_required
from app.utils.serializers import serialize_doc

department_bp = Blueprint("departments", __name__, url_prefix="/api/departments")

DEFAULT_DEPARTMENTS = [
    {
        "code": "ROADS",
        "name": "Roads & Highway Maintenance",
        "description": "Potholes, damaged tarmac, lane markings, speed bumps.",
        "categories": ["POTHOLE", "DAMAGED_FOOTPATH"],
        "contact_email": "roads@streetfix.gov",
        "emergency_phone": "+1-800-ROADS-01"
    },
    {
        "code": "ELECTRICAL",
        "name": "Electrical & Streetlighting",
        "description": "Defective streetlights, dangling wires, substation hazards.",
        "categories": ["BROKEN_STREETLIGHT"],
        "contact_email": "lighting@streetfix.gov",
        "emergency_phone": "+1-800-LIGHT-02"
    },
    {
        "code": "WATER_SEWER",
        "name": "Water Supply & Sewerage",
        "description": "Pipe bursts, missing manhole covers, contaminated water.",
        "categories": ["OPEN_MANHOLE", "WATER_LEAKAGE"],
        "contact_email": "water@streetfix.gov",
        "emergency_phone": "+1-800-WATER-03"
    },
    {
        "code": "SANITATION",
        "name": "Solid Waste & Sanitation",
        "description": "Garbage dump piles, uncollected trash bins, dead animals.",
        "categories": ["GARBAGE_ACCUMULATION"],
        "contact_email": "sanitation@streetfix.gov",
        "emergency_phone": "+1-800-CLEAN-04"
    },
    {
        "code": "DRAINAGE",
        "name": "Stormwater Drainage & Flood Control",
        "description": "Clogged gutters, overflowing storm drains, monsoon blockages.",
        "categories": ["DRAINAGE_PROBLEM"],
        "contact_email": "drainage@streetfix.gov",
        "emergency_phone": "+1-800-DRAIN-05"
    },
    {
        "code": "PUBLIC_WORKS",
        "name": "General Public Works",
        "description": "Bridges, subways, public stairs, bus shelters, other civics.",
        "categories": ["OTHER"],
        "contact_email": "publicworks@streetfix.gov",
        "emergency_phone": "+1-800-WORKS-06"
    }
]

@department_bp.route("", methods=["GET"])
def get_departments():
    db = get_db()
    dept_list = list(db.departments.find({}))
    if not dept_list:
        # Seed default departments if collection is empty
        for d in DEFAULT_DEPARTMENTS:
            d_copy = dict(d)
            d_copy["created_at"] = datetime.utcnow()
            db.departments.insert_one(d_copy)
        dept_list = list(db.departments.find({}))
    return jsonify({
        "count": len(dept_list),
        "departments": [serialize_doc(d) for d in dept_list]
    }), 200

@department_bp.route("", methods=["POST"])
@token_required
@roles_required("ADMIN", "SUPER_ADMIN")
def create_department():
    db = get_db()
    data = request.get_json() or {}

    name = (data.get("name") or "").strip()
    code = (data.get("code") or "").strip().upper()
    description = (data.get("description") or "").strip()
    categories = data.get("categories") or []
    contact_email = (data.get("contact_email") or "").strip()

    if not name or not code:
        return jsonify({"error": "Department name and code are required."}), 400

    existing = db.departments.find_one({"code": code})
    if existing:
        return jsonify({"error": f"Department code '{code}' already exists."}), 409

    dept_doc = {
        "name": name,
        "code": code,
        "description": description,
        "categories": categories,
        "contact_email": contact_email,
        "created_at": datetime.utcnow()
    }
    res = db.departments.insert_one(dept_doc)
    dept_doc["_id"] = str(res.inserted_id)

    return jsonify({
        "message": "Department created successfully.",
        "department": serialize_doc(dept_doc)
    }), 201
