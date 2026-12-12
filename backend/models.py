from datetime import datetime, timezone
from extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(30), nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default="driver")  # driver | operator | admin
    vehicle_number = db.Column(db.String(40), nullable=True)
    vehicle_type = db.Column(db.String(60), nullable=True, default="Commercial Cab")
    subscription_tier = db.Column(db.String(30), nullable=False, default="free")  # free | premium
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    reports = db.relationship("DriverReport", back_populates="user", lazy="dynamic")
    operator_links = db.relationship("StationOperator", back_populates="user", lazy="dynamic")
    favourites = db.relationship("FavouriteStation", back_populates="user", lazy="dynamic")
    subscriptions = db.relationship("Subscription", back_populates="user", lazy="dynamic")
    notifications = db.relationship("Notification", back_populates="user", lazy="dynamic")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "role": self.role,
            "vehicle_number": self.vehicle_number,
            "vehicle_type": self.vehicle_type,
            "subscription_tier": self.subscription_tier,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Station(db.Model):
    __tablename__ = "stations"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(160), nullable=False)
    address = db.Column(db.String(255), nullable=False)
    city = db.Column(db.String(80), nullable=False, default="Mumbai")
    state = db.Column(db.String(80), nullable=False, default="Maharashtra")
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    operational_status = db.Column(
        db.String(30), nullable=False, default="open"
    )  # open | closed | low_pressure | maintenance | unknown
    opening_hours = db.Column(db.String(120), nullable=False, default="06:00 AM - 11:00 PM")
    queue_length = db.Column(db.Integer, nullable=True)  # number of vehicles reported/confirmed
    queue_level = db.Column(db.String(30), nullable=False, default="moderate")  # low | moderate | high | unknown
    estimated_wait_minutes = db.Column(db.Integer, nullable=True)
    wait_is_predicted = db.Column(db.Boolean, nullable=False, default=True)
    data_source = db.Column(
        db.String(40), nullable=False, default="demo_seed"
    )  # operator_confirmed | crowd_sourced | demo_seed
    is_verified = db.Column(db.Boolean, nullable=False, default=False)
    verification_status = db.Column(
        db.String(30), nullable=False, default="pending"
    )  # verified | pending | rejected | demo
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    sensor_connected = db.Column(db.Boolean, nullable=False, default=False)
    dispenser_count = db.Column(db.Integer, nullable=False, default=4)
    active_dispensers = db.Column(db.Integer, nullable=False, default=4)
    cng_price_per_kg = db.Column(db.Float, nullable=True)
    station_type = db.Column(db.String(40), nullable=False, default="Online")
    reported_pressure = db.Column(db.String(30), nullable=False, default="Normal")
    phone = db.Column(db.String(40), nullable=True)
    facilities = db.Column(db.Text, nullable=True)
    navigation_count = db.Column(db.Integer, nullable=False, default=0)
    osm_id = db.Column(db.String(64), unique=True, nullable=True, index=True)
    last_updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    operators = db.relationship("StationOperator", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")
    reports = db.relationship("DriverReport", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")
    verifications = db.relationship("StationVerification", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")
    favourites = db.relationship("FavouriteStation", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")
    analytics = db.relationship("StationAnalytic", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")
    reviews = db.relationship("StationReview", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")
    chat_messages = db.relationship("StationChatMessage", back_populates="station", lazy="dynamic", cascade="all, delete-orphan")

    def freshness_info(self):
        now = utcnow()
        updated = self.last_updated_at
        if updated is None:
            return {"status": "stale", "minutes_ago": None, "label": "Update time unknown"}
        if updated.tzinfo is None:
            updated = updated.replace(tzinfo=timezone.utc)
        minutes = max(0, int((now - updated).total_seconds() // 60))
        if minutes <= 30:
            status = "fresh"
            label = f"Updated {minutes}m ago" if minutes > 0 else "Updated just now"
        elif minutes <= 120:
            status = "aging"
            label = f"Updated {minutes}m ago"
        else:
            hours = minutes // 60
            status = "stale"
            label = f"Stale ({hours}h ago)"
        return {"status": status, "minutes_ago": minutes, "label": label}

    def to_dict(self, include_operator=False):
        freshness = self.freshness_info()
        data = {
            "id": self.id,
            "name": self.name,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "operational_status": self.operational_status,
            "opening_hours": self.opening_hours,
            "queue_length": self.queue_length,
            "queue_level": self.queue_level,
            "estimated_wait_minutes": self.estimated_wait_minutes,
            "wait_is_predicted": self.wait_is_predicted,
            "data_source": self.data_source,
            "is_verified": self.is_verified,
            "verification_status": self.verification_status,
            "is_demo": self.is_demo,
            "sensor_connected": self.sensor_connected,
            "sensor_notice": (
                "Live IoT telemetry connected"
                if self.sensor_connected
                else "No live pressure/flow sensors installed (future IoT integration)"
            ),
            "dispenser_count": self.dispenser_count,
            "active_dispensers": self.active_dispensers,
            "cng_price_per_kg": self.cng_price_per_kg,
            "price_unit": "₹/kg",
            "station_type": self.station_type,
            "reported_pressure": self.reported_pressure,
            "phone": self.phone,
            "facilities": [f.strip() for f in (self.facilities or "").split(",") if f.strip()],
            "navigation_count": self.navigation_count,
            "osm_id": self.osm_id,
            "last_updated_at": self.last_updated_at.isoformat() if self.last_updated_at else None,
            "freshness": freshness,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_operator:
            op_links = self.operators.all()
            data["operators"] = [
                {
                    "id": link.user.id,
                    "name": link.user.name,
                    "email": link.user.email,
                    "license_number": link.license_number,
                }
                for link in op_links
                if link.user
            ]
        return data


class StationOperator(db.Model):
    __tablename__ = "station_operators"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False)
    license_number = db.Column(db.String(80), nullable=True)
    is_primary = db.Column(db.Boolean, nullable=False, default=True)
    assigned_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="operator_links")
    station = db.relationship("Station", back_populates="operators")

    __table_args__ = (
        db.UniqueConstraint("user_id", "station_id", name="uq_operator_station"),
    )


class DriverReport(db.Model):
    __tablename__ = "driver_reports"

    id = db.Column(db.Integer, primary_key=True)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    reported_status = db.Column(db.String(30), nullable=False)  # open | closed | low_pressure | maintenance
    queue_length = db.Column(db.Integer, nullable=False, default=0)
    estimated_wait_minutes = db.Column(db.Integer, nullable=False, default=0)
    service_disruption = db.Column(db.Boolean, nullable=False, default=False)
    disruption_note = db.Column(db.String(255), nullable=True)
    comment = db.Column(db.Text, nullable=True)
    report_source = db.Column(db.String(30), nullable=False, default="driver")  # driver | operator
    validation_status = db.Column(db.String(30), nullable=False, default="active")  # active | validated | flagged | expired
    upvotes = db.Column(db.Integer, nullable=False, default=0)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    station = db.relationship("Station", back_populates="reports")
    user = db.relationship("User", back_populates="reports")

    def is_expired(self):
        now = utcnow()
        exp = self.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        return now > exp

    def to_dict(self):
        expired = self.is_expired()
        return {
            "id": self.id,
            "station_id": self.station_id,
            "station_name": self.station.name if self.station else None,
            "user_id": self.user_id,
            "reporter_name": self.user.name if self.user else "Driver",
            "reporter_role": self.user.role if self.user else "driver",
            "reported_status": self.reported_status,
            "queue_length": self.queue_length,
            "estimated_wait_minutes": self.estimated_wait_minutes,
            "service_disruption": self.service_disruption,
            "disruption_note": self.disruption_note,
            "comment": self.comment,
            "report_source": self.report_source,
            "validation_status": "expired" if expired and self.validation_status == "active" else self.validation_status,
            "is_expired": expired,
            "upvotes": self.upvotes,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class StationVerification(db.Model):
    __tablename__ = "station_verifications"

    id = db.Column(db.Integer, primary_key=True)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False)
    submitted_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    reviewed_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    status = db.Column(db.String(30), nullable=False, default="pending")  # pending | approved | rejected
    document_ref = db.Column(db.String(160), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    review_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    reviewed_at = db.Column(db.DateTime(timezone=True), nullable=True)

    station = db.relationship("Station", back_populates="verifications")
    submitted_by = db.relationship("User", foreign_keys=[submitted_by_id])
    reviewed_by = db.relationship("User", foreign_keys=[reviewed_by_id])

    def to_dict(self):
        return {
            "id": self.id,
            "station_id": self.station_id,
            "station_name": self.station.name if self.station else None,
            "station_city": self.station.city if self.station else None,
            "submitted_by_id": self.submitted_by_id,
            "submitted_by_name": self.submitted_by.name if self.submitted_by else None,
            "reviewed_by_id": self.reviewed_by_id,
            "reviewed_by_name": self.reviewed_by.name if self.reviewed_by else None,
            "status": self.status,
            "document_ref": self.document_ref,
            "notes": self.notes,
            "review_notes": self.review_notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "reviewed_at": self.reviewed_at.isoformat() if self.reviewed_at else None,
        }


class FavouriteStation(db.Model):
    __tablename__ = "favourite_stations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="favourites")
    station = db.relationship("Station", back_populates="favourites")

    __table_args__ = (
        db.UniqueConstraint("user_id", "station_id", name="uq_user_fav_station"),
    )


class Subscription(db.Model):
    __tablename__ = "subscriptions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    plan = db.Column(db.String(30), nullable=False, default="free")  # free | premium
    status = db.Column(db.String(30), nullable=False, default="active")  # active | cancelled | expired
    payment_provider = db.Column(db.String(40), nullable=False, default="demo")  # demo | razorpay
    payment_reference = db.Column(db.String(120), nullable=True)
    pricing_note = db.Column(db.String(120), nullable=False, default="Pricing TBD (Demo Mode)")
    started_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=True)

    user = db.relationship("User", back_populates="subscriptions")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "plan": self.plan,
            "status": self.status,
            "payment_provider": self.payment_provider,
            "payment_reference": self.payment_reference,
            "pricing_note": self.pricing_note,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
        }


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(140), nullable=False)
    message = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(30), nullable=False, default="system")
    is_read = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="notifications")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "title": self.title,
            "message": self.message,
            "category": self.category,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class StationAnalytic(db.Model):
    __tablename__ = "station_analytics"

    id = db.Column(db.Integer, primary_key=True)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False, index=True)
    date_label = db.Column(db.String(30), nullable=False)
    hour_bucket = db.Column(db.String(20), nullable=False)
    avg_queue_length = db.Column(db.Float, nullable=False, default=0.0)
    avg_wait_minutes = db.Column(db.Float, nullable=False, default=0.0)
    availability_pct = db.Column(db.Float, nullable=False, default=100.0)
    reports_count = db.Column(db.Integer, nullable=False, default=0)
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    recorded_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    station = db.relationship("Station", back_populates="analytics")

    def to_dict(self):
        return {
            "id": self.id,
            "station_id": self.station_id,
            "date_label": self.date_label,
            "hour_bucket": self.hour_bucket,
            "avg_queue_length": self.avg_queue_length,
            "avg_wait_minutes": self.avg_wait_minutes,
            "availability_pct": self.availability_pct,
            "reports_count": self.reports_count,
            "is_demo": self.is_demo,
            "recorded_at": self.recorded_at.isoformat() if self.recorded_at else None,
        }


class StationReview(db.Model):
    __tablename__ = "station_reviews"

    id = db.Column(db.Integer, primary_key=True)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    rating = db.Column(db.Integer, nullable=False, default=5)
    comment = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    station = db.relationship("Station", back_populates="reviews")
    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "station_id": self.station_id,
            "user_id": self.user_id,
            "reviewer_name": self.user.name if self.user else "Driver",
            "rating": self.rating,
            "comment": self.comment,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class StationChatMessage(db.Model):
    __tablename__ = "station_chat_messages"

    id = db.Column(db.Integer, primary_key=True)
    station_id = db.Column(db.Integer, db.ForeignKey("stations.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    station = db.relationship("Station", back_populates="chat_messages")
    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "station_id": self.station_id,
            "user_id": self.user_id,
            "sender_name": self.user.name if self.user else "Driver",
            "sender_role": self.user.role if self.user else "driver",
            "message": self.message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
