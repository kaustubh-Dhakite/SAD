from datetime import datetime
from flask import request
from app.extensions import get_db

def log_audit_event(user, action, target_type, target_id=None, details=None):
    """
    Persists an administrative or municipal operation to audit_logs collection.
    """
    try:
        db = get_db()
        user_id = str(user.get("_id") or user.get("id")) if user else "SYSTEM"
        user_name = user.get("full_name") or user.get("name") or "System Service" if user else "System Service"
        user_role = user.get("role", "SYSTEM") if user else "SYSTEM"
        ip_addr = request.remote_addr if request else "127.0.0.1"

        log_entry = {
            "user_id": user_id,
            "user_name": user_name,
            "role": user_role,
            "action": action,
            "target_type": target_type,
            "target_id": str(target_id) if target_id else None,
            "details": details or {},
            "ip_address": ip_addr,
            "timestamp": datetime.utcnow()
        }
        db.audit_logs.insert_one(log_entry)
        return log_entry
    except Exception as e:
        # Audit logging failure should not crash main transactions
        print(f"[Audit Log Warning] Failed to log audit event: {e}")
        return None
