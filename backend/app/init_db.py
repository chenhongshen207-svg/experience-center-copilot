import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine
from app.models.base import Base
from app.models.user import User
from app.models.daily_data import DailySales
from app.models.customer import Customer
from app.models.vehicle import Vehicle
from app.core.security import hash_password
from datetime import datetime, date, timedelta
import random


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Seed demo data
    from app.core.database import AsyncSessionLocal

    async with AsyncSessionLocal() as session:
        result = await session.execute(text("SELECT COUNT(*) FROM users"))
        if result.scalar() > 0:
            print("Database already seeded, skipping.")
            return

        now = datetime.now()

        # Demo users
        users = [
            User(name="张明（管理员）", employee_id="admin", phone="13800000001",
                 password_hash=hash_password("admin123"), role="admin", is_active=True),
            User(name="李建国（店长）", employee_id="manager", phone="13800000002",
                 password_hash=hash_password("manager123"), role="manager", is_active=True),
            User(name="王销售", employee_id="S001", phone="13800000003",
                 password_hash=hash_password("sales123"), role="sales", is_active=True),
            User(name="赵销售", employee_id="S002", phone="13800000004",
                 password_hash=hash_password("sales123"), role="sales", is_active=True),
            User(name="孙销售", employee_id="S003", phone="13800000005",
                 password_hash=hash_password("sales123"), role="sales", is_active=True),
            User(name="周销售", employee_id="S004", phone="13800000006",
                 password_hash=hash_password("sales123"), role="sales", is_active=True),
        ]
        session.add_all(users)
        await session.flush()

        # Demo vehicles
        vehicles_data = [
            ("ES6 行政版", "ES6_2025", "NEXPower", "SUV", 33.80, 42.60, 625, 1),
            ("ES6 性能版", "ES6_PERF_2025", "NEXPower", "SUV", 36.80, 45.60, 550, 2),
            ("ET5 标准版", "ET5_2025", "NEXPower", "Sedan", 29.80, 36.80, 560, 3),
            ("ET5 Touring", "ET5T_2025", "NEXPower", "Wagon", 31.80, 38.80, 530, 4),
            ("ET7 旗舰版", "ET7_2025", "NEXPower", "Sedan", 42.80, 52.60, 705, 5),
            ("ES8 旗舰版", "ES8_2025", "NEXPower", "SUV", 45.80, 58.60, 605, 6),
            ("EC7 轿跑版", "EC7_2025", "NEXPower", "Coupe", 39.80, 50.60, 590, 7),
            ("ET9 旗舰版", "ET9_2025", "NEXPower", "Sedan", 78.80, 88.60, 720, 8),
        ]
        vehicles = []
        for v in vehicles_data:
            vehicle = Vehicle(
                name=v[0], code=v[1], brand=v[2], category=v[3],
                energy_type="BEV", price_min=v[4], price_max=v[5],
                range_km=v[6], seats=5, is_active=True, sort_order=v[7],
            )
            session.add(vehicle)
            vehicles.append(vehicle)
        await session.flush()

        # Generate 14 days of sales data
        sales_users = [u for u in users if u.role == "sales"]
        for i in range(14):
            report_date = (date.today() - timedelta(days=13 - i))
            for user in sales_users:
                seed = hash(f"{user.id}_{report_date}") % 100
                visits = 5 + (seed % 10)
                drives = max(0, visits - (seed % 6))
                orders = max(0, drives // 3 + (seed % 3))
                deliveries = max(0, orders // 2 + (seed % 2))
                sales_entry = DailySales(
                    user_id=user.id,
                    report_date=report_date,
                    store_visits=visits,
                    test_drives=drives,
                    orders_count=orders,
                    deliveries=deliveries,
                    test_drive_cvr=round(orders / drives, 4) if drives > 0 else None,
                    visit_to_drive_cvr=round(drives / visits, 4) if visits > 0 else None,
                    status="reviewed",
                    reviewed_by=users[0].id,
                    reviewed_at=now,
                )
                session.add(sales_entry)
        await session.flush()

        # Demo customers
        customer_names = ["张伟", "王芳", "刘强", "陈静", "杨帆", "黄婷", "周磊", "吴敏",
                          "徐涛", "孙丽", "胡军", "林雪", "郑刚", "马超", "宋佳", "何平",
                          "郭明", "高峰", "罗琳", "梁勇"]
        statuses = ["new_lead", "contacted", "interested", "test_drive_booked", "test_driven",
                    "ordered", "delivered", "lost"]
        levels = ["A", "B", "C", "D"]

        for idx, name in enumerate(customer_names):
            days_ago = random.randint(0, 20)
            followup_date = datetime.now() - timedelta(days=random.randint(0, 5))
            is_overdue = random.random() < 0.2
            customer = Customer(
                name=name,
                phone=f"139{random.randint(10000000, 99999999)}",
                gender=random.choice(["male", "female"]),
                vehicle_id=random.choice(vehicles).id if random.random() > 0.2 else None,
                budget_min=random.choice([25, 30, 35, 40]),
                budget_max=random.choice([40, 45, 50, 60]),
                source=random.choice(["walk_in", "online_leads", "referral", "event"]),
                level=random.choice(levels),
                status=random.choice(statuses),
                assigned_to=sales_users[idx % len(sales_users)].id,
                first_contact_at=datetime.now() - timedelta(days=days_ago),
                last_followup_at=followup_date,
                next_followup_at=followup_date + timedelta(days=random.randint(1, 7)),
                is_overdue=is_overdue,
                overdue_days=random.randint(1, 5) if is_overdue else 0,
            )
            session.add(customer)

        await session.commit()
        print("Database seeded successfully with demo data!")


if __name__ == "__main__":
    asyncio.run(init_db())

# Allow `python -m app.init_db` as well
def main():
    asyncio.run(init_db())
