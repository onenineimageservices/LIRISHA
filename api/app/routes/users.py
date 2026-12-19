"""
User Management Routes (Sample Feature).
Demonstrates end-to-end CRUD using Route -> Service -> Repository -> Raw SQL.
"""
from flask import Blueprint, request, g
from app.schemas.user import UserCreateSchema, UserUpdateSchema
from app.schemas.pagination import PaginationQuerySchema
from app.services.user_service import UserService
from app.utils.response import success_response, created_response, no_content_response
from app.utils.audit import record_audit_log
from app.middleware.auth_middleware import jwt_required, admin_required
from app.errors.exceptions import AuthorizationError
from app.utils.request_parsing import get_json_body, parse_int_arg

users_bp = Blueprint("users", __name__)


@users_bp.route("", methods=["GET"])
@users_bp.route("/", methods=["GET"])
@admin_required
def list_users():
    """Lists users with pagination and optional search query (admin only)."""
    page = parse_int_arg("page", 1)
    page_size = parse_int_arg("page_size", parse_int_arg("limit", 20))
    search = request.args.get("search", None)

    # Validate pagination parameters
    PaginationQuerySchema(page=page, page_size=page_size)

    service = UserService()
    result = service.get_users(page=page, page_size=page_size, search=search)

    return success_response(data=result, message="Users retrieved successfully")


@users_bp.route("/<int:user_id>", methods=["GET"])
@jwt_required()
def get_user(user_id: int):
    """Retrieves single user by ID (admin, or the user themselves)."""
    if g.current_user.get("role") != "admin" and str(g.current_user.get("sub")) != str(user_id):
        raise AuthorizationError("You are not authorized to view this user account.")
    service = UserService()
    user_data = service.get_user_by_id(user_id)

    return success_response(data=user_data, message="User retrieved successfully")


@users_bp.route("", methods=["POST"])
@users_bp.route("/", methods=["POST"])
@admin_required
def create_user():
    """Creates a new user. Only administrators can create users."""
    validated = UserCreateSchema(**get_json_body())

    service = UserService()
    created = service.create_user(validated.model_dump())
    record_audit_log(
        entity_type="user",
        entity_id=str(created.get("id", created.get("email", "new"))),
        action="CREATE",
        bdata=None,
        adata=created,
        summary=f"Created user account '{created.get('email', '')}'",
    )

    return created_response(data=created, message="User created successfully")


@users_bp.route("/<int:user_id>", methods=["PUT", "PATCH"])
@jwt_required()
def update_user(user_id: int):
    """Updates user information."""
    is_admin = g.current_user.get("role") == "admin"
    if not is_admin and str(g.current_user.get("sub")) != str(user_id):
        raise AuthorizationError("You are not authorized to update this user account.")

    validated = UserUpdateSchema(**get_json_body())

    # Filter out None values for partial update
    update_data = validated.model_dump(exclude_unset=True)
    # Privilege escalation guard: only admins may change role / is_active.
    if not is_admin:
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
        adata=updated,
        summary=f"Updated user account '{(updated or {}).get('email', user_id)}'",
    )

    return success_response(data=updated, message="User updated successfully")


@users_bp.route("/<int:user_id>", methods=["DELETE"])
@admin_required
def delete_user(user_id: int):
    """Deletes user by ID (admin only)."""
    if str(g.current_user.get("sub")) == str(user_id):
        raise AuthorizationError("You cannot delete your own active administrator account.")

    service = UserService()
    bdata = None
    try:
        bdata = service.get_user_by_id(user_id)
    except Exception:
        pass
    service.delete_user(user_id)
    record_audit_log(
        entity_type="user",
        entity_id=str(user_id),
        action="DELETE",
        bdata=bdata,
        adata=None,
        summary=f"Deleted user account '{(bdata or {}).get('email', user_id)}'",
    )

    return no_content_response()
