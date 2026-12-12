from flask import Blueprint, request, jsonify, g
from extensions import db
from models import (
    User,
    Station,
    StationOperator,
    DriverReport,
    StationVerification,
    Notification,
    utcnow,
)
from utils.auth import roles_required

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/dashboard")
@roles_required("admin")
def admin_dashboard():
    total_users = User.query.count()
    total_stations = Station.query.count()
    active_stations = Station.query.filter_by(operational_status="open").count()
    verified_stations = Station.query.filter_by(is_verified=True).count()
    pending_verifications = StationVerification.query.filter_by(status="pending").count()
    total_reports = DriverReport.query.count()

    verifications = (
        StationVerification.query.order_by(StationVerification.created_at.desc())
        .limit(20)
        .all()
    )
    recent_reports = (
        DriverReport.query.order_by(DriverReport.created_at.desc()).limit(15).all()
    )

    return (
        jsonify(
            {
                "stats": {
                    "total_users": total_users,
                    "total_stations": total_stations,
                    "active_stations": active_stations,
                    "verified_stations": verified_stations,
                    "pending_verifications": pending_verifications,
                    "total_reports": total_reports,
                },
                "verifications": [v.to_dict() for v in verifications],
                "recent_reports": [r.to_dict() for r in recent_reports],
            }
        ),
        200,
    )


@admin_bp.get("/users")
@roles_required("admin")
def list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    operators_map = {}
    for link in StationOperator.query.all():
        operators_map.setdefault(link.user_id, []).append(
            {
                "station_id": link.station_id,
                "station_name": link.station.name if link.station else None,
                "license_number": link.license_number,
            }
        )
    result = []
    for u in users:
        d = u.to_dict()
        d["assigned_stations"] = operators_map.get(u.id, [])
        result.append(d)
    return jsonify({"users": result}), 200


@admin_bp.put("/users/<int:user_id>")
@roles_required("admin")
def update_user(user_id):
    user = User.query.get_or_404(user_id)
    data = request.get_json(silent=True) or {}
    if "role" in data and data["role"] in ("driver", "operator", "admin"):
        user.role = data["role"]
    if "is_active" in data:
        user.is_active = bool(data["is_active"])
    if "subscription_tier" in data and data["subscription_tier"] in ("free", "premium"):
        user.subscription_tier = data["subscription_tier"]
    db.session.commit()
    return jsonify({"user": user.to_dict()}), 200


@admin_bp.get("/stations")
@roles_required("admin")
def admin_stations():
    stations = Station.query.order_by(Station.created_at.desc()).all()
    return jsonify({"stations": [s.to_dict(include_operator=True) for s in stations]}), 200


@admin_bp.post("/operators/assign")
@roles_required("admin")
def assign_operator():
    data = request.get_json(silent=True) or {}
    user_id = data.get("user_id")
    station_id = data.get("station_id")
    license_number = (data.get("license_number") or "OP-ASSIGNED").strip()

    user = User.query.get_or_404(user_id)
    station = Station.query.get_or_404(station_id)
    if user.role != "operator":
        user.role = "operator"

    existing = StationOperator.query.filter_by(user_id=user.id, station_id=station.id).first()
    if not existing:
        db.session.add(
            StationOperator(
                user_id=user.id,
                station_id=station.id,
                license_number=license_number,
            )
        )
        db.session.commit()

    return jsonify({"message": f"Assigned {user.name} to {station.name}"}), 200


@admin_bp.put("/stations/<int:station_id>/verify")
@roles_required("admin")
def verify_station(station_id):
    station = Station.query.get_or_404(station_id)
    data = request.get_json(silent=True) or {}
    decision = (data.get("decision") or "").strip().lower()
    review_notes = (data.get("review_notes") or "").strip()

    if decision not in ("approved", "rejected"):
        return jsonify({"error": "decision must be 'approved' or 'rejected'"}), 400

    now = utcnow()
    if decision == "approved":
        station.is_verified = True
        station.verification_status = "verified"
    else:
        station.is_verified = False
        station.verification_status = "rejected"
    station.last_updated_at = now

    pending_reqs = StationVerification.query.filter_by(
        station_id=station.id, status="pending"
    ).all()
    if pending_reqs:
        for req in pending_reqs:
            req.status = decision
            req.reviewed_by_id = g.current_user.id
            req.review_notes = review_notes or f"Marked {decision} by administrator."
            req.reviewed_at = now
            db.session.add(
                Notification(
                    user_id=req.submitted_by_id,
                    title=f"Station Verification {decision.title()}",
                    message=f"{station.name} was {decision}. {req.review_notes}",
                    category="verification",
                )
            )
    else:
        db.session.add(
            StationVerification(
                station_id=station.id,
                submitted_by_id=g.current_user.id,
                reviewed_by_id=g.current_user.id,
                status=decision,
                document_ref="ADMIN-DIRECT-REVIEW",
                review_notes=review_notes or f"Direct admin {decision}.",
                reviewed_at=now,
            )
        )

    db.session.commit()
    return (
        jsonify(
            {
                "station": station.to_dict(include_operator=True),
                "message": f"Station verification {decision}",
            }
        ),
        200,
    )
