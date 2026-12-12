import pytest
from app import create_app
from extensions import db
from seed import seed_database


@pytest.fixture()
def client():
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            "JWT_SECRET_KEY": "test-secret",
            "RAZORPAY_KEY_ID": "",
            "RAZORPAY_KEY_SECRET": "",
        }
    )
    with app.app_context():
        db.create_all()
        seed_database()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def login_as(client, email, password):
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.get_json()["token"]


def test_health_and_iot_schema(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["status"] == "ok"

    iot = client.get("/api/iot/telemetry-schema")
    assert iot.status_code == 200
    assert iot.get_json()["live_sensors_deployed"] is False

    missing_api = client.get("/api/does-not-exist")
    assert missing_api.status_code == 404
    assert "error" in missing_api.get_json()

    spa = client.get("/")
    assert spa.status_code == 200


def test_register_login_and_profile(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Test Driver",
            "email": "testdriver@example.com",
            "password": "Password123",
            "role": "driver",
            "vehicle_number": "MH-01-AB-1234",
        },
    )
    assert reg.status_code == 201
    token = reg.get_json()["token"]

    prof = client.get("/api/auth/profile", headers={"Authorization": f"Bearer {token}"})
    assert prof.status_code == 200
    assert prof.get_json()["user"]["email"] == "testdriver@example.com"


def test_nearby_stations_and_recommendation(client):
    res = client.get("/api/stations/nearby?lat=19.0653&lng=72.8681&radius_km=20")
    assert res.status_code == 200
    data = res.get_json()
    assert data["total"] >= 5
    assert data["recommended_station"] is not None
    assert "recommendation_score" in data["recommended_station"]


def test_driver_report_updates_station_and_rbac(client):
    driver_token = login_as(client, "driver@smartcng.demo", "Driver@123")
    rep = client.post(
        "/api/reports",
        headers={"Authorization": f"Bearer {driver_token}"},
        json={
            "station_id": 1,
            "reported_status": "open",
            "queue_length": 5,
            "estimated_wait_minutes": 12,
            "comment": "Steady line",
        },
    )
    assert rep.status_code == 201
    assert rep.get_json()["report"]["report_source"] == "driver"

    # Driver cannot access admin dashboard
    forbidden = client.get(
        "/api/admin/dashboard",
        headers={"Authorization": f"Bearer {driver_token}"},
    )
    assert forbidden.status_code == 403


def test_operator_ownership_and_admin_verify(client):
    op_token = login_as(client, "operator@smartcng.demo", "Operator@123")
    # Operator owns station 1, not station 2
    ok_res = client.put(
        "/api/operator/station/1",
        headers={"Authorization": f"Bearer {op_token}"},
        json={"operational_status": "open", "queue_length": 2, "estimated_wait_minutes": 5, "cng_price_per_kg": 104.5},
    )
    assert ok_res.status_code == 200
    assert ok_res.get_json()["station"]["data_source"] == "operator_confirmed"
    assert ok_res.get_json()["station"]["cng_price_per_kg"] == 104.5

    deny_res = client.put(
        "/api/operator/station/2",
        headers={"Authorization": f"Bearer {op_token}"},
        json={"operational_status": "closed"},
    )
    assert deny_res.status_code == 403

    admin_token = login_as(client, "admin@smartcng.demo", "Admin@123")
    st_list = client.get(
        "/api/admin/stations",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).get_json()["stations"]
    pending_id = next(s["id"] for s in st_list if not s["is_verified"])
    verify_res = client.put(
        f"/api/admin/stations/{pending_id}/verify",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"decision": "approved", "review_notes": "Checked in test"},
    )
    assert verify_res.status_code == 200
    assert verify_res.get_json()["station"]["is_verified"] is True


def test_analytics_demo_disclaimer_and_subscription_upgrade(client):
    an = client.get("/api/analytics/overview")
    assert an.status_code == 200
    assert an.get_json()["is_demo"] is True
    assert an.get_json()["sensor_telemetry_available"] is False

    token = login_as(client, "driver@smartcng.demo", "Driver@123")
    up = client.post(
        "/api/subscriptions/upgrade",
        headers={"Authorization": f"Bearer {token}"},
        json={},
    )
    assert up.status_code == 200
    assert up.get_json()["user"]["subscription_tier"] == "premium"


def test_quick_availability_reviews_chat_and_navigation(client):
    token = login_as(client, "driver@smartcng.demo", "Driver@123")
    headers = {"Authorization": f"Bearer {token}"}

    qa = client.post("/api/stations/1/quick-availability", headers=headers, json={"availability": "available"})
    assert qa.status_code == 201
    assert qa.get_json()["station"]["operational_status"] == "open"

    nav = client.post("/api/stations/1/navigate")
    assert nav.status_code == 200
    assert nav.get_json()["navigation_count"] >= 1

    rev = client.post("/api/stations/1/reviews", headers=headers, json={"rating": 5, "comment": "Very clean pump"})
    assert rev.status_code == 201
    assert rev.get_json()["review"]["rating"] == 5

    chat = client.post("/api/stations/1/chat", headers=headers, json={"message": "No queue right now"})
    assert chat.status_code == 201
    assert chat.get_json()["message"]["message"] == "No queue right now"

    det = client.get("/api/stations/1?lat=22.65&lng=88.34")
    assert det.status_code == 200
    st = det.get_json()["station"]
    assert len(st["nearby_alternatives"]) >= 1
    assert len(st["reviews"]) >= 1
    assert len(st["chat_messages"]) >= 1

    kw = client.get("/api/stations?keywords=indianoil,iocl")
    assert kw.status_code == 200
    assert kw.get_json()["total"] >= 1


def test_razorpay_10rs_order_and_signature_verification():
    import hashlib
    import hmac

    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            "JWT_SECRET_KEY": "test-secret",
            "RAZORPAY_KEY_ID": "rzp_test_samplekey",
            "RAZORPAY_KEY_SECRET": "test_secret_12345",
        }
    )
    with app.app_context():
        db.create_all()
        seed_database()
        c = app.test_client()
        token = login_as(c, "driver@smartcng.demo", "Driver@123")
        headers = {"Authorization": f"Bearer {token}"}

        st = c.get("/api/subscriptions/status", headers=headers)
        assert st.status_code == 200
        assert st.get_json()["plan_price_inr"] == 10
        assert st.get_json()["plan_price_paise"] == 1000
        assert st.get_json()["payment_gateway_configured"] is True

        # Tampered signature must fail with 400
        bad = c.post(
            "/api/subscriptions/verify-payment",
            headers=headers,
            json={
                "razorpay_order_id": "order_123",
                "razorpay_payment_id": "pay_456",
                "razorpay_signature": "invalid_sig",
            },
        )
        assert bad.status_code == 400

        # Valid HMAC-SHA256 signature must activate premium at ₹10/month
        sig = hmac.new(
            b"test_secret_12345", b"order_123|pay_456", hashlib.sha256
        ).hexdigest()
        good = c.post(
            "/api/subscriptions/verify-payment",
            headers=headers,
            json={
                "razorpay_order_id": "order_123",
                "razorpay_payment_id": "pay_456",
                "razorpay_signature": sig,
            },
        )
        assert good.status_code == 200
        assert good.get_json()["user"]["subscription_tier"] == "premium"
        assert good.get_json()["subscription"]["payment_provider"] == "razorpay"
        assert "10/month" in good.get_json()["subscription"]["pricing_note"]

        # UPI QR confirmation validation & activation
        bad_qr = c.post(
            "/api/subscriptions/confirm-upi-qr",
            headers=headers,
            json={"utr_reference": "123"},
        )
        assert bad_qr.status_code == 400

        good_qr = c.post(
            "/api/subscriptions/confirm-upi-qr",
            headers=headers,
            json={"utr_reference": "434712894510"},
        )
        assert good_qr.status_code == 200
        assert good_qr.get_json()["subscription"]["payment_provider"] == "razorpay_upi_qr"

        db.session.remove()
        db.drop_all()


def test_account_deletion(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Temp Driver",
            "email": "delete.me@smartcng.demo",
            "password": "Delete@123",
            "role": "driver",
        },
    )
    assert reg.status_code == 201
    token = reg.get_json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create a report, review, and chat message tied to this account
    rep = client.post(
        "/api/reports",
        headers=headers,
        json={"station_id": 1, "reported_status": "open", "reported_queue_length": 2},
    )
    assert rep.status_code == 201

    rev = client.post(
        "/api/stations/1/reviews",
        headers=headers,
        json={"rating": 5, "comment": "Quick pump"},
    )
    assert rev.status_code == 201

    msg = client.post(
        "/api/stations/1/chat",
        headers=headers,
        json={"message": "Open now"},
    )
    assert msg.status_code == 201

    deleted = client.delete("/api/auth/account", headers=headers)
    assert deleted.status_code == 200

    # Login should no longer succeed after permanent deletion
    login_after = client.post(
        "/api/auth/login",
        json={"email": "delete.me@smartcng.demo", "password": "Delete@123"},
    )
    assert login_after.status_code == 401
