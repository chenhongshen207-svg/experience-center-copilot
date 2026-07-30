from datetime import datetime, date
from sqlalchemy import Integer, String, Boolean, DateTime, Date, Float, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base


class Vehicle(Base):
    __tablename__ = "vehicle"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    code: Mapped[str] = mapped_column(String(30), nullable=False, unique=True)
    brand: Mapped[str] = mapped_column(String(50), nullable=False)
    category: Mapped[str] = mapped_column(String(30), nullable=False, default="SUV")
    energy_type: Mapped[str] = mapped_column(String(20), nullable=False, default="BEV")
    price_min: Mapped[float] = mapped_column(Float, nullable=False, default=0)
    price_max: Mapped[float] = mapped_column(Float, nullable=False, default=0)
    range_km: Mapped[int | None] = mapped_column(Integer, default=None)
    acceleration: Mapped[float | None] = mapped_column(Float, default=None)
    seats: Mapped[int] = mapped_column(Integer, default=5)
    image_url: Mapped[str | None] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now)

    __table_args__ = (
        CheckConstraint("category IN ('SUV','Sedan','MPV','Coupe','Wagon')", name="ck_vehicle_category"),
        CheckConstraint("energy_type IN ('BEV','PHEV','EREV','FCV')", name="ck_vehicle_energy"),
    )
