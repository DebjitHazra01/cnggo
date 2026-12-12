from datetime import timedelta
from flask import Blueprint, request, jsonify, g, current_app
from extensions import db
from models import (
    Station,
    FavouriteStation,
    DriverReport,
    StationVerification,
    StationReview,
    StationChatMessage,
    utcnow,
)
from utils.auth import jwt_required, roles_required, get_optional_user
from utils.geo import (
    haversine_km,
    classify_queue_level,
    compute_recommendation_score,
    estimate_wait_from_reports,
)
from utils.osm import geocode_place, discover_osm_cng_stations

stations_bp = Blueprint("stations", __name__, url_prefix="/api/stations")


def _serialize_station_for_list(station, lat=None, lng=None, rec_mode="balanced", fav_ids=None):
    data = station.to_dict()
    dist = None
    if lat is not None and lng is not None:
        dist = haversine_km(lat, lng, station.latitude, station.longitude)
    data["distance_km"] = dist
    rec = compute_recommendation_score(data, dist, mode=rec_mode)
    data["recommendation_score"] = rec["score"]
    data["recommendation_reason"] = rec["reason"]
    data["is_favourite"] = (station.id in fav_ids) if fav_ids is not None else False
    active_count = sum(1 for r in station.reports.all() if not r.is_expired() and r.validation_status != "flagged")
    data["active_reports_count"] = active_count
    return data


@stations_bp.get("")
def list_stations():
    search = (request.args.get("search") or "").strip().lower()
    status = (request.args.get("status") or "").strip().lower()
    verified_only = request.args.get("verified_only", "").lower() == "true"
    sort_by = (request.args.get("sort") or "recommended").lower()
    rec_mode = (request.args.get("mode") or "balanced").lower()
    keywords_raw = (request.args.get("keywords") or "").strip().lower()
    keywords = [k.strip() for k in keywords_raw.split(",") if k.strip()]

    lat = request.args.get("lat", type=float)
    lng = request.args.get("lng", type=float)

    user = get_optional_user()
    fav_ids = (
        {f.station_id for f in FavouriteStation.query.filter_by(user_id=user.id).all()}
        if user
        else set()
    )

    query = Station.query
    if status and status != "all":
        query = query.filter_by(operational_status=status)
    if verified_only:
        query = query.filter_by(is_verified=True)

    stations = query.all()
    if search:
        stations = [
            s
            for s in stations
            if search in s.name.lower()
            or search in s.address.lower()
            or search in s.city.lower()
        ]
    if keywords:
        stations = [
            s
            for s in stations
            if any(
                kw in s.name.lower() or kw in s.address.lower() or kw in s.city.lower()
                for kw in keywords
            )
        ]

    items = [_serialize_station_for_list(s, lat, lng, rec_mode, fav_ids) for s in stations]

    if sort_by == "distance" and lat is not None and lng is not None:
        items.sort(key=lambda x: (x["distance_km"] if x["distance_km"] is not None else 9999))
    elif sort_by == "wait":
        items.sort(
            key=lambda x: (
                x["estimated_wait_minutes"]
                if x["estimated_wait_minutes"] is not None
                else 9999
            )
        )
    else:
        items.sort(key=lambda x: x["recommendation_score"], reverse=True)

    return jsonify({"stations": items, "total": len(items), "demo_notice": "Station locations are real BGCL/MGL/OMC outlets; predicted wait times use sample baseline & community reports."}), 200


@stations_bp.get("/geocode")
def geocode_location():
    q = (request.args.get("q") or "").strip()
    if len(q) < 2:
        return jsonify({"results": []}), 200
    results = geocode_place(q, limit=5)
    return jsonify({"results": results}), 200


def _import_osm_stations(
    lat: float, lng: float, radius_km: float, extra_terms: list[str] | None = None
) -> int:
    discovered = discover_osm_cng_stations(
        lat, lng, radius_km=min(radius_km, 35.0), extra_terms=extra_terms
    )
    if not discovered:
        return 0
    existing_stations = Station.query.all()
    existing_osm_ids = {s.osm_id for s in existing_stations if s.osm_id}
    added = 0
    now = utcnow()
    for item in discovered:
        if item["osm_id"] in existing_osm_ids:
            continue
        # Skip if an already-curated station is within 80 meters
        too_close = any(
            haversine_km(item["latitude"], item["longitude"], s.latitude, s.longitude) < 0.08
            for s in existing_stations
        )
        if too_close:
            continue
        st = Station(
            osm_id=item["osm_id"],
            name=item["name"],
            address=item["address"],
            city=item["city"],
            state=item["state"],
            latitude=item["latitude"],
            longitude=item["longitude"],
            operational_status="unknown",
            opening_hours=item["opening_hours"],
            queue_length=None,
            queue_level="unknown",
            estimated_wait_minutes=None,
            wait_is_predicted=True,
            data_source="osm_directory",
            is_verified=False,
            verification_status="pending",
            is_demo=False,
            reported_pressure="Not reported",
            phone=item["phone"],
            facilities=item["facilities"],
            dispenser_count=4,
            active_dispensers=4,
            last_updated_at=now,
        )
        db.session.add(st)
        existing_stations.append(st)
        existing_osm_ids.add(item["osm_id"])
        added += 1
    if added > 0:
        db.session.commit()
    return added


@stations_bp.get("/nearby")
def nearby_stations():
    lat = request.args.get("lat", default=19.0760, type=float)
    lng = request.args.get("lng", default=72.8777, type=float)
    radius_km = request.args.get("radius_km", default=25.0, type=float)
    status = (request.args.get("status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()
    rec_mode = (request.args.get("mode") or "balanced").lower()
    discover_param = (request.args.get("discover") or "auto").strip().lower()
    brand_terms_raw = (request.args.get("brand_terms") or "").strip()
    brand_terms = [b.strip() for b in brand_terms_raw.split(",") if b.strip()]

    user = get_optional_user()
    fav_ids = (
        {f.station_id for f in FavouriteStation.query.filter_by(user_id=user.id).all()}
        if user
        else set()
    )

    stations = Station.query.all()
    local_count = sum(
        1 for s in stations if haversine_km(lat, lng, s.latitude, s.longitude) <= min(radius_km, 40.0)
    )

    discovered_count = 0
    should_discover = (
        not current_app.config.get("TESTING")
        and radius_km < 5000
        and (discover_param == "true" or (discover_param == "auto" and local_count < 2))
    )
    if should_discover:
        discovered_count = _import_osm_stations(lat, lng, radius_km, extra_terms=brand_terms or None)
        if discovered_count > 0:
            stations = Station.query.all()

    results = []
    for s in stations:
        if status and status != "all" and s.operational_status != status:
            continue
        if search and (
            search not in s.name.lower()
            and search not in s.address.lower()
            and search not in s.city.lower()
            and search not in s.state.lower()
        ):
            continue
        item = _serialize_station_for_list(s, lat, lng, rec_mode, fav_ids)
        if item["distance_km"] is None or item["distance_km"] <= radius_km:
            results.append(item)

    results.sort(key=lambda x: x["recommendation_score"], reverse=True)
    recommended = results[0] if results else None
    return (
        jsonify(
            {
                "origin": {"latitude": lat, "longitude": lng},
                "radius_km": radius_km,
                "discovered_count": discovered_count,
                "recommended_station": recommended,
                "stations": results,
                "total": len(results),
            }
        ),
        200,
    )


@stations_bp.get("/favourites")
@jwt_required
def list_favourites():
    favs = FavouriteStation.query.filter_by(user_id=g.current_user.id).all()
    station_ids = [f.station_id for f in favs]
    stations = Station.query.filter(Station.id.in_(station_ids)).all() if station_ids else []
    return jsonify({"stations": [s.to_dict() for s in stations]}), 200


@stations_bp.post("/<int:station_id>/favourite")
@jwt_required
def add_favourite(station_id):
    station = Station.query.get_or_404(station_id)
    existing = FavouriteStation.query.filter_by(
        user_id=g.current_user.id, station_id=station.id
    ).first()
    if not existing:
        db.session.add(FavouriteStation(user_id=g.current_user.id, station_id=station.id))
        db.session.commit()
    return jsonify({"message": "Added to favourite stations", "station_id": station.id}), 200


@stations_bp.delete("/<int:station_id>/favourite")
@jwt_required
def remove_favourite(station_id):
    existing = FavouriteStation.query.filter_by(
        user_id=g.current_user.id, station_id=station_id
    ).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
    return jsonify({"message": "Removed from favourite stations", "station_id": station_id}), 200


@stations_bp.get("/<int:station_id>")
def get_station(station_id):
    station = Station.query.get_or_404(station_id)
    lat = request.args.get("lat", type=float)
    lng = request.args.get("lng", type=float)

    user = get_optional_user()
    is_fav = False
    if user:
        is_fav = (
            FavouriteStation.query.filter_by(
                user_id=user.id, station_id=station.id
            ).first()
            is not None
        )

    all_reports = (
        DriverReport.query.filter_by(station_id=station.id)
        .order_by(DriverReport.created_at.desc())
        .limit(20)
        .all()
    )
    active_reports = [r for r in all_reports if not r.is_expired() and r.validation_status != "flagged"]
    prediction = estimate_wait_from_reports(station, active_reports)

    data = station.to_dict(include_operator=True)
    data["distance_km"] = haversine_km(lat, lng, station.latitude, station.longitude) if (lat is not None and lng is not None) else None
    data["is_favourite"] = is_fav
    data["queue_prediction"] = prediction
    data["reports"] = [r.to_dict() for r in all_reports]
    data["operator_confirmed_reports"] = [r.to_dict() for r in all_reports if r.report_source == "operator"]
    data["driver_reported_updates"] = [r.to_dict() for r in all_reports if r.report_source == "driver"]

    # Community reviews & ratings
    reviews = (
        StationReview.query.filter_by(station_id=station.id)
        .order_by(StationReview.created_at.desc())
        .limit(20)
        .all()
    )
    data["reviews"] = [rv.to_dict() for rv in reviews]
    data["review_count"] = len(reviews)
    data["average_rating"] = (
        round(sum(rv.rating for rv in reviews) / len(reviews), 1) if reviews else None
    )

    # Station live chat feed
    chats = (
        StationChatMessage.query.filter_by(station_id=station.id)
        .order_by(StationChatMessage.created_at.asc())
        .limit(40)
        .all()
    )
    data["chat_messages"] = [c.to_dict() for c in chats]

    # Nearby alternative stations
    other_stations = Station.query.filter(Station.id != station.id).all()
    alts = []
    for other in other_stations:
        d_km = haversine_km(station.latitude, station.longitude, other.latitude, other.longitude)
        alts.append(
            {
                "id": other.id,
                "name": other.name,
                "address": other.address,
                "city": other.city,
                "distance_km": d_km,
                "operational_status": other.operational_status,
                "cng_price_per_kg": other.cng_price_per_kg,
                "estimated_wait_minutes": other.estimated_wait_minutes,
            }
        )
    alts.sort(key=lambda x: x["distance_km"])
    data["nearby_alternatives"] = alts[:4]

    return jsonify({"station": data}), 200


@stations_bp.post("/<int:station_id>/quick-availability")
@jwt_required
def quick_availability(station_id):
    station = Station.query.get_or_404(station_id)
    data = request.get_json(silent=True) or {}
    choice = (data.get("availability") or "").strip().lower()
    if choice not in ("available", "out_of_stock"):
        return jsonify({"error": "availability must be 'available' or 'out_of_stock'"}), 400

    now = utcnow()
    user = g.current_user
    source = "operator" if user.role == "operator" else "driver"
    new_status = "open" if choice == "available" else "closed"
    est_wait = (station.estimated_wait_minutes or 10) if choice == "available" else 0
    q_len = (station.queue_length or 3) if choice == "available" else 0

    rep = DriverReport(
        station_id=station.id,
        user_id=user.id,
        reported_status=new_status,
        queue_length=q_len,
        estimated_wait_minutes=est_wait,
        service_disruption=(choice == "out_of_stock"),
        disruption_note="Reported out of stock via quick poll" if choice == "out_of_stock" else None,
        comment="Quick availability check: CNG is available" if choice == "available" else "Quick availability check: Out of stock",
        report_source=source,
        validation_status="validated" if source == "operator" else "active",
        created_at=now,
        expires_at=now + timedelta(minutes=90),
    )
    db.session.add(rep)
    station.operational_status = new_status
    station.reported_pressure = "Normal" if choice == "available" else "Unavailable"
    station.data_source = "operator_confirmed" if source == "operator" else "crowd_sourced"
    station.last_updated_at = now
    db.session.commit()
    return jsonify({"station": station.to_dict(), "report": rep.to_dict(), "message": "Availability updated"}), 201


@stations_bp.post("/<int:station_id>/navigate")
def track_navigation(station_id):
    station = Station.query.get_or_404(station_id)
    station.navigation_count = (station.navigation_count or 0) + 1
    db.session.commit()
    return jsonify({"navigation_count": station.navigation_count}), 200


@stations_bp.post("/<int:station_id>/reviews")
@jwt_required
def create_review(station_id):
    station = Station.query.get_or_404(station_id)
    data = request.get_json(silent=True) or {}
    try:
        rating = int(data.get("rating", 5))
    except (TypeError, ValueError):
        return jsonify({"error": "rating must be 1 to 5"}), 400
    rating = max(1, min(5, rating))
    comment = (data.get("comment") or "").strip()
    if len(comment) < 3:
        return jsonify({"error": "Please enter a brief review comment"}), 400

    rv = StationReview(
        station_id=station.id,
        user_id=g.current_user.id,
        rating=rating,
        comment=comment,
    )
    db.session.add(rv)
    db.session.commit()
    return jsonify({"review": rv.to_dict()}), 201


@stations_bp.get("/<int:station_id>/chat")
def list_chat(station_id):
    Station.query.get_or_404(station_id)
    chats = (
        StationChatMessage.query.filter_by(station_id=station_id)
        .order_by(StationChatMessage.created_at.asc())
        .limit(50)
        .all()
    )
    return jsonify({"messages": [c.to_dict() for c in chats]}), 200


@stations_bp.post("/<int:station_id>/chat")
@jwt_required
def post_chat(station_id):
    station = Station.query.get_or_404(station_id)
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Message cannot be empty"}), 400

    msg = StationChatMessage(
        station_id=station.id,
        user_id=g.current_user.id,
        message=message[:500],
    )
    db.session.add(msg)
    db.session.commit()
    return jsonify({"message": msg.to_dict()}), 201


@stations_bp.post("")
@roles_required("operator", "admin")
def create_station():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    address = (data.get("address") or "").strip()
    city = (data.get("city") or "Mumbai").strip()
    state = (data.get("state") or "Maharashtra").strip()

    try:
        latitude = float(data.get("latitude"))
        longitude = float(data.get("longitude"))
    except (TypeError, ValueError):
        return jsonify({"error": "Valid latitude and longitude are required"}), 400

    if not name or not address:
        return jsonify({"error": "Station name and address are required"}), 400

    queue_len = data.get("queue_length")
    if queue_len is not None:
        queue_len = max(0, int(queue_len))

    is_admin = g.current_user.role == "admin"
    station = Station(
        name=name,
        address=address,
        city=city,
        state=state,
        latitude=latitude,
        longitude=longitude,
        operational_status=data.get("operational_status", "open"),
        opening_hours=data.get("opening_hours", "06:00 AM - 11:00 PM"),
        queue_length=queue_len,
        queue_level=classify_queue_level(queue_len),
        estimated_wait_minutes=data.get("estimated_wait_minutes"),
        wait_is_predicted=True,
        data_source="operator_confirmed" if g.current_user.role == "operator" else "demo_seed",
        is_verified=is_admin,
        verification_status="verified" if is_admin else "pending",
        is_demo=bool(data.get("is_demo", False)),
        dispenser_count=max(1, int(data.get("dispenser_count", 4))),
        active_dispensers=max(0, int(data.get("active_dispensers", 4))),
        cng_price_per_kg=(
            round(float(data["cng_price_per_kg"]), 2)
            if data.get("cng_price_per_kg") is not None
            else None
        ),
        last_updated_at=utcnow(),
    )
    db.session.add(station)
    db.session.flush()

    if not is_admin:
        db.session.add(
            StationVerification(
                station_id=station.id,
                submitted_by_id=g.current_user.id,
                status="pending",
                document_ref=data.get("document_ref", "OP-SUBMITTED"),
                notes="New station submitted for admin verification.",
            )
        )

    db.session.commit()
    return jsonify({"station": station.to_dict(), "message": "Station created successfully"}), 201


@stations_bp.put("/<int:station_id>")
@roles_required("operator", "admin")
def update_station(station_id):
    station = Station.query.get_or_404(station_id)
    user = g.current_user
    if user.role == "operator":
        assigned = station.operators.filter_by(user_id=user.id).first()
        if not assigned:
            return jsonify({"error": "Not authorized to manage this station"}), 403

    data = request.get_json(silent=True) or {}
    for field in ("name", "address", "city", "state", "opening_hours", "operational_status"):
        if field in data and data[field] is not None:
            setattr(station, field, str(data[field]).strip())

    if "queue_length" in data and data["queue_length"] is not None:
        q = max(0, int(data["queue_length"]))
        station.queue_length = q
        station.queue_level = classify_queue_level(q)
    if "estimated_wait_minutes" in data:
        station.estimated_wait_minutes = (
            max(0, int(data["estimated_wait_minutes"]))
            if data["estimated_wait_minutes"] is not None
            else None
        )
    if "dispenser_count" in data and data["dispenser_count"] is not None:
        station.dispenser_count = max(1, int(data["dispenser_count"]))
    if "active_dispensers" in data and data["active_dispensers"] is not None:
        station.active_dispensers = max(0, min(station.dispenser_count, int(data["active_dispensers"])))
    if "cng_price_per_kg" in data and data["cng_price_per_kg"] is not None:
        station.cng_price_per_kg = round(max(1.0, float(data["cng_price_per_kg"])), 2)

    station.data_source = "operator_confirmed" if user.role == "operator" else station.data_source
    station.last_updated_at = utcnow()
    db.session.commit()
    return jsonify({"station": station.to_dict(), "message": "Station updated"}), 200


@stations_bp.delete("/<int:station_id>")
@roles_required("admin")
def delete_station(station_id):
    station = Station.query.get_or_404(station_id)
    db.session.delete(station)
    db.session.commit()
    return jsonify({"message": "Station deleted"}), 200
