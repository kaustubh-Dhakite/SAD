import os
import sys
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app import create_app
from app.extensions import get_db

app = create_app()

def seed():
    with app.app_context():
        db = get_db()
        print("[INFO] Seeding StreetFix database...")

        # 1. Clear existing data or reset
        db.users.delete_one({"email": "superadmin@streetfix.gov"})
        db.users.delete_one({"email": "admin@streetfix.gov"})
        db.users.delete_one({"email": "roads.officer@streetfix.gov"})
        db.users.delete_one({"email": "sanitation.officer@streetfix.gov"})
        db.users.delete_one({"email": "john.doe@example.com"})
        db.users.delete_one({"email": "sarah.smith@example.com"})
        db.users.delete_one({"email": "raj.patel@example.com"})

        # 2. Departments
        departments = [
            {
                "code": "ROADS",
                "name": "Roads & Highway Maintenance",
                "description": "Potholes, damaged tarmac, lane markings, speed bumps.",
                "categories": ["POTHOLE", "DAMAGED_FOOTPATH"],
                "contact_email": "roads@streetfix.gov",
                "emergency_phone": "+1-800-ROADS-01",
                "created_at": datetime.utcnow()
            },
            {
                "code": "ELECTRICAL",
                "name": "Electrical & Streetlighting",
                "description": "Defective streetlights, dangling wires, substation hazards.",
                "categories": ["BROKEN_STREETLIGHT"],
                "contact_email": "lighting@streetfix.gov",
                "emergency_phone": "+1-800-LIGHT-02",
                "created_at": datetime.utcnow()
            },
            {
                "code": "WATER_SEWER",
                "name": "Water Supply & Sewerage",
                "description": "Pipe bursts, missing manhole covers, contaminated water.",
                "categories": ["OPEN_MANHOLE", "WATER_LEAKAGE"],
                "contact_email": "water@streetfix.gov",
                "emergency_phone": "+1-800-WATER-03",
                "created_at": datetime.utcnow()
            },
            {
                "code": "SANITATION",
                "name": "Solid Waste & Sanitation",
                "description": "Garbage dump piles, uncollected trash bins, dead animals.",
                "categories": ["GARBAGE_ACCUMULATION"],
                "contact_email": "sanitation@streetfix.gov",
                "emergency_phone": "+1-800-CLEAN-04",
                "created_at": datetime.utcnow()
            },
            {
                "code": "DRAINAGE",
                "name": "Stormwater Drainage & Flood Control",
                "description": "Clogged gutters, overflowing storm drains, monsoon blockages.",
                "categories": ["DRAINAGE_PROBLEM"],
                "contact_email": "drainage@streetfix.gov",
                "emergency_phone": "+1-800-DRAIN-05",
                "created_at": datetime.utcnow()
            }
        ]

        dept_map = {}
        for d in departments:
            existing = db.departments.find_one({"code": d["code"]})
            if not existing:
                res = db.departments.insert_one(d)
                dept_map[d["code"]] = str(res.inserted_id)
            else:
                dept_map[d["code"]] = str(existing.get("_id") or existing.get("id"))

        # 3. Seed Users
        users = [
            {
                "full_name": "Super Administrator",
                "email": "superadmin@streetfix.gov",
                "phone": "+1-800-555-0100",
                "role": "SUPER_ADMIN",
                "locality": "Metropolitan Secretariat",
                "is_active": True,
                "password_hash": generate_password_hash("Admin@123"),
                "created_at": datetime.utcnow() - timedelta(days=60)
            },
            {
                "full_name": "District Admin Officer",
                "email": "admin@streetfix.gov",
                "phone": "+1-800-555-0101",
                "role": "ADMIN",
                "locality": "Central Civic Command",
                "is_active": True,
                "password_hash": generate_password_hash("Admin@123"),
                "created_at": datetime.utcnow() - timedelta(days=45)
            },
            {
                "full_name": "Marcus Vance (Roads Dept)",
                "email": "roads.officer@streetfix.gov",
                "phone": "+1-800-555-0102",
                "role": "MUNICIPAL_AUTHORITY",
                "department_id": dept_map.get("ROADS"),
                "department_name": "Roads & Highway Maintenance",
                "locality": "Municipal Zone 4",
                "is_active": True,
                "password_hash": generate_password_hash("Admin@123"),
                "created_at": datetime.utcnow() - timedelta(days=30)
            },
            {
                "full_name": "Elena Rostova (Sanitation)",
                "email": "sanitation.officer@streetfix.gov",
                "phone": "+1-800-555-0103",
                "role": "MUNICIPAL_AUTHORITY",
                "department_id": dept_map.get("SANITATION"),
                "department_name": "Solid Waste & Sanitation",
                "locality": "Municipal Zone 2",
                "is_active": True,
                "password_hash": generate_password_hash("Admin@123"),
                "created_at": datetime.utcnow() - timedelta(days=30)
            },
            {
                "full_name": "John Doe",
                "email": "john.doe@example.com",
                "phone": "+1-555-0199",
                "role": "RESIDENT",
                "locality": "Koramangala / Downtown",
                "is_active": True,
                "password_hash": generate_password_hash("Resident@123"),
                "created_at": datetime.utcnow() - timedelta(days=20)
            },
            {
                "full_name": "Sarah Smith",
                "email": "sarah.smith@example.com",
                "phone": "+1-555-0198",
                "role": "RESIDENT",
                "locality": "Indiranagar / Metro Hub",
                "is_active": True,
                "password_hash": generate_password_hash("Resident@123"),
                "created_at": datetime.utcnow() - timedelta(days=15)
            },
            {
                "full_name": "Raj Patel",
                "email": "raj.patel@example.com",
                "phone": "+1-555-0197",
                "role": "RESIDENT",
                "locality": "Whitefield / Tech Park",
                "is_active": True,
                "password_hash": generate_password_hash("Resident@123"),
                "created_at": datetime.utcnow() - timedelta(days=10)
            }
        ]

        user_ids = {}
        for u in users:
            res = db.users.insert_one(u)
            user_ids[u["email"]] = str(res.inserted_id)

        john_id = user_ids["john.doe@example.com"]
        sarah_id = user_ids["sarah.smith@example.com"]
        raj_id = user_ids["raj.patel@example.com"]
        admin_id = user_ids["admin@streetfix.gov"]
        roads_officer_id = user_ids["roads.officer@streetfix.gov"]

        # 4. Seed Sample Issues with Realistic GPS Coordinates & Lifecycles
        now = datetime.utcnow()
        sample_issues = [
            {
                "issue_id": "STF-2026-0001",
                "title": "Severe Pothole causing traffic disruption",
                "description": "Deep 1.5-foot crater right on the main intersection of 100ft Road. Two two-wheelers skidded yesterday. Urgent asphalt patch required.",
                "category": "POTHOLE",
                "reporter_id": john_id,
                "reporter_name": "John Doe",
                "locality": "Indiranagar / Metro Hub",
                "images": [],
                "location": {
                    "type": "Point",
                    "coordinates": [77.6408, 12.9784],
                    "address": "100 Feet Rd, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038"
                },
                "confirmation_count": 12,
                "confirmed_by_users": [sarah_id, raj_id],
                "status": "ESCALATED",
                "priority": "HIGH",
                "assigned_department_id": dept_map.get("ROADS"),
                "assigned_department_name": "Roads & Highway Maintenance",
                "threshold_alert_sent": True,
                "status_history": [
                    {
                        "previous_status": None,
                        "new_status": "REPORTED",
                        "updated_by": john_id,
                        "updated_by_name": "John Doe",
                        "updated_by_role": "RESIDENT",
                        "timestamp": now - timedelta(days=4),
                        "remarks": "Issue reported by citizen with GPS location."
                    },
                    {
                        "previous_status": "REPORTED",
                        "new_status": "VERIFIED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(days=3),
                        "remarks": "Inspected photo evidence. High risk on busy arterial road."
                    },
                    {
                        "previous_status": "VERIFIED",
                        "new_status": "ESCALATED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(days=2),
                        "remarks": "Escalated to Roads Maintenance due to multiple citizen confirmations."
                    }
                ],
                "created_at": now - timedelta(days=4),
                "updated_at": now - timedelta(days=2)
            },
            {
                "issue_id": "STF-2026-0002",
                "title": "Open manhole near primary school entrance",
                "description": "Concrete manhole cover broken and sunken. Extreme hazard for school children and pedestrians during evening hours.",
                "category": "OPEN_MANHOLE",
                "reporter_id": sarah_id,
                "reporter_name": "Sarah Smith",
                "locality": "Koramangala / Downtown",
                "images": [],
                "location": {
                    "type": "Point",
                    "coordinates": [77.6200, 12.9352],
                    "address": "4th Block, 80 Feet Road, Koramangala, Bengaluru, Karnataka 560034"
                },
                "confirmation_count": 8,
                "confirmed_by_users": [john_id],
                "status": "IN_PROGRESS",
                "priority": "URGENT",
                "assigned_department_id": dept_map.get("WATER_SEWER"),
                "assigned_department_name": "Water Supply & Sewerage",
                "assigned_officer_or_contractor": "Apex Infrastructure Contracting Ltd",
                "target_completion_date": (now + timedelta(days=2)).strftime("%Y-%m-%d"),
                "status_history": [
                    {
                        "previous_status": None,
                        "new_status": "REPORTED",
                        "updated_by": sarah_id,
                        "updated_by_name": "Sarah Smith",
                        "updated_by_role": "RESIDENT",
                        "timestamp": now - timedelta(days=3),
                        "remarks": "Reported open chamber hazard."
                    },
                    {
                        "previous_status": "REPORTED",
                        "new_status": "VERIFIED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(days=2),
                        "remarks": "Verified. Critical safety hazard."
                    },
                    {
                        "previous_status": "VERIFIED",
                        "new_status": "ESCALATED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(days=2),
                        "remarks": "Escalated to Water Supply & Sewerage board."
                    },
                    {
                        "previous_status": "ESCALATED",
                        "new_status": "ACKNOWLEDGED",
                        "updated_by": roads_officer_id,
                        "updated_by_name": "Marcus Vance",
                        "updated_by_role": "MUNICIPAL_AUTHORITY",
                        "timestamp": now - timedelta(days=1),
                        "remarks": "Chamber replacement crew assigned."
                    },
                    {
                        "previous_status": "ACKNOWLEDGED",
                        "new_status": "IN_PROGRESS",
                        "updated_by": roads_officer_id,
                        "updated_by_name": "Marcus Vance",
                        "updated_by_role": "MUNICIPAL_AUTHORITY",
                        "timestamp": now - timedelta(hours=14),
                        "remarks": "Barricades erected and replacement cast-iron cover ordered."
                    }
                ],
                "created_at": now - timedelta(days=3),
                "updated_at": now - timedelta(hours=14)
            },
            {
                "issue_id": "STF-2026-0003",
                "title": "Streetlights non-functional along 200m residential lane",
                "description": "Four consecutive street lamps have gone dark over the past week, creating unsafe visibility at night.",
                "category": "BROKEN_STREETLIGHT",
                "reporter_id": raj_id,
                "reporter_name": "Raj Patel",
                "locality": "Whitefield / Tech Park",
                "images": [],
                "location": {
                    "type": "Point",
                    "coordinates": [77.7500, 12.9698],
                    "address": "ITPL Main Road, Pattandur Agrahara, Whitefield, Bengaluru 560066"
                },
                "confirmation_count": 5,
                "confirmed_by_users": [john_id],
                "status": "VERIFIED",
                "priority": "MEDIUM",
                "status_history": [
                    {
                        "previous_status": None,
                        "new_status": "REPORTED",
                        "updated_by": raj_id,
                        "updated_by_name": "Raj Patel",
                        "updated_by_role": "RESIDENT",
                        "timestamp": now - timedelta(days=2),
                        "remarks": "Reported dark street."
                    },
                    {
                        "previous_status": "REPORTED",
                        "new_status": "VERIFIED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(hours=8),
                        "remarks": "Verified with district electrical maintenance logs."
                    }
                ],
                "created_at": now - timedelta(days=2),
                "updated_at": now - timedelta(hours=8)
            },
            {
                "issue_id": "STF-2026-0004",
                "title": "Large garbage heap cleared near marketplace",
                "description": "Illegal dump pile blocking pedestrian passage near corner market.",
                "category": "GARBAGE_ACCUMULATION",
                "reporter_id": john_id,
                "reporter_name": "John Doe",
                "locality": "Koramangala / Downtown",
                "images": [],
                "location": {
                    "type": "Point",
                    "coordinates": [77.6250, 12.9320],
                    "address": "5th Block, Koramangala Commercial Complex, Bengaluru 560095"
                },
                "confirmation_count": 18,
                "confirmed_by_users": [sarah_id, raj_id],
                "status": "RESOLVED",
                "priority": "HIGH",
                "assigned_department_id": dept_map.get("SANITATION"),
                "assigned_department_name": "Solid Waste & Sanitation",
                "resolved_at": now - timedelta(hours=6),
                "resolved_by": user_ids["sanitation.officer@streetfix.gov"],
                "resolved_by_name": "Elena Rostova",
                "resolution_remarks": "Compactor truck dispatched, entire garbage accumulation cleared, area disinfected with bleaching powder.",
                "resolution_images": [],
                "status_history": [
                    {
                        "previous_status": None,
                        "new_status": "REPORTED",
                        "updated_by": john_id,
                        "updated_by_name": "John Doe",
                        "updated_by_role": "RESIDENT",
                        "timestamp": now - timedelta(days=5),
                        "remarks": "Reported accumulation."
                    },
                    {
                        "previous_status": "REPORTED",
                        "new_status": "VERIFIED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(days=4),
                        "remarks": "Verified."
                    },
                    {
                        "previous_status": "VERIFIED",
                        "new_status": "ESCALATED",
                        "updated_by": admin_id,
                        "updated_by_name": "District Admin Officer",
                        "updated_by_role": "ADMIN",
                        "timestamp": now - timedelta(days=3),
                        "remarks": "Escalated to Sanitation."
                    },
                    {
                        "previous_status": "ESCALATED",
                        "new_status": "IN_PROGRESS",
                        "updated_by": user_ids["sanitation.officer@streetfix.gov"],
                        "updated_by_name": "Elena Rostova",
                        "updated_by_role": "MUNICIPAL_AUTHORITY",
                        "timestamp": now - timedelta(days=1),
                        "remarks": "Sanitation crew en route."
                    },
                    {
                        "previous_status": "IN_PROGRESS",
                        "new_status": "RESOLVED",
                        "updated_by": user_ids["sanitation.officer@streetfix.gov"],
                        "updated_by_name": "Elena Rostova",
                        "updated_by_role": "MUNICIPAL_AUTHORITY",
                        "timestamp": now - timedelta(hours=6),
                        "remarks": "Resolved: Garbage cleared and disinfected."
                    }
                ],
                "created_at": now - timedelta(days=5),
                "updated_at": now - timedelta(hours=6)
            },
            {
                "issue_id": "STF-2026-0005",
                "title": "Fresh water main line leaking on sidewalk",
                "description": "Continuous freshwater spray from fractured pipeline joint. Flooding sidewalk for 50 meters.",
                "category": "WATER_LEAKAGE",
                "reporter_id": sarah_id,
                "reporter_name": "Sarah Smith",
                "locality": "Indiranagar / Metro Hub",
                "images": [],
                "location": {
                    "type": "Point",
                    "coordinates": [77.6430, 12.9750],
                    "address": "12th Main Rd, Indiranagar, Bengaluru, Karnataka 560038"
                },
                "confirmation_count": 3,
                "confirmed_by_users": [],
                "status": "REPORTED",
                "priority": "MEDIUM",
                "status_history": [
                    {
                        "previous_status": None,
                        "new_status": "REPORTED",
                        "updated_by": sarah_id,
                        "updated_by_name": "Sarah Smith",
                        "updated_by_role": "RESIDENT",
                        "timestamp": now - timedelta(hours=3),
                        "remarks": "Fresh report awaiting review."
                    }
                ],
                "created_at": now - timedelta(hours=3),
                "updated_at": now - timedelta(hours=3)
            }
        ]

        for issue in sample_issues:
            # Delete if exists
            db.issues.delete_one({"issue_id": issue["issue_id"]})
            db.issues.insert_one(issue)

        # 5. Seed Confirmations
        db.confirmations.delete_one({"resident_id": sarah_id, "issue_id": "STF-2026-0001"})
        db.confirmations.insert_one({
            "resident_id": sarah_id,
            "resident_name": "Sarah Smith",
            "issue_id": "STF-2026-0001",
            "confirmed_at": now - timedelta(days=3)
        })

        db.confirmations.delete_one({"resident_id": raj_id, "issue_id": "STF-2026-0001"})
        db.confirmations.insert_one({
            "resident_id": raj_id,
            "resident_name": "Raj Patel",
            "issue_id": "STF-2026-0001",
            "confirmed_at": now - timedelta(days=2)
        })

        # 6. Seed In-App Notifications
        db.notifications.delete_one({"user_id": john_id, "issue_id": "STF-2026-0004"})
        db.notifications.insert_one({
            "user_id": john_id,
            "title": "Issue Resolved! 🎉",
            "message": "Great news! Your issue STF-2026-0004 ('Large garbage heap cleared') has been resolved by Solid Waste & Sanitation department.",
            "issue_id": "STF-2026-0004",
            "type": "STATUS_RESOLVED",
            "is_read": False,
            "created_at": now - timedelta(hours=6)
        })

        db.notifications.delete_one({"user_id": john_id, "issue_id": "STF-2026-0001"})
        db.notifications.insert_one({
            "user_id": john_id,
            "title": "Issue Escalated to Municipal Corporation",
            "message": "Your issue STF-2026-0001 has been escalated to Roads & Highway Maintenance.",
            "issue_id": "STF-2026-0001",
            "type": "STATUS_ESCALATED",
            "is_read": False,
            "created_at": now - timedelta(days=2)
        })

        db.notifications.delete_one({"user_id": admin_id, "issue_id": "STF-2026-0001"})
        db.notifications.insert_one({
            "user_id": admin_id,
            "title": "Escalation Threshold Reached!",
            "message": "Issue STF-2026-0001 ('Severe Pothole causing traffic disruption') reached 12 crowd confirmations! Priority escalation recommended.",
            "issue_id": "STF-2026-0001",
            "type": "THRESHOLD_ALERT",
            "is_read": False,
            "created_at": now - timedelta(days=2)
        })

        # 7. Seed Settings
        db.system_settings.update_one(
            {"name": "general"},
            {"$set": {
                "name": "general",
                "duplicate_radius_meters": 50,
                "confirmation_threshold": 10,
                "nearby_radius_meters": 5000,
                "email_alerts_enabled": False,
                "updated_at": now
            }},
            upsert=True
        )

        print("[SUCCESS] Seeding completed successfully!")
        print("\nPre-seeded Accounts for Testing:")
        print("1. Super Admin:      superadmin@streetfix.gov   / Admin@123")
        print("2. Admin:            admin@streetfix.gov        / Admin@123")
        print("3. Municipal Officer: roads.officer@streetfix.gov / Admin@123")
        print("4. Resident:         john.doe@example.com       / Resident@123")
        print("5. Resident 2:       sarah.smith@example.com    / Resident@123")

if __name__ == "__main__":
    seed()
