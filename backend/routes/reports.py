from datetime import timedelta
from flask import Blueprint, request, jsonify, g
from extensions import db
from models import Station, DriverReport, Notification, utcnow
from utils.auth import jwt_required, roles_required
from utils.geo import classify_queue_level, estimate_wait_from_reports

reports_bp = Blueprint("reports", __name__, url_prefix="/api/reports")

VALID_STATUSES = {"open", "closed", "low_pressure", "maintenance"}


@reports_bp.post("")
@jwt_required
def create_report():
    data = request.get_json(silent=True) or {}
    station_id = data.get("station_id")
    reported_status = (data.get("reported_status") or "").strip().lower()

    if not station_id:
        return jsonify({"error": "station_id is required"}), 400
    station = Station.query.get_or_404(station_id)

    if reported_status not in VALID_STATUSES:
        return jsonify({"error": f"reported_status must be one of: {', '.join(sorted(VALID_STATUSES))}"}), 400

    try:
        queue_length = max(0, min(100, int(data.get("queue_length", 0))))
        estimated_wait = max(0, min(240, int(data.get("estimated_wait_minutes", queue_length * 2))))
    except (TypeError, ValueError):
        return jsonify({"error": "queue_length and estimated_wait_minutes must be valid numbers"}), 400

    service_disruption = bool(data.get("service_disruption", False))
    disruption_note = (data.get("disruption_note") or "").strip() or None
    comment = (data.get("comment") or "").strip() or None

    user = g.current_user
    source = "operator" if user.role == "operator" else "driver"
    now = utcnow()
    # Driver reports expire after 90 minutes; operator updates remain valid for 4 hours
    ttl_minutes = 240 if source == "operator" else 90

    report = DriverReport(
        station_id=station.id,
        user_id=user.id,
        reported_status=reported_status,
        queue_length=queue_length,
        estimated_wait_minutes=estimated_wait,
        service_disruption=service_disruption,
        disruption_note=disruption_note,
        comment=comment,
        report_source=source,
        validation_status="validated" if source == "operator" else "active",
        created_at=now,
        expires_at=now + timedelta(minutes=ttl_minutes),
    )
    db.session.add(report)
    db.session.flush()

    # Recompute station estimate from active reports
    recent_reports = (
        DriverReport.query.filter_by(station_id=station.id)
        .order_by(DriverReport.created_at.desc())
        .limit(10)
        .all()
    )
    prediction = estimate_wait_from_reports(station, recent_reports)

    station.operational_status = reported_status
    station.queue_length = prediction["queue_length"]
    station.queue_level = classify_queue_level(prediction["queue_length"])
    station.estimated_wait_minutes = prediction["estimated_wait_minutes"]
    station.wait_is_predicted = True
    station.data_source = "operator_confirmed" if source == "operator" else "crowd_sourced"
    station.last_updated_at = now

    if service_disruption:
        db.session.add(
            Notification(
                user_id=user.id,
                title=f"Disruption Logged: {station.name}",
                message=disruption_note or f"Reported status: {reported_status.replace('_', ' ')}",
                category="report",
            )
        )

    db.session.commit()
    return (
        jsonify(
            {
                "report": report.to_dict(),
                "station": station.to_dict(),
                "message": "Report submitted and station status updated",
            }
        ),
        201,
    )


@reports_bp.get("")
def list_reports():
    station_id = request.args.get("station_id", type=int)
    include_expired = request.args.get("include_expired", "true").lower() == "true"

    query = DriverReport.query.order_by(DriverReport.created_at.desc())
    if station_id:
        query = query.filter_by(station_id=station_id)

    reports = query.limit(60).all()
    if not include_expired:
        reports = [r for r in reports if not r.is_expired()]

    return jsonify({"reports": [r.to_dict() for r in reports], "total": len(reports)}), 200


@reports_bp.get("/station/<int:station_id>")
def list_station_reports(station_id):
    Station.query.get_or_404(station_id)
    reports = (
        DriverReport.query.filter_by(station_id=station_id)
        .order_by(DriverReport.created_at.desc())
        .limit(30)
        .all()
    )
    return jsonify({"reports": [r.to_dict() for r in reports], "total": len(reports)}), 200


@reports_bp.put("/<int:report_id>/validate")
@roles_required("operator", "admin")
def validate_report(report_id):
    report = DriverReport.query.get_or_404(report_id)
    data = request.get_json(silent=True) or {}
    status = (data.get("validation_status") or "validated").strip().lower()
    if status not in ("active", "validated", "flagged", "expired"):
        return jsonify({"error": "Invalid validation_status"}), 400
    report.validation_status = status
    db.session.commit()
    return jsonify({"report": report.to_dict()}), 200


@reports_bp.post("/<int:report_id>/upvote")
@jwt_required
def upvote_report(report_id):
    report = DriverReport.query.get_or_404(report_id)
    report.upvotes += 1
    db.session.commit()
    return jsonify({"report": report.to_dict()}), 200
