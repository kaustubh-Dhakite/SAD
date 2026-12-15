import re

VALID_CATEGORIES = [
    "POTHOLE",
    "BROKEN_STREETLIGHT",
    "OPEN_MANHOLE",
    "WATER_LEAKAGE",
    "DAMAGED_FOOTPATH",
    "GARBAGE_ACCUMULATION",
    "DRAINAGE_PROBLEM",
    "OTHER"
]

CATEGORY_LABELS = {
    "POTHOLE": "Potholes and Damaged Roads",
    "BROKEN_STREETLIGHT": "Broken Streetlight",
    "OPEN_MANHOLE": "Open Manhole",
    "WATER_LEAKAGE": "Water Leakage",
    "DAMAGED_FOOTPATH": "Damaged Footpath",
    "GARBAGE_ACCUMULATION": "Garbage Accumulation",
    "DRAINAGE_PROBLEM": "Drainage Problem",
    "OTHER": "Other Infrastructure Issue"
}

VALID_STATUSES = [
    "REPORTED",
    "PENDING_VERIFICATION",
    "VERIFIED",
    "ESCALATED",
    "ACKNOWLEDGED",
    "IN_PROGRESS",
    "RESOLVED",
    "REJECTED",
    "REOPENED"
]

VALID_ROLES = [
    "RESIDENT",
    "ADMIN",
    "MUNICIPAL_AUTHORITY",
    "SUPER_ADMIN"
]

VALID_PRIORITIES = [
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT"
]

EMAIL_REGEX = r"^[\w\.-]+@[\w\.-]+\.\w+$"

def validate_email(email):
    if not email or not isinstance(email, str):
        return False
    return bool(re.match(EMAIL_REGEX, email.strip()))

def validate_coordinates(lat, lng):
    try:
        lat = float(lat)
        lng = float(lng)
        if -90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0:
            return lat, lng
        return None, None
    except (ValueError, TypeError):
        return None, None

def validate_category(category):
    if not category:
        return False
    return category.upper() in VALID_CATEGORIES

def validate_status(status):
    if not status:
        return False
    return status.upper() in VALID_STATUSES
