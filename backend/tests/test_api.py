import os
import sys
import unittest
import json

# Put backend root on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from app.extensions import get_db

class StreetFixAPITestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.client = self.app.test_client()
        self.ctx = self.app.app_context()
        self.ctx.push()

    def tearDown(self):
        self.ctx.pop()

    def test_01_health_check(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["status"], "healthy")

    def test_02_resident_login_and_me(self):
        res = self.client.post("/api/auth/login", json={
            "email": "john.doe@example.com",
            "password": "Resident@123"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("token", data)
        self.assertEqual(data["user"]["role"], "RESIDENT")

        # Test auth me
        token = data["token"]
        me_res = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(me_res.status_code, 200)
        me_data = me_res.get_json()
        self.assertEqual(me_data["user"]["email"], "john.doe@example.com")

    def test_03_admin_login(self):
        res = self.client.post("/api/auth/login", json={
            "email": "admin@streetfix.gov",
            "password": "Admin@123"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["user"]["role"], "ADMIN")

    def test_04_duplicate_detection(self):
        # STF-2026-0001 is at Indiranagar: [77.6408, 12.9784], category POTHOLE
        res = self.client.post("/api/issues/check-duplicate", json={
            "latitude": 12.9784,
            "longitude": 77.6408,
            "category": "POTHOLE"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["duplicate_found"])
        self.assertLessEqual(data["distance_meters"], 5.0)

    def test_05_create_issue_workflow(self):
        # 1. Login as Sarah
        login_res = self.client.post("/api/auth/login", json={
            "email": "sarah.smith@example.com",
            "password": "Resident@123"
        })
        token = login_res.get_json()["token"]

        # 2. Report a new issue
        new_issue_data = {
            "title": "Damaged Footpath Slab Near Metro Pillar",
            "description": "Slab is broken in two pieces causing pedestrian tripping risk.",
            "category": "DAMAGED_FOOTPATH",
            "latitude": 12.9750,
            "longitude": 77.6450,
            "address": "CMH Road, Indiranagar, Bengaluru",
            "locality": "Indiranagar",
            "priority": "MEDIUM"
        }
        create_res = self.client.post(
            "/api/issues",
            json=new_issue_data,
            headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(create_res.status_code, 201)
        issue = create_res.get_json()["issue"]
        issue_id = issue["issue_id"]
        self.assertEqual(issue["status"], "REPORTED")

        # 3. Crowd confirm issue as John Doe
        john_login = self.client.post("/api/auth/login", json={
            "email": "john.doe@example.com",
            "password": "Resident@123"
        })
        john_token = john_login.get_json()["token"]

        conf_res = self.client.post(
            f"/api/issues/{issue_id}/confirm",
            headers={"Authorization": f"Bearer {john_token}"}
        )
        self.assertEqual(conf_res.status_code, 200)
        self.assertEqual(conf_res.get_json()["confirmation_count"], 1)

        # 4. Admin verifies issue
        admin_login = self.client.post("/api/auth/login", json={
            "email": "admin@streetfix.gov",
            "password": "Admin@123"
        })
        admin_token = admin_login.get_json()["token"]

        verify_res = self.client.put(
            f"/api/admin/issues/{issue_id}/verify",
            json={"remarks": "Verified by district field officer"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        self.assertEqual(verify_res.status_code, 200)
        self.assertEqual(verify_res.get_json()["issue"]["status"], "VERIFIED")

        # 5. Admin escalates issue
        escalate_res = self.client.post(
            f"/api/admin/issues/{issue_id}/escalate",
            json={
                "department_name": "Roads & Highway Maintenance",
                "priority": "HIGH",
                "admin_notes": "Slab replacement needed quickly"
            },
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        self.assertEqual(escalate_res.status_code, 200)
        self.assertEqual(escalate_res.get_json()["issue"]["status"], "ESCALATED")

        # 6. Municipal officer acknowledges complaint
        muni_login = self.client.post("/api/auth/login", json={
            "email": "roads.officer@streetfix.gov",
            "password": "Admin@123"
        })
        muni_token = muni_login.get_json()["token"]

        ack_res = self.client.put(
            f"/api/municipal/complaints/{issue_id}/acknowledge",
            json={"remarks": "Acknowledged by roads maintenance team"},
            headers={"Authorization": f"Bearer {muni_token}"}
        )
        self.assertEqual(ack_res.status_code, 200)
        self.assertEqual(ack_res.get_json()["issue"]["status"], "ACKNOWLEDGED")

        # 7. Municipal officer moves to IN_PROGRESS
        assign_res = self.client.put(
            f"/api/municipal/complaints/{issue_id}/assign",
            json={
                "contractor_name": "Metro Pavement Services Ltd",
                "target_completion_date": "2026-11-05",
                "remarks": "Repair materials allocated"
            },
            headers={"Authorization": f"Bearer {muni_token}"}
        )
        self.assertEqual(assign_res.status_code, 200)
        self.assertEqual(assign_res.get_json()["issue"]["status"], "IN_PROGRESS")

        # 8. Municipal officer resolves issue
        resolve_res = self.client.put(
            f"/api/municipal/complaints/{issue_id}/resolve",
            json={
                "resolution_remarks": "Damaged paver slabs removed and replaced with new reinforced precast tiles."
            },
            headers={"Authorization": f"Bearer {muni_token}"}
        )
        self.assertEqual(resolve_res.status_code, 200)
        self.assertEqual(resolve_res.get_json()["issue"]["status"], "RESOLVED")

if __name__ == "__main__":
    unittest.main()
