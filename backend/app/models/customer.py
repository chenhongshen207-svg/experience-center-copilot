from datetime import datetime, date
from sqlalchemy import Integer, String, Boolean, DateTime, Date, Float, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base


class Customer(Base):
    __tablename__ = "customer"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    phone: Mapped[str] = mapped_column(String(15), nullable=False)
    gender: Mapped[str | None] = mapped_column(String(6), default=None)
    vehicle_id: Mapped[int | None] = mapped_column(Integer, default=None)
    budget_min: Mapped[float | None] = mapped_column(Float, default=None)
    budget_max: Mapped[float | None] = mapped_column(Float, default=None)
    source: Mapped[str] = mapped_column(String(30), nullable=False, default="walk_in")
    level: Mapped[str] = mapped_column(String(1), nullable=False, default="B")
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="new_lead")
    assigned_to: Mapped[int] = mapped_column(Integer, nullable=False)
    first_contact_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
    last_followup_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
    next_followup_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
    is_overdue: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    overdue_days: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    lost_reason: Mapped[str | None] = mapped_column(String(255), default=None)
    tags: Mapped[str | None] = mapped_column(String(500), default=None)
    notes: Mapped[str | None] = mapped_column(String, default=None)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now)

    __table_args__ = (
        CheckConstraint("gender IN ('male', 'female', 'other')", name="ck_customer_gender"),
        CheckConstraint("source IN ('walk_in', 'online_leads', 'referral', 'event', 'other')", name="ck_customer_source"),
        CheckConstraint("level IN ('A', 'B', 'C', 'D')", name="ck_customer_level"),
        CheckConstraint(
            "status IN ('new_lead','contacted','interested','test_drive_booked','test_driven','ordered','delivered','lost')",
            name="ck_customer_status",
        ),
    )
