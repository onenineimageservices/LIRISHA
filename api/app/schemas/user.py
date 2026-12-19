"""
User Feature Schemas.
Used for input validation and serialization.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator

ALLOWED_ROLES = ("admin", "user")


def _validate_role(value):
    if value is None:
        return value
    role = str(value).strip().lower()
    if role not in ALLOWED_ROLES:
        raise ValueError(f"role must be one of: {', '.join(ALLOWED_ROLES)}")
    return role


class UserCreateSchema(BaseModel):
    """Schema for creating a user."""
    email: EmailStr = Field(..., description="User email address")
    password: str = Field(..., min_length=8, description="User password (min 8 chars)")
    first_name: str = Field(..., min_length=1, max_length=50, description="First name")
    last_name: str = Field(..., min_length=1, max_length=50, description="Last name")
    role: str = Field("user", description="User role (admin or user)")

    _role_allowlist = field_validator("role", mode="before")(_validate_role)


class UserUpdateSchema(BaseModel):
    """Schema for updating a user."""
    email: Optional[EmailStr] = Field(None, description="User email address")
    password: Optional[str] = Field(None, min_length=6, description="New password")
    first_name: Optional[str] = Field(None, min_length=1, max_length=50, description="First name")
    last_name: Optional[str] = Field(None, min_length=1, max_length=50, description="Last name")
    role: Optional[str] = Field(None, description="User role (admin or user)")
    is_active: Optional[bool] = Field(None, description="Account status")

    _role_allowlist = field_validator("role", mode="before")(_validate_role)


class UserResponseSchema(BaseModel):
    """Schema for returning user data (never exposes password_hash)."""
    id: int
    email: str
    first_name: str
    last_name: str
    role: str
    is_active: bool
    created_at: str | datetime
    updated_at: str | datetime

    model_config = ConfigDict(from_attributes=True)
