from flask import Blueprint, jsonify
from models import Station, StationAnalytic, DriverReport

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.get("/overview")
def analytics_overview():
    stations = Station.query.all()
    analytics_rows = StationAnalytic.query.all()
    reports = DriverReport.query.all()

    # Aggregate hourly queue & wait trends across demo historical series
    hourly_map = {}
    for row in analytics_rows:
        bucket = hourly_map.setdefault(
            row.hour_bucket,
            {
                "hour": row.hour_bucket,
                "queue_sum": 0.0,
                "wait_sum": 0.0,
                "avail_sum": 0.0,
                "reports_sum": 0,
                "count": 0,
            },
        )
        bucket["queue_sum"] += row.avg_queue_length
        bucket["wait_sum"] += row.avg_wait_minutes
        bucket["avail_sum"] += row.availability_pct
        bucket["reports_sum"] += row.reports_count
        bucket["count"] += 1

    hourly_trends = []
    for hour in sorted(hourly_map.keys()):
        b = hourly_map[hour]
        c = max(1, b["count"])
        hourly_trends.append(
            {
                "hour": hour,
                "avg_queue": round(b["queue_sum"] / c, 1),
                "avg_wait_minutes": round(b["wait_sum"] / c, 1),
                "availability_pct": round(b["avail_sum"] / c, 1),
                "activity_reports": b["reports_sum"],
                "is_demo": True,
            }
        )

    station_comparison = []
    for st in stations:
        st_rows = [r for r in analytics_rows if r.station_id == st.id]
        if st_rows:
            avg_q = round(sum(r.avg_queue_length for r in st_rows) / len(st_rows), 1)
            avg_w = round(sum(r.avg_wait_minutes for r in st_rows) / len(st_rows), 1)
            avg_a = round(sum(r.availability_pct for r in st_rows) / len(st_rows), 1)
        else:
            avg_q = float(st.queue_length or 0)
            avg_w = float(st.estimated_wait_minutes or 0)
            avg_a = 100.0 if st.operational_status == "open" else 40.0

        station_comparison.append(
            {
                "station_id": st.id,
                "name": st.name.split(" - ")[0][:26],
                "full_name": st.name,
                "city": st.city,
                "operational_status": st.operational_status,
                "avg_queue": avg_q,
                "avg_wait_minutes": avg_w,
                "availability_pct": avg_a,
                "is_verified": st.is_verified,
                "is_demo": st.is_demo,
            }
        )

    status_counts = {}
    for st in stations:
        status_counts[st.operational_status] = status_counts.get(st.operational_status, 0) + 1

    status_breakdown = [
        {"status": k.replace("_", " ").title(), "count": v}
        for k, v in status_counts.items()
    ]

    return (
        jsonify(
            {
                "is_demo": True,
                "sensor_telemetry_available": False,
                "data_disclaimer": (
                    "DEMO ANALYTICS: Charts below combine crowd-sourced platform records with "
                    "sample historical trends. Live gas pressure and dispenser flow telemetry "
                    "are not yet connected (Future IoT Integration)."
                ),
                "summary": {
                    "total_stations": len(stations),
                    "verified_stations": sum(1 for s in stations if s.is_verified),
                    "open_stations": sum(1 for s in stations if s.operational_status == "open"),
                    "total_reports": len(reports),
                    "avg_estimated_wait": round(
                        sum(
                            s.estimated_wait_minutes
                            for s in stations
                            if s.estimated_wait_minutes is not None
                        )
                        / max(
                            1,
                            sum(
                                1
                                for s in stations
                                if s.estimated_wait_minutes is not None
                            ),
                        ),
                        1,
                    ),
                },
                "hourly_trends": hourly_trends,
                "station_comparison": station_comparison,
                "status_breakdown": status_breakdown,
            }
        ),
        200,
    )


@analytics_bp.get("/station/<int:station_id>")
def station_analytics(station_id):
    station = Station.query.get_or_404(station_id)
    rows = StationAnalytic.query.filter_by(station_id=station.id).all()
    reports = (
        DriverReport.query.filter_by(station_id=station.id)
        .order_by(DriverReport.created_at.desc())
        .limit(15)
        .all()
    )

    return (
        jsonify(
            {
                "station": station.to_dict(),
                "is_demo": True,
                "sensor_telemetry_available": station.sensor_connected,
                "data_disclaimer": (
                    "DEMO ANALYTICS: Historical hourly patterns are sample modeling data. "
                    "Actual sensor pressure/flow readings will appear once station IoT hardware is deployed."
                ),
                "hourly_series": [r.to_dict() for r in rows],
                "recent_reports": [r.to_dict() for r in reports],
            }
        ),
        200,
    )
