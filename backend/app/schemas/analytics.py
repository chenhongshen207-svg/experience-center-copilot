from pydantic import BaseModel, Field
from typing import Optional


# ── Funnel ──

class FunnelStage(BaseModel):
    stage: str
    label: str
    count: int
    rate: float | None = None


class FunnelData(BaseModel):
    period: dict
    stages: list[FunnelStage]
    overall_conversion: float


# ── Channel ──

class ChannelItem(BaseModel):
    source: str
    label: str
    total_customers: int
    percentage: float
    test_driven: int
    ordered: int
    test_drive_rate: float
    order_rate: float


class ChannelData(BaseModel):
    channels: list[ChannelItem]


# ── Comparison ──

class SalesComparisonItem(BaseModel):
    user_id: int
    name: str
    store_visits: int
    test_drives: int
    orders: int
    deliveries: int
    test_drive_cvr: float
    visit_to_drive_cvr: float


class ComparisonData(BaseModel):
    period: dict
    sales: list[SalesComparisonItem]
    averages: dict


# ── Weekly Trend ──

class WeeklyTrendPoint(BaseModel):
    week_start: str
    week_end: str
    store_visits: int
    test_drives: int
    orders: int
    deliveries: int
    test_drive_cvr: float


class WeeklyTrendData(BaseModel):
    weeks: list[WeeklyTrendPoint]


# ── KPI Progress ──

class KpiTarget(BaseModel):
    metric: str
    label: str
    target: int | float
    actual: int | float
    pct: float
    on_track: bool


class KpiProgressData(BaseModel):
    period: str
    days_elapsed: int
    days_total: int
    progress_pct: float
    targets: list[KpiTarget]


# ── CVR Trend ──

class CvrTrendPoint(BaseModel):
    week_start: str
    test_drive_cvr: float
    test_drives: int
    orders: int


class CvrTrendData(BaseModel):
    series: list[CvrTrendPoint]
    avg_cvr: float
    trend: str
