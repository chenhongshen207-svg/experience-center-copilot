from pydantic import BaseModel, Field
from datetime import datetime, date
from typing import Optional


class DailyReportCreate(BaseModel):
    report_date: str = Field(min_length=1, max_length=10, description="YYYY-MM-DD")
    store_visits: int = Field(ge=0, le=500, default=0)
    test_drives: int = Field(ge=0, le=200, default=0)
    orders_count: int = Field(ge=0, le=100, default=0)
    deliveries: int = Field(ge=0, le=100, default=0)
    notes: str = Field(default="", max_length=500)

    class Config:
        from_attributes = True


class DailyReportUpdate(BaseModel):
    store_visits: Optional[int] = Field(default=None, ge=0, le=500)
    test_drives: Optional[int] = Field(default=None, ge=0, le=200)
    orders_count: Optional[int] = Field(default=None, ge=0, le=100)
    deliveries: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=500)

    class Config:
        from_attributes = True


class ReviewAction(BaseModel):
    action: str = Field(min_length=1, description="approved | rejected")
    review_note: str = Field(default="", max_length=500)


class DailyReportItem(BaseModel):
    id: int
    user_id: int
    user_name: str
    report_date: str
    store_visits: int
    test_drives: int
    orders_count: int
    deliveries: int
    test_drive_cvr: Optional[float] = None
    visit_to_drive_cvr: Optional[float] = None
    notes: Optional[str] = None
    status: str
    is_anomaly: bool
    anomaly_reason: Optional[str] = None
    reviewed_by: Optional[int] = None
    reviewer_name: Optional[str] = None
    reviewed_at: Optional[str] = None
    review_note: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True


class DailyReportDetail(DailyReportItem):
    updated_at: str


class MonthlyStats(BaseModel):
    year: int
    month: int
    total_days: int
    reported_days: int
    approved_days: int
    total_visits: int
    total_drives: int
    total_orders: int
    total_deliveries: int
    avg_cvr: float
    submission_rate: float  # reported_days / total_workdays
