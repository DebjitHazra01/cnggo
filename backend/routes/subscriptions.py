import base64
import hashlib
import hmac
import json
import os
import secrets
import urllib.error
import urllib.request
from datetime import timedelta
from dotenv import load_dotenv
from flask import Blueprint, request, jsonify, g, current_app
from extensions import db
from models import Subscription, Notification, utcnow
from utils.auth import jwt_required

subscriptions_bp = Blueprint("subscriptions", __name__, url_prefix="/api")

PREMIUM_PRICE_INR = 10
PREMIUM_PRICE_PAISE = 1000  # ₹10.00 in paise


def _razorpay_credentials():
    if not current_app.config.get("TESTING"):
        load_dotenv(override=True)
        key_id = (os.getenv("RAZORPAY_KEY_ID") or current_app.config.get("RAZORPAY_KEY_ID") or "").strip()
        key_secret = (os.getenv("RAZORPAY_KEY_SECRET") or current_app.config.get("RAZORPAY_KEY_SECRET") or "").strip()
        return key_id, key_secret
    key_id = (current_app.config.get("RAZORPAY_KEY_ID") or "").strip()
    key_secret = (current_app.config.get("RAZORPAY_KEY_SECRET") or "").strip()
    return key_id, key_secret


def _create_razorpay_order(key_id: str, key_secret: str, user_id: int) -> dict:
    payload = json.dumps(
        {
            "amount": PREMIUM_PRICE_PAISE,
            "currency": "INR",
            "receipt": f"cnggo_u{user_id}_{secrets.token_hex(4)}",
            "notes": {"plan": "premium_monthly", "price_inr": str(PREMIUM_PRICE_INR)},
        }
    ).encode("utf-8")

    auth_token = base64.b64encode(f"{key_id}:{key_secret}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        "https://api.razorpay.com/v1/orders",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Basic {auth_token}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


@subscriptions_bp.get("/subscriptions/status")
@jwt_required
def subscription_status():
    user = g.current_user
    latest = (
        Subscription.query.filter_by(user_id=user.id)
        .order_by(Subscription.started_at.desc())
        .first()
    )
    key_id, key_secret = _razorpay_credentials()
    razorpay_ready = bool(key_id and key_secret)
    return (
        jsonify(
            {
                "current_tier": user.subscription_tier,
                "subscription": latest.to_dict() if latest else None,
                "payment_gateway_configured": razorpay_ready,
                "payment_mode": "razorpay" if razorpay_ready else "demo",
                "is_test_mode": key_id.startswith("rzp_test_") if razorpay_ready else False,
                "plan_price_inr": PREMIUM_PRICE_INR,
                "plan_price_paise": PREMIUM_PRICE_PAISE,
                "currency": "INR",
                "pricing_notice": (
                    "Razorpay checkout is active at ₹10/month."
                    if razorpay_ready
                    else "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env to process live/test Razorpay payments at ₹10/month."
                ),
            }
        ),
        200,
    )


@subscriptions_bp.post("/subscriptions/create-order")
@jwt_required
def create_subscription_order():
    user = g.current_user
    key_id, key_secret = _razorpay_credentials()

    if key_id and key_secret:
        try:
            order = _create_razorpay_order(key_id, key_secret, user.id)
        except urllib.error.HTTPError as err:
            err_body = err.read().decode("utf-8", errors="ignore")
            return (
                jsonify(
                    {
                        "error": f"Razorpay order creation failed ({err.code}). Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
                        "details": err_body[:200],
                    }
                ),
                502,
            )
        except Exception as err:
            return jsonify({"error": f"Unable to reach Razorpay API: {err}"}), 502

        return (
            jsonify(
                {
                    "mode": "razorpay",
                    "key_id": key_id,
                    "order_id": order["id"],
                    "amount": order.get("amount", PREMIUM_PRICE_PAISE),
                    "currency": order.get("currency", "INR"),
                    "plan_price_inr": PREMIUM_PRICE_INR,
                    "prefill": {
                        "name": user.name,
                        "email": user.email,
                        "contact": user.phone or "",
                    },
                }
            ),
            200,
        )

    # Fallback when Razorpay credentials are not yet configured in backend/.env
    demo_order_id = f"order_demo_{secrets.token_hex(5)}"
    return (
        jsonify(
            {
                "mode": "demo",
                "key_id": None,
                "order_id": demo_order_id,
                "amount": PREMIUM_PRICE_PAISE,
                "currency": "INR",
                "plan_price_inr": PREMIUM_PRICE_INR,
                "message": "Razorpay keys are not configured in backend/.env yet; demonstration checkout ready.",
            }
        ),
        200,
    )


@subscriptions_bp.post("/subscriptions/verify-payment")
@jwt_required
def verify_subscription_payment():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    key_id, key_secret = _razorpay_credentials()

    razorpay_order_id = (data.get("razorpay_order_id") or "").strip()
    razorpay_payment_id = (data.get("razorpay_payment_id") or "").strip()
    razorpay_signature = (data.get("razorpay_signature") or "").strip()

    if key_id and key_secret:
        if not (razorpay_order_id and razorpay_payment_id and razorpay_signature):
            return jsonify({"error": "Missing Razorpay payment verification fields"}), 400

        message = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
        expected_sig = hmac.new(
            key_secret.encode("utf-8"), message, hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(expected_sig, razorpay_signature):
            return jsonify({"error": "Invalid Razorpay payment signature"}), 400

        provider = "razorpay"
        ref = razorpay_payment_id
        note = "₹10/month (Razorpay Verified)"
    else:
        provider = "demo"
        ref = razorpay_payment_id or f"DEMO-RZP-{secrets.token_hex(4).upper()}"
        note = "₹10/month (Demo Mode - Configure Razorpay Keys)"

    now = utcnow()
    user.subscription_tier = "premium"
    sub = Subscription(
        user_id=user.id,
        plan="premium",
        status="active",
        payment_provider=provider,
        payment_reference=ref,
        pricing_note=note,
        started_at=now,
        expires_at=now + timedelta(days=30),
    )
    db.session.add(sub)
    db.session.add(
        Notification(
            user_id=user.id,
            title="CNGGo Premium Activated (₹10/month)",
            message=f"Your Premium plan is active for 30 days (Ref: {ref}).",
            category="subscription",
        )
    )
    db.session.commit()

    return (
        jsonify(
            {
                "user": user.to_dict(),
                "subscription": sub.to_dict(),
                "message": f"Premium plan (₹10/month) activated successfully (Ref: {ref}).",
            }
        ),
        200,
    )


@subscriptions_bp.post("/subscriptions/confirm-upi-qr")
@jwt_required
def confirm_upi_qr_payment():
    """Record a ₹10/month Razorpay UPI QR payment with user-submitted UTR/transaction reference."""
    user = g.current_user
    data = request.get_json(silent=True) or {}
    utr = (data.get("utr_reference") or "").strip()

    if len(utr) < 8 or len(utr) > 40:
        return (
            jsonify(
                {
                    "error": "Please enter a valid UPI Transaction / UTR Reference (8–40 characters)."
                }
            ),
            400,
        )

    now = utcnow()
    user.subscription_tier = "premium"
    sub = Subscription(
        user_id=user.id,
        plan="premium",
        status="active",
        payment_provider="razorpay_upi_qr",
        payment_reference=utr,
        pricing_note="₹10/month (Razorpay UPI QR)",
        started_at=now,
        expires_at=now + timedelta(days=30),
    )
    db.session.add(sub)
    db.session.add(
        Notification(
            user_id=user.id,
            title="CNGGo Premium Activated via UPI QR (₹10/month)",
            message=f"Your Premium plan is active for 30 days (UPI Ref: {utr}).",
            category="subscription",
        )
    )
    db.session.commit()

    return (
        jsonify(
            {
                "user": user.to_dict(),
                "subscription": sub.to_dict(),
                "message": f"Premium plan (₹10/month) activated via UPI QR (Ref: {utr}).",
            }
        ),
        200,
    )


@subscriptions_bp.post("/subscriptions/upgrade")
@jwt_required
def upgrade_subscription():
    """Backward-compatible upgrade endpoint (uses demo mode when Razorpay keys are absent)."""
    key_id, key_secret = _razorpay_credentials()
    if key_id and key_secret:
        return (
            jsonify(
                {
                    "error": "Razorpay is configured. Use /api/subscriptions/create-order and /api/subscriptions/verify-payment."
                }
            ),
            400,
        )
    return verify_subscription_payment()


@subscriptions_bp.post("/subscriptions/downgrade")
@jwt_required
def downgrade_subscription():
    user = g.current_user
    user.subscription_tier = "free"
    sub = Subscription(
        user_id=user.id,
        plan="free",
        status="active",
        payment_provider="demo",
        pricing_note="Free Tier",
    )
    db.session.add(sub)
    db.session.commit()
    return jsonify({"user": user.to_dict(), "subscription": sub.to_dict()}), 200


@subscriptions_bp.get("/notifications")
@jwt_required
def list_notifications():
    items = (
        Notification.query.filter_by(user_id=g.current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(25)
        .all()
    )
    return jsonify({"notifications": [n.to_dict() for n in items]}), 200


@subscriptions_bp.put("/notifications/<int:notification_id>/read")
@jwt_required
def mark_notification_read(notification_id):
    notif = Notification.query.filter_by(
        id=notification_id, user_id=g.current_user.id
    ).first_or_404()
    notif.is_read = True
    db.session.commit()
    return jsonify({"notification": notif.to_dict()}), 200
