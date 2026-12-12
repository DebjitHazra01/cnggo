import math
from datetime import datetime, timezone


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in kilometers between two coordinates."""
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)

    a = (
        math.sin(dphi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(r * c, 2)


def classify_queue_level(queue_length):
    if queue_length is None:
        return "unknown"
    if queue_length <= 4:
        return "low"
    if queue_length <= 10:
        return "moderate"
    return "high"


def estimate_wait_from_reports(station, active_reports, historical_avg_wait=None):
    """
    Queue Estimation Engine:
    Combines active non-expired driver/operator reports with historical baseline.
    Explicitly returns prediction metadata rather than claiming live sensor truth.
    """
    if station.operational_status in ("closed", "maintenance"):
        return {
            "estimated_wait_minutes": None,
            "queue_length": 0,
            "is_prediction": True,
            "confidence": "high" if station.data_source == "operator_confirmed" else "medium",
            "basis": f"Station marked {station.operational_status.replace('_', ' ')}",
        }

    valid_reports = [r for r in active_reports if not r.is_expired() and r.validation_status != "flagged"]
    if valid_reports:
        # Weight operator reports higher and newer reports higher
        weighted_wait_sum = 0.0
        weighted_queue_sum = 0.0
        total_weight = 0.0
        now = datetime.now(timezone.utc)
        for rep in valid_reports:
            created = rep.created_at
            if created.tzinfo is None:
                created = created.replace(tzinfo=timezone.utc)
            age_mins = max(1.0, (now - created).total_seconds() / 60.0)
            recency_weight = max(0.25, 1.0 - (age_mins / 120.0))
            role_weight = 1.8 if rep.report_source == "operator" else 1.0
            w = recency_weight * role_weight
            weighted_wait_sum += rep.estimated_wait_minutes * w
            weighted_queue_sum += rep.queue_length * w
            total_weight += w

        est_wait = round(weighted_wait_sum / total_weight)
        est_queue = round(weighted_queue_sum / total_weight)
        if historical_avg_wait is not None and len(valid_reports) < 2:
            est_wait = round((est_wait * 0.7) + (historical_avg_wait * 0.3))

        return {
            "estimated_wait_minutes": max(0, est_wait),
            "queue_length": max(0, est_queue),
            "is_prediction": True,
            "confidence": "high" if len(valid_reports) >= 3 else "medium",
            "basis": f"Weighted estimate from {len(valid_reports)} active report(s)",
        }

    if historical_avg_wait is not None:
        return {
            "estimated_wait_minutes": round(historical_avg_wait),
            "queue_length": station.queue_length if station.queue_length is not None else 5,
            "is_prediction": True,
            "confidence": "low",
            "basis": "Historical demo baseline (no recent live reports)",
        }

    return {
        "estimated_wait_minutes": station.estimated_wait_minutes,
        "queue_length": station.queue_length,
        "is_prediction": True,
        "confidence": "low",
        "basis": "Last recorded station baseline",
    }


def compute_recommendation_score(
    station_dict: dict,
    distance_km: float | None,
    mode: str = "balanced",
) -> dict:
    """
    Intelligent Refuelling Recommendation:
    Configurable scoring across operational status, distance, reported queue/wait,
    verification status, and data freshness.
    """
    status = station_dict.get("operational_status", "unknown")
    if status in ("closed", "maintenance"):
        return {
            "score": 5,
            "reason": f"Currently unavailable ({status.replace('_', ' ')})",
        }

    # Configurable weights
    if mode == "fastest":
        w_dist, w_wait, w_status, w_fresh = 0.25, 0.50, 0.15, 0.10
    elif mode == "closest":
        w_dist, w_wait, w_status, w_fresh = 0.55, 0.20, 0.15, 0.10
    else:
        w_dist, w_wait, w_status, w_fresh = 0.35, 0.35, 0.18, 0.12

    # Distance score (0-100, 0km=100, >=20km=10)
    dist = distance_km if distance_km is not None else 5.0
    dist_score = max(10.0, 100.0 - (dist * 4.5))

    # Wait score (0-100, 0m=100, >=45m=10)
    wait = station_dict.get("estimated_wait_minutes")
    wait_val = wait if wait is not None else 15
    wait_score = max(10.0, 100.0 - (wait_val * 2.0))

    # Status + verification score
    status_score = 100.0 if status == "open" else (55.0 if status == "low_pressure" else 35.0)
    if station_dict.get("is_verified"):
        status_score = min(100.0, status_score + 10.0)
    else:
        status_score = max(20.0, status_score - 15.0)

    # Freshness score
    fresh_status = station_dict.get("freshness", {}).get("status", "stale")
    fresh_score = 100.0 if fresh_status == "fresh" else (70.0 if fresh_status == "aging" else 35.0)

    total = round(
        dist_score * w_dist
        + wait_score * w_wait
        + status_score * w_status
        + fresh_score * w_fresh
    )

    reasons = []
    if status == "open":
        reasons.append("Open")
    elif status == "low_pressure":
        reasons.append("Low pressure")
    if distance_km is not None:
        reasons.append(f"{distance_km} km away")
    if wait is not None:
        reasons.append(f"~{wait}m est. wait")
    if station_dict.get("is_verified"):
        reasons.append("Verified")

    return {
        "score": max(0, min(100, total)),
        "reason": " • ".join(reasons) if reasons else "Standard match",
    }
