import os
from datetime import datetime
import smtplib
from email.mime.text import MIMEText
import logging
from app.extensions import get_db
from app.config import Config

logger = logging.getLogger("streetfix.notifications")

def create_notification(user_id, title, message, issue_id=None, notification_type="STATUS_UPDATE"):
    """
    Creates an in-app notification in MongoDB and triggers optional SMTP email.
    """
    db = get_db()
    notif = {
        "user_id": str(user_id),
        "title": title,
        "message": message,
        "issue_id": issue_id,
        "type": notification_type,
        "is_read": False,
        "created_at": datetime.utcnow()
    }
    db.notifications.insert_one(notif)

    # If user has email and SMTP is enabled, dispatch email
    if Config.SMTP_ENABLED:
        try:
            user = db.users.find_one({"$or": [{"_id": user_id}, {"id": user_id}]})
            if user and user.get("email"):
                send_email_notification(user["email"], title, message)
        except Exception as e:
            logger.warning(f"Failed to dispatch email notification: {e}")

    return notif

def notify_all_admins(title, message, issue_id=None, notification_type="ADMIN_ALERT"):
    """Broadcasts a notification to all administrators and super admins."""
    db = get_db()
    admins = list(db.users.find({"role": {"$in": ["ADMIN", "SUPER_ADMIN"]}}))
    for admin in admins:
        admin_id = str(admin.get("_id") or admin.get("id"))
        create_notification(admin_id, title, message, issue_id=issue_id, notification_type=notification_type)

def notify_department_officers(department_id, title, message, issue_id=None):
    """Notifies municipal officers assigned to a specific department."""
    db = get_db()
    officers = list(db.users.find({"role": "MUNICIPAL_AUTHORITY", "department_id": department_id}))
    if not officers:
        # Fallback to all municipal authorities if department specific not found
        officers = list(db.users.find({"role": "MUNICIPAL_AUTHORITY"}))
    for officer in officers:
        officer_id = str(officer.get("_id") or officer.get("id"))
        create_notification(officer_id, title, message, issue_id=issue_id, notification_type="MUNICIPAL_ASSIGNMENT")

def send_email_notification(recipient_email, subject, body):
    """Dispatches SMTP email if configured"""
    if not Config.SMTP_ENABLED or not Config.SMTP_USER:
        return
    try:
        msg = MIMEText(body, "html")
        msg["Subject"] = f"[StreetFix] {subject}"
        msg["From"] = Config.SMTP_FROM
        msg["To"] = recipient_email

        with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT) as server:
            server.starttls()
            server.login(Config.SMTP_USER, Config.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception as e:
        logger.error(f"SMTP send failed: {e}")
