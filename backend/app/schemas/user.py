from pydantic import BaseModel, Field
from datetime import datetime


class LoginRequest(BaseModel):
    employee_id: str = Field(min_length=1, max_length=20)
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserInfo(BaseModel):
    id: int
    name: str
    employee_id: str
    phone: str | None = None
    role: str
    avatar_url: str | None = None
    is_active: bool

    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    token: TokenResponse
    user: UserInfo
