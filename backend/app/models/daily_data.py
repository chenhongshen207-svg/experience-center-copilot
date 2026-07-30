from datetime import datetime, date
from sqlalchemy import Integer, String, Boolean, DateTime, Date, Float, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base


class DailySales(Base):
    __tablename__ = "sales"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, nullable=False)
    report_date: Mapped[date] = mapped_column(Date, nullable=False)
    store_visits: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    test_drives: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    orders_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    deliveries: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    test_drive_cvr: Mapped[float | None] = mapped_column(Float, default=None)
    visit_to_drive_cvr: Mapped[float | None] = mapped_column(Float, default=None)
    notes: Mapped[str | None] = mapped_column(String, default=None)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="submitted")
    reviewed_by: Mapped[int | None] = mapped_column(Integer, default=None)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
    review_note: Mapped[str | None] = mapped_column(String(500), default=None)
    is_anomaly: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    anomaly_reason: Mapped[str | None] = mapped_column(String(255), default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now)

    __table_args__ = (
        CheckConstraint("store_visits >= 0 AND store_visits <= 100", name="ck_sales_visits"),
        CheckConstraint("test_drives >= 0 AND test_drives <= 50", name="ck_sales_drives"),
        CheckConstraint("orders_count >= 0 AND orders_count <= 50", name="ck_sales_orders"),
        CheckConstraint("deliveries >= 0 AND deliveries <= 50", name="ck_sales_deliveries"),
        CheckConstraint("status IN ('submitted', 'reviewed', 'rejected', 'locked')", name="ck_sales_status"),
    )
