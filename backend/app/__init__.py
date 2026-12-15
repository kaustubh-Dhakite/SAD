import os
from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from app.config import Config
from app.extensions import init_db, jwt

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Enable CORS for all routes
    CORS(app, resources={r"/*": {"origins": "*"}})

    # Ensure upload directories exist
    os.makedirs(Config.ISSUES_UPLOAD_FOLDER, exist_ok=True)
    os.makedirs(Config.RESOLUTIONS_UPLOAD_FOLDER, exist_ok=True)

    # Initialize extensions
    init_db(app)
    jwt.init_app(app)

    # Register Blueprints
    from app.routes.auth_routes import auth_bp
    from app.routes.issue_routes import issue_bp
    from app.routes.confirmation_routes import confirmation_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.municipal_routes import municipal_bp
    from app.routes.super_admin_routes import super_admin_bp
    from app.routes.department_routes import department_bp
    from app.routes.notification_routes import notification_bp
    from app.routes.analytics_routes import analytics_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(issue_bp)
    app.register_blueprint(confirmation_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(municipal_bp)
    app.register_blueprint(super_admin_bp)
    app.register_blueprint(department_bp)
    app.register_blueprint(notification_bp)
    app.register_blueprint(analytics_bp)

    # Route to serve uploaded media files
    @app.route("/uploads/<path:filename>")
    def serve_upload(filename):
        return send_from_directory(Config.UPLOAD_FOLDER, filename)

    # Health check route
    @app.route("/api/health")
    def health_check():
        return jsonify({
            "status": "healthy",
            "platform": "StreetFix Hyperlocal Civic Engine",
            "version": "1.0.0"
        }), 200

    # Error handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(413)
    def file_too_large(e):
        return jsonify({"error": "File size exceeds the 10MB limit."}), 413

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"error": "An internal server error occurred."}), 500

    return app
