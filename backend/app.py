import os
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from sqlalchemy import inspect, text
from config import Config
from extensions import db
from routes.auth import auth_bp
from routes.stations import stations_bp
from routes.reports import reports_bp
from routes.operator import operator_bp
from routes.admin import admin_bp
from routes.analytics import analytics_bp
from routes.subscriptions import subscriptions_bp
from seed import seed_database, ensure_regional_demo_stations

FRONTEND_DIST = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
)


def create_app(test_config=None):
    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    db.init_app(app)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(stations_bp)
    app.register_blueprint(reports_bp)
    app.register_blueprint(operator_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(subscriptions_bp)

    @app.get("/api/health")
    def health():
        return (
            jsonify(
                {
                    "status": "ok",
                    "service": "CNGGo API",
                    "project": "Techotica 2026-27 Group No. 30",
                    "database_dialect": db.engine.dialect.name,
                }
            ),
            200,
        )

    @app.get("/api/iot/telemetry-schema")
    def iot_telemetry_schema():
        """
        Future IoT Integration Contract:
        Defines the proposed MQTT/HTTP payload structure for station-level dispensers.
        No live hardware sensors are currently deployed.
        """
        return (
            jsonify(
                {
                    "status": "proposed_interface",
                    "live_sensors_deployed": False,
                    "note": "Interface prepared for future station-level pressure & flow IoT integration.",
                    "expected_payload": {
                        "station_id": "integer",
                        "device_id": "string",
                        "cascade_pressure_bar": "float (optional, only from calibrated hardware)",
                        "active_dispensers": "integer",
                        "queue_camera_count": "integer (optional edge vision count)",
                        "timestamp_utc": "ISO-8601 string",
                    },
                }
            ),
            200,
        )

    @app.get("/")
    @app.get("/<path:path>")
    def serve_frontend(path=""):
        if path.startswith("api/"):
            return jsonify({"error": "Resource not found"}), 404
        if os.path.isdir(FRONTEND_DIST):
            candidate = os.path.join(FRONTEND_DIST, path)
            if path and os.path.isfile(candidate):
                return send_from_directory(FRONTEND_DIST, path)
            index_file = os.path.join(FRONTEND_DIST, "index.html")
            if os.path.isfile(index_file):
                return send_from_directory(FRONTEND_DIST, "index.html")
        return jsonify({"service": "CNGGo API", "status": "ok"}), 200

    @app.errorhandler(404)
    def not_found(err):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Resource not found"}), 404
        index_file = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.isfile(index_file):
            return send_from_directory(FRONTEND_DIST, "index.html")
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(500)
    def server_error(err):
        return jsonify({"error": "Internal server error"}), 500

    with app.app_context():
        db.create_all()
        inspector = inspect(db.engine)
        if "stations" in inspector.get_table_names():
            cols = {c["name"] for c in inspector.get_columns("stations")}
            migrations = [
                ("cng_price_per_kg", "FLOAT"),
                ("station_type", "VARCHAR(40) DEFAULT 'Online'"),
                ("reported_pressure", "VARCHAR(30) DEFAULT 'Normal'"),
                ("phone", "VARCHAR(40)"),
                ("facilities", "TEXT"),
                ("navigation_count", "INTEGER DEFAULT 0"),
                ("osm_id", "VARCHAR(64)"),
            ]
            for col_name, col_type in migrations:
                if col_name not in cols:
                    db.session.execute(
                        text(f"ALTER TABLE stations ADD COLUMN {col_name} {col_type}")
                    )
            db.session.commit()
        if not app.config.get("TESTING"):
            seed_database()
            ensure_regional_demo_stations()

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=app.config.get("FLASK_DEBUG", True))
