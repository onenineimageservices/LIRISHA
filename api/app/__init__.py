"""
Flask Application Factory.
"""
import gzip
import os
from flask import Flask, request
from app.config.config import get_config, validate_config
from app.extensions.database import init_db, close_db
from app.extensions.cors import init_cors
from app.errors.handlers import register_error_handlers
from app.middleware.request_logger import register_request_logger
from app.utils.logging import setup_logging


def create_app(config_object=None) -> Flask:
    """
    Creates and configures a Flask application instance.
    
    Args:
        config_object: Optional configuration class or object to override defaults.
    """
    app = Flask(__name__)

    # Load configuration
    if config_object:
        app.config.from_object(config_object)
    else:
        env_config = get_config()
        app.config.from_object(env_config)

    # Fail closed: no default secrets / DB URL outside explicit development.
    validate_config(app.config)

    # Initialize logging
    setup_logging(app)

    # Initialize extensions
    init_db(app)
    init_cors(app)

    # Ensure audit_logs table exists on startup
    from app.repositories.audit_log_repository import AuditLogRepository
    from app.repositories.page_repository import PageRepository
    with app.app_context():
        AuditLogRepository().ensure_table()
        # Self-heal missing feature-page CMS records (Under Work gate)
        PageRepository().ensure_feature_pages()

    # Register error handlers
    register_error_handlers(app)

    # Register middleware
    register_request_logger(app)

    @app.after_request
    def compress_response(response):
        accept_encoding = request.headers.get("Accept-Encoding", "")
        if (
            "gzip" not in accept_encoding.lower()
            or response.status_code < 200
            or response.status_code >= 300
            or response.direct_passthrough
            or "Content-Encoding" in response.headers
        ):
            return response

        content_type = response.headers.get("Content-Type", "")
        if "application/json" not in content_type and "text/" not in content_type:
            return response

        raw_data = response.get_data()
        if len(raw_data) < 512:
            return response

        compressed = gzip.compress(raw_data, compresslevel=5)
        response.set_data(compressed)
        response.headers["Content-Encoding"] = "gzip"
        response.headers["Content-Length"] = str(len(compressed))
        vary = response.headers.get("Vary", "")
        if "Accept-Encoding" not in vary:
            response.headers["Vary"] = f"{vary}, Accept-Encoding".strip(", ")
        return response

    # Register Blueprints (v1 API)
    from app.routes.health import health_bp
    from app.routes.auth import auth_bp
    from app.routes.users import users_bp
    from app.routes.services import services_bp
    from app.routes.resources import resources_bp
    from app.routes.gallery import gallery_bp
    from app.routes.pages import pages_bp
    from app.routes.settings import settings_bp
    from app.routes.dropbox import dropbox_bp
    from app.routes.logs import logs_bp

    app.register_blueprint(health_bp, url_prefix="/api/v1/health")
    app.register_blueprint(auth_bp, url_prefix="/api/v1/auth")
    app.register_blueprint(users_bp, url_prefix="/api/v1/users")
    app.register_blueprint(services_bp, url_prefix="/api/v1/services")
    app.register_blueprint(resources_bp, url_prefix="/api/v1/resources")
    app.register_blueprint(gallery_bp, url_prefix="/api/v1/gallery")
    app.register_blueprint(pages_bp, url_prefix="/api/v1/pages")
    app.register_blueprint(settings_bp, url_prefix="/api/v1/settings")
    app.register_blueprint(dropbox_bp, url_prefix="/api/v1/dropbox")
    app.register_blueprint(logs_bp, url_prefix="/api/v1/logs")


    # Teardown database connection pool on app context teardown
    @app.teardown_appcontext
    def teardown_db(exception=None):
        pass  # Pool handles connection lifecycle cleanly

    return app
