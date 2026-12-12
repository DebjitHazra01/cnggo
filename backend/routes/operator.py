from flask import Blueprint, request, jsonify, g
from extensions import db
from models import (
    Station,
    StationOperator,
    DriverReport,
    StationAnalytic,
    StationVerification,
    utcnow,
)
from utils.auth import roles_required
from utils.geo import classify_queue_level

operator_bp = Blueprint("operator", __name__, url_prefix="/api/operator")


def _get_operator_station_ids(user_id: int):
    links = StationOperator.query.filter_by(user_id=user_id).all()
    return [link.station_id for link in links]


@operator_bp.get("/dashboard")
@roles_required("operator", "admin")
def operator_dashboard():
    user = g.current_user
    if user.role == "admin":
        stations = Station.query.all()
    else:
        station_ids = _get_operator_station_ids(user.id)
        stations = Station.query.filter(Station.id.in_(station_ids)).all() if station_ids else []

    s_ids = [s.id for s in stations]
    reports = (
        DriverReport.query.filter(DriverReport.station_id.in_(s_ids))
        .order_by(DriverReport.created_at.desc())
        .limit(25)
        .all()
        if s_ids
        else []
    )
    analytics = (
        StationAnalytic.query.filter(StationAnalytic.station_id.in_(s_ids)).all()
        if s_ids
        else []
    )

    return (
        jsonify(
            {
                "stations": [s.to_dict(include_operator=True) for s in stations],
                "recent_reports": [r.to_dict() for r in reports],
                "analytics_summary": [a.to_dict() for a in analytics],
                "analytics_notice": "Historical station analytics include DEMO sample series until live dispenser IoT telemetry is integrated.",
            }
        ),
        200,
    )


@operator_bp.put("/station/<int:station_id>")
@roles_required("operator", "admin")
def update_operator_station(station_id):
    station = Station.query.get_or_404(station_id)
    user = g.current_user

    if user.role == "operator":
        assigned = StationOperator.query.filter_by(
            user_id=user.id, station_id=station.id
        ).first()
        if not assigned:
            return (
                jsonify(
                    {
                        "error": "Forbidden: You can only manage stations assigned to your operator account."
                    }
                ),
                403,
            )

    data = request.get_json(silent=True) or {}
    if "operational_status" in data:
        status = str(data["operational_status"]).strip().lower()
        if status not in ("open", "closed", "low_pressure", "maintenance"):
            return jsonify({"error": "Invalid operational_status"}), 400
        station.operational_status = status

    if "opening_hours" in data and data["opening_hours"]:
        station.opening_hours = str(data["opening_hours"]).strip()

    if "address" in data and data["address"]:
        station.address = str(data["address"]).strip()

    if "queue_length" in data and data["queue_length"] is not None:
        q = max(0, min(100, int(data["queue_length"])))
        station.queue_length = q
        station.queue_level = classify_queue_level(q)

    if "estimated_wait_minutes" in data:
        station.estimated_wait_minutes = (
            max(0, min(240, int(data["estimated_wait_minutes"])))
            if data["estimated_wait_minutes"] is not None
            else None
        )

    if "active_dispensers" in data and data["active_dispensers"] is not None:
        station.active_dispensers = max(
            0, min(station.dispenser_count, int(data["active_dispensers"]))
        )

    if "cng_price_per_kg" in data and data["cng_price_per_kg"] is not None:
        try:
            price = float(data["cng_price_per_kg"])
            if price <= 0:
                return jsonify({"error": "cng_price_per_kg must be greater than 0"}), 400
            station.cng_price_per_kg = round(price, 2)
        except (TypeError, ValueError):
            return jsonify({"error": "cng_price_per_kg must be a valid number"}), 400

    station.data_source = "operator_confirmed"
    station.wait_is_predicted = False if data.get("estimated_wait_minutes") is not None else True
    station.last_updated_at = utcnow()
    db.session.commit()

    return (
        jsonify(
            {
                "station": station.to_dict(include_operator=True),
                "message": "Operator-confirmed station status updated",
            }
        ),
        200,
    )


@operator_bp.post("/station/<int:station_id>/request-verification")
@roles_required("operator", "admin")
def request_verification(station_id):
    station = Station.query.get_or_404(station_id)
    user = g.current_user
    if user.role == "operator":
        assigned = StationOperator.query.filter_by(
            user_id=user.id, station_id=station.id
        ).first()
        if not assigned:
            return jsonify({"error": "Forbidden: Not assigned to this station"}), 403

    data = request.get_json(silent=True) or {}
    req = StationVerification(
        station_id=station.id,
        submitted_by_id=user.id,
        status="pending",
        document_ref=data.get("document_ref", "OP-VER-REQ"),
        notes=data.get("notes", "Submitted via Station Operator Dashboard"),
    )
    station.verification_status = "pending"
    db.session.add(req)
    db.session.commit()
    return jsonify({"verification": req.to_dict(), "message": "Verification request submitted"}), 201
