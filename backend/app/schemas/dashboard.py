from pydantic import BaseModel, Field
from datetime import date
from typing import Optional


class MetricCard(BaseModel):
    label: str
    value: int
    change: float
    change_label: str
    trend: str  # "up" | "down" | "flat"


class TrendPoint(BaseModel):
    date: str
    store_visits: int = 0
    test_drives: int = 0
    orders: int = 0
    deliveries: int = 0


class SalesRank(BaseModel):
    rank: int
    user_id: int
    name: str
    orders: int
    deliveries: int
    test_drives: int
    test_drive_cvr: float | None = None


class OverdueFollowup(BaseModel):
    customer_id: int
    name: str
    level: str
    overdue_days: int
    next_followup_at: str | None = None


class DashboardData(BaseModel):
    metrics: list[MetricCard]
    trend: list[TrendPoint]
    ranking: list[SalesRank]
    overdue_followups: list[OverdueFollowup]
    submission_status: dict
