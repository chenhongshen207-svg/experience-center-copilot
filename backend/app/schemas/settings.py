from pydantic import BaseModel, Field
from typing import Optional


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    phone: Optional[str] = Field(default=None, max_length=15)
    avatar_url: Optional[str] = Field(default=None, max_length=255)

    class Config:
        from_attributes = True


class PasswordChange(BaseModel):
    old_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=128)

    class Config:
        from_attributes = True


class UserProfile(BaseModel):
    id: int
    name: str
    employee_id: str
    phone: Optional[str] = None
    role: str
    avatar_url: Optional[str] = None
    is_active: bool
    last_login_at: Optional[str] = None

    class Config:
        from_attributes = True
