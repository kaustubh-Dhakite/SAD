from app.extensions import get_db
from app.config import Config
from app.services.gps_service import calculate_haversine_distance
from app.utils.serializers import serialize_doc

ACTIVE_STATUSES = [
    "REPORTED",
    "PENDING_VERIFICATION",
    "VERIFIED",
    "ESCALATED",
    "ACKNOWLEDGED",
    "IN_PROGRESS",
    "REOPENED"
]

def check_for_duplicate_issue(lat, lng, category, radius_meters=None):
    """
    Scans the database for active/unresolved issues with the same category
    located within the specified radius (default: 50 meters).
    Returns the closest matching issue or None.
    """
    if radius_meters is None:
        radius_meters = Config.DEFAULT_DUPLICATE_RADIUS_METERS

    db = get_db()
    # Query unresolved issues in same category
    query = {
        "category": category.upper(),
        "status": {"$in": ACTIVE_STATUSES}
    }

    candidates = list(db.issues.find(query))
    closest_match = None
    min_dist = float("inf")

    for issue in candidates:
        coords = issue.get("location", {}).get("coordinates", [])
        if len(coords) >= 2:
            issue_lng, issue_lat = coords[0], coords[1]
            dist = calculate_haversine_distance(lat, lng, issue_lat, issue_lng)
            if dist <= radius_meters and dist < min_dist:
                min_dist = dist
                closest_match = issue

    if closest_match:
        serialized = serialize_doc(closest_match)
        serialized["distance_meters"] = round(min_dist, 1)
        return {
            "duplicate_found": True,
            "existing_issue": serialized,
            "distance_meters": round(min_dist, 1),
            "message": f"An issue similar to this has already been reported {round(min_dist, 1)}m away."
        }

    return {"duplicate_found": False, "existing_issue": None}
