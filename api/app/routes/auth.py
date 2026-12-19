"""
Authentication Routes.
"""
from flask import Blueprint, request, g, current_app
from app.schemas.auth import LoginSchema, RegisterSchema
from app.schemas.user import UserUpdateSchema
from app.services.auth_service import AuthService
from app.services.user_service import UserService
from app.utils.response import success_response, created_response
from app.utils.audit import record_audit_log
from app.middleware.auth_middleware import jwt_required
from app.errors.exceptions import AuthenticationError, AuthorizationError, TooManyRequestsError
from app.utils.request_parsing import get_json_body
from app.utils.rate_limit import is_rate_limited, record_failure, clear_failures

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/login", methods=["POST"])
def login():
    """Authenticates user credentials and returns JWT token (rate-limited)."""
    validated = LoginSchema(**get_json_body())

    config = current_app.config
    rate_limit_enabled = bool(config.get("LOGIN_RATE_LIMIT_ENABLED", True))
    max_failures = int(config.get("LOGIN_RATE_LIMIT_MAX_FAILURES", 10))
    window = float(config.get("LOGIN_RATE_LIMIT_WINDOW_SECONDS", 300))
    email_key = f"login:email:{validated.email.strip().lower()}"
    ip_key = f"login:ip:{request.remote_addr or 'unknown'}"
    if rate_limit_enabled and (
        is_rate_limited(email_key, max_failures, window)
        or is_rate_limited(ip_key, max_failures * 3, window)
    ):
        raise TooManyRequestsError(
            message="Too many failed login attempts. Please try again later."
        )

    service = AuthService()
    try:
        result = service.authenticate_user(email=validated.email, password=validated.password)
    except AuthenticationError:
        if rate_limit_enabled:
            record_failure(email_key, window)
            record_failure(ip_key, window)
        raise
    if rate_limit_enabled:
        clear_failures(email_key)

    return success_response(data=result, message="Login successful")


@auth_bp.route("/register", methods=["POST"])
def register():
    """Public registration is disabled. Only administrators can create user accounts."""
    raise AuthorizationError("User registration is disabled. Only administrators can create accounts.")


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_current_user():
    """Retrieves current authenticated user profile."""
    user_id = int(g.current_user["sub"])
    service = UserService()
    user_data = service.get_user_by_id(user_id)

    return success_response(data=user_data, message="Profile retrieved successfully")


@auth_bp.route("/me", methods=["PUT", "PATCH"])
@jwt_required()
def update_current_user():
    """Updates current authenticated user profile and credentials."""
    user_id = int(g.current_user["sub"])
    validated = UserUpdateSchema(**get_json_body())
    update_data = validated.model_dump(exclude_unset=True)

    # Privilege escalation guard: only admins may change role / is_active.
    if g.current_user.get("role") != "admin":
        update_data.pop("role", None)
        update_data.pop("is_active", None)

    service = UserService()
    bdata = None
    try:
        bdata = service.get_user_by_id(user_id)
    except Exception:
        pass
    updated = service.update_user(user_id, update_data)
    record_audit_log(
        entity_type="user",
        entity_id=str(user_id),
        action="UPDATE",
        bdata=bdata,
        adata={**(updated or {}), "password_changed": "password" in update_data},
        summary=f"Updated own account profile/credentials '{(updated or {}).get('email', user_id)}'",
    )

    return success_response(data=updated, message="Credentials updated successfully")
