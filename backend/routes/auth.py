import secrets
from flask import Blueprint, request, jsonify, g
from extensions import db
from models import (
    DriverReport,
    FavouriteStation,
    Notification,
    StationChatMessage,
    StationOperator,
    StationReview,
    StationVerification,
    Subscription,
    User,
)
from utils.auth import hash_password, verify_password, create_access_token, jwt_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "driver").strip().lower()
    phone = (data.get("phone") or "").strip() or None
    vehicle_number = (data.get("vehicle_number") or "").strip() or None
    vehicle_type = (data.get("vehicle_type") or "Commercial Cab").strip()

    if not name or len(name) < 2:
        return jsonify({"error": "Name must be at least 2 characters"}), 400
    if not email or "@" not in email:
        return jsonify({"error": "Valid email address is required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    if role not in ("driver", "operator"):
        # Public self-registration is limited to driver or operator; admin is provisioned securely
        return jsonify({"error": "Self-registration supports 'driver' or 'operator' roles"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists"}), 409

    user = User(
        name=name,
        email=email,
        phone=phone,
        password_hash=hash_password(password),
        role=role,
        vehicle_number=vehicle_number,
        vehicle_type=vehicle_type,
        subscription_tier="free",
    )
    db.session.add(user)
    db.session.flush()

    db.session.add(
        Subscription(
            user_id=user.id,
            plan="free",
            status="active",
            payment_provider="demo",
            pricing_note="Free Tier",
        )
    )
    db.session.add(
        Notification(
            user_id=user.id,
            title="Account Created",
            message=f"Welcome to CNGGo, {name}! Start exploring nearby verified stations.",
            category="system",
        )
    )
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(user.password_hash, password):
        return jsonify({"error": "Invalid email or password"}), 401
    if not user.is_active:
        return jsonify({"error": "This account has been deactivated by an administrator"}), 403

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 200


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not email or "@" not in email:
        return jsonify({"error": "Valid email address is required"}), 400

    user = User.query.filter_by(email=email).first()
    demo_reset_code = secrets.token_hex(3).upper() if user else None
    return (
        jsonify(
            {
                "message": "If an account exists for this email, a password reset instruction has been generated (Demo Mode).",
                "demo_mode": True,
                "demo_reset_reference": demo_reset_code,
            }
        ),
        200,
    )


@auth_bp.get("/profile")
@jwt_required
def get_profile():
    user = g.current_user
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()
    return jsonify({"user": user.to_dict(), "unread_notifications": unread_count}), 200


@auth_bp.put("/profile")
@jwt_required
def update_profile():
    user = g.current_user
    data = request.get_json(silent=True) or {}

    if "name" in data and (data["name"] or "").strip():
        user.name = data["name"].strip()
    if "phone" in data:
        user.phone = (data["phone"] or "").strip() or None
    if "vehicle_number" in data:
        user.vehicle_number = (data["vehicle_number"] or "").strip() or None
    if "vehicle_type" in data and (data["vehicle_type"] or "").strip():
        user.vehicle_type = data["vehicle_type"].strip()

    db.session.commit()
    return jsonify({"user": user.to_dict()}), 200


@auth_bp.delete("/account")
@jwt_required
def delete_account():
    user = g.current_user
    DriverReport.query.filter_by(user_id=user.id).delete()
    StationOperator.query.filter_by(user_id=user.id).delete()
    FavouriteStation.query.filter_by(user_id=user.id).delete()
    Subscription.query.filter_by(user_id=user.id).delete()
    Notification.query.filter_by(user_id=user.id).delete()
    StationReview.query.filter_by(user_id=user.id).delete()
    StationChatMessage.query.filter_by(user_id=user.id).delete()
    StationVerification.query.filter_by(submitted_by_id=user.id).delete()
    StationVerification.query.filter_by(reviewed_by_id=user.id).update(
        {"reviewed_by_id": None}
    )
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": "Account and personal data deleted permanently."}), 200
