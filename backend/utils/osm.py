import json
import math
import urllib.parse
import urllib.request

HEADERS = {"User-Agent": "CNGGo-StationFinder/1.0 (Techotica-Group30)"}


def geocode_place(query: str, limit: int = 5) -> list[dict]:
    """Resolve any city, address, or region worldwide via OpenStreetMap Nominatim."""
    q = (query or "").strip()
    if not q:
        return []
    params = urllib.parse.urlencode(
        {"q": q, "format": "json", "limit": limit, "addressdetails": 1}
    )
    url = f"https://nominatim.openstreetmap.org/search?{params}"
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=6) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        results = []
        for item in raw:
            addr = item.get("address") or {}
            results.append(
                {
                    "display_name": item.get("display_name", q),
                    "city": addr.get("city")
                    or addr.get("town")
                    or addr.get("village")
                    or addr.get("state_district")
                    or q,
                    "state": addr.get("state") or addr.get("country") or "",
                    "country": addr.get("country") or "",
                    "lat": float(item["lat"]),
                    "lng": float(item["lon"]),
                }
            )
        return results
    except Exception:
        return []


def _query_photon_cng(lat: float, lng: float, radius_km: float, term: str) -> list[dict]:
    dlat = max(0.08, min(0.6, radius_km / 111.0))
    cos_lat = max(0.25, abs(math.cos(math.radians(lat))))
    dlng = max(0.08, min(0.7, radius_km / (111.0 * cos_lat)))
    bbox = f"{lng - dlng:.5f},{lat - dlat:.5f},{lng + dlng:.5f},{lat + dlat:.5f}"

    params = urllib.parse.urlencode(
        {
            "q": term,
            "bbox": bbox,
            "osm_tag": "amenity:fuel",
            "limit": 25,
        }
    )
    url = f"https://photon.komoot.io/api/?{params}"
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=7) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
    except Exception:
        return []

    items = []
    for feat in raw.get("features") or []:
        props = feat.get("properties") or {}
        coords = (feat.get("geometry") or {}).get("coordinates") or []
        if len(coords) < 2:
            continue
        el_lng, el_lat = float(coords[0]), float(coords[1])
        osm_type = props.get("osm_type", "N")
        osm_num = props.get("osm_id")
        if not osm_num:
            continue
        osm_id = f"{osm_type}/{osm_num}"

        name = props.get("name") or "CNG Fuel Station"
        addr_parts = [
            props.get("housenumber"),
            props.get("street"),
            props.get("district") or props.get("locality"),
            props.get("city") or props.get("county"),
            props.get("state"),
            props.get("country"),
        ]
        address = ", ".join(p for p in addr_parts if p) or (
            f"Coordinates {el_lat:.4f}, {el_lng:.4f}"
        )
        items.append(
            {
                "osm_id": osm_id,
                "name": name[:155],
                "address": address[:250],
                "city": (props.get("city") or props.get("county") or props.get("state") or "Global")[:75],
                "state": (props.get("state") or props.get("country") or "OpenStreetMap")[:75],
                "latitude": el_lat,
                "longitude": el_lng,
                "opening_hours": "Hours not listed on OSM",
                "phone": None,
                "facilities": "CNG Dispensing",
            }
        )
    return items


def _query_nominatim_cng(lat: float, lng: float, radius_km: float, term: str) -> list[dict]:
    dlat = max(0.08, min(0.5, radius_km / 111.0))
    cos_lat = max(0.25, abs(math.cos(math.radians(lat))))
    dlng = max(0.08, min(0.6, radius_km / (111.0 * cos_lat)))
    viewbox = f"{lng - dlng:.5f},{lat + dlat:.5f},{lng + dlng:.5f},{lat - dlat:.5f}"

    params = urllib.parse.urlencode(
        {
            "q": term,
            "format": "json",
            "limit": 20,
            "bounded": 1,
            "viewbox": viewbox,
            "addressdetails": 1,
        }
    )
    url = f"https://nominatim.openstreetmap.org/search?{params}"
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=7) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
    except Exception:
        return []

    items = []
    for el in raw:
        if el.get("class") != "amenity" and el.get("type") != "fuel":
            # Only keep fuel / amenity stations, avoid random road/suburb hits
            continue
        osm_type = (el.get("osm_type") or "node")[0].upper()
        osm_num = el.get("osm_id")
        if not osm_num:
            continue
        osm_id = f"{osm_type}/{osm_num}"
        el_lat = float(el["lat"])
        el_lng = float(el["lon"])
        addr = el.get("address") or {}
        name = el.get("name") or addr.get("amenity") or "CNG Fuel Station"
        city = (
            addr.get("city")
            or addr.get("town")
            or addr.get("village")
            or addr.get("state_district")
            or addr.get("state")
            or "Global"
        )
        state = addr.get("state") or addr.get("country") or "OpenStreetMap"
        items.append(
            {
                "osm_id": osm_id,
                "name": name[:155],
                "address": (el.get("display_name") or f"{el_lat:.4f}, {el_lng:.4f}")[:250],
                "city": city[:75],
                "state": state[:75],
                "latitude": el_lat,
                "longitude": el_lng,
                "opening_hours": "Hours not listed on OSM",
                "phone": None,
                "facilities": "CNG Dispensing",
            }
        )
    return items


def discover_osm_cng_stations(
    lat: float,
    lng: float,
    radius_km: float = 25.0,
    extra_terms: list[str] | None = None,
) -> list[dict]:
    """
    Discover real CNG stations near any (lat, lng) worldwide using OpenStreetMap
    Photon (bbox + amenity=fuel) and Nominatim (bounded viewbox) APIs.
    """
    combined = {}
    search_terms = list(extra_terms or []) + ["CNG", "metano"]
    for term in search_terms:
        for item in _query_photon_cng(lat, lng, radius_km, term):
            combined.setdefault(item["osm_id"], item)
        if not extra_terms and term == "CNG" and len(combined) >= 6:
            break

    if len(combined) < 8:
        for term in (extra_terms[:2] if extra_terms else ["CNG"]):
            for item in _query_nominatim_cng(lat, lng, radius_km, term):
                combined.setdefault(item["osm_id"], item)
        if not extra_terms and len(combined) < 3:
            for item in _query_nominatim_cng(lat, lng, radius_km, "metano"):
                combined.setdefault(item["osm_id"], item)

    return list(combined.values())
