from pydantic import BaseModel, Field
from datetime import datetime, date
from typing import Optional


class CustomerListItem(BaseModel):
    id: int
    name: str
    phone: str
    gender: str | None = None
    vehicle_name: str | None = None
    level: str
    status: str
    source: str
    assigned_name: str | None = None
    last_followup_at: str | None = None
    next_followup_at: str | None = None
    is_overdue: bool = False
    overdue_days: int = 0
    created_at: str | None = None

    class Config:
        from_attributes = True


class FollowupRecord(BaseModel):
    id: int
    contact_type: str
    direction: str
    content: str
    customer_response: str | None = None
    next_followup_at: str | None = None
    next_followup_note: str | None = None
    created_at: str
    user_name: str | None = None

    class Config:
        from_attributes = True


class CustomerDetail(BaseModel):
    id: int
    name: str
    phone: str
    gender: str | None = None
    vehicle_id: int | None = None
    vehicle_name: str | None = None
    budget_min: float | None = None
    budget_max: float | None = None
    source: str
    level: str
    status: str
    assigned_to: int
    assigned_name: str | None = None
    is_overdue: bool
    overdue_days: int
    lost_reason: str | None = None
    tags: str | None = None
    notes: str | None = None
    first_contact_at: str | None = None
    last_followup_at: str | None = None
    next_followup_at: str | None = None
    created_at: str | None = None
    updated_at: str | None = None
    followups: list[FollowupRecord] = []
    test_drive_count: int = 0
    order_count: int = 0

    class Config:
        from_attributes = True


class CustomerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    phone: str = Field(min_length=1, max_length=15)
    gender: str | None = Field(default=None, pattern="^(male|female|other)$")
    vehicle_id: int | None = None
    budget_min: float | None = None
    budget_max: float | None = None
    source: str = Field(default="walk_in", pattern="^(walk_in|online_leads|referral|event|other)$")
    level: str = Field(default="B", pattern="^[ABCD]$")
    assigned_to: int
    notes: str | None = None


class CustomerUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=50)
    phone: str | None = Field(default=None, min_length=1, max_length=15)
    gender: str | None = Field(default=None, pattern="^(male|female|other)$")
    vehicle_id: int | None = None
    budget_min: float | None = None
    budget_max: float | None = None
    source: str | None = Field(default=None, pattern="^(walk_in|online_leads|referral|event|other)$")
    level: str | None = Field(default=None, pattern="^[ABCD]$")
    status: str | None = None
    assigned_to: int | None = None
    next_followup_at: str | None = None
    notes: str | None = None
    lost_reason: str | None = None
    tags: str | None = None


class FollowupCreate(BaseModel):
    contact_type: str = Field(pattern="^(phone|wechat|in_store|test_drive|sms|other)$")
    direction: str = Field(default="outbound", pattern="^(outbound|inbound)$")
    content: str = Field(min_length=10)
    customer_response: str | None = Field(default=None, pattern="^(positive|neutral|negative|no_answer)$")
    next_followup_at: str | None = None
    next_followup_note: str | None = None
    duration_seconds: int | None = None
