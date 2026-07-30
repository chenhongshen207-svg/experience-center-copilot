from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, text, Float
from datetime import date, datetime, timedelta
from app.core.database import get_db
from app.models.user import User
from app.models.daily_data import DailySales
from app.models.customer import Customer
from app.schemas.dashboard import MetricCard, TrendPoint, SalesRank, OverdueFollowup, DashboardData

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])


async def get_current_user_dep(db: AsyncSession = Depends(get_db)) -> User:
    """Simplified current user: returns the first admin/manager for MVP demo.
    In production, extract from JWT token."""
    result = await db.execute(
        select(User).where(User.role.in_(["admin", "manager"]), User.is_active == True).limit(1)
    )
    user = result.scalar_one_or_none()
    if not user:
        result = await db.execute(select(User).where(User.is_active == True).limit(1))
        user = result.scalar_one_or_none()
    return user


@router.get("/summary", response_model=dict)
async def get_dashboard_summary(
    period: str = Query(default="today", description="today | week | month"),
    db: AsyncSession = Depends(get_db),
):
    user = await get_current_user_dep(db)
    today = date.today()

    if period == "today":
        start_date = today
    elif period == "week":
        start_date = today - timedelta(days=today.weekday())
    elif period == "month":
        start_date = today.replace(day=1)
    else:
        start_date = today

    prev_start = start_date - (today - start_date) - timedelta(days=1) if period != "today" else today - timedelta(days=1)
    prev_end = start_date - timedelta(days=1) if period != "today" else today - timedelta(days=1)

    # Aggregate metrics
    current = await db.execute(
        select(
            func.coalesce(func.sum(DailySales.store_visits), 0).label("visits"),
            func.coalesce(func.sum(DailySales.test_drives), 0).label("drives"),
            func.coalesce(func.sum(DailySales.orders_count), 0).label("orders"),
            func.coalesce(func.sum(DailySales.deliveries), 0).label("deliveries"),
        ).where(DailySales.report_date >= start_date, DailySales.report_date <= today)
    )
    curr = current.one()

    previous = await db.execute(
        select(
            func.coalesce(func.sum(DailySales.store_visits), 0).label("visits"),
            func.coalesce(func.sum(DailySales.test_drives), 0).label("drives"),
            func.coalesce(func.sum(DailySales.orders_count), 0).label("orders"),
            func.coalesce(func.sum(DailySales.deliveries), 0).label("deliveries"),
        ).where(DailySales.report_date >= prev_start, DailySales.report_date <= prev_end)
    )
    prev = previous.one()

    def calc_change(cur: int, prev: int) -> tuple[float, str]:
        if prev == 0:
            return (100.0 if cur > 0 else 0.0, "up" if cur > 0 else "flat")
        chg = round((cur - prev) / prev * 100, 1)
        if chg > 0:
            return (chg, "up")
        elif chg < 0:
            return (abs(chg), "down")
        return (0.0, "flat")

    visits_chg, visits_trend = calc_change(curr.visits, prev.visits)
    drives_chg, drives_trend = calc_change(curr.drives, prev.drives)
    orders_chg, orders_trend = calc_change(curr.orders, prev.orders)
    deliveries_chg, deliveries_trend = calc_change(curr.deliveries, prev.deliveries)

    metrics = [
        MetricCard(label="进店量", value=curr.visits, change=visits_chg,
                   change_label="vs 上期", trend=visits_trend),
        MetricCard(label="试驾量", value=curr.drives, change=drives_chg,
                   change_label="vs 上期", trend=drives_trend),
        MetricCard(label="订单量", value=curr.orders, change=orders_chg,
                   change_label="vs 上期", trend=orders_trend),
        MetricCard(label="交付量", value=curr.deliveries, change=deliveries_chg,
                   change_label="vs 上期", trend=deliveries_trend),
    ]

    # Trend: last 7 days
    trend_days = 7
    trend_result = await db.execute(
        select(
            DailySales.report_date,
            func.sum(DailySales.store_visits).label("visits"),
            func.sum(DailySales.test_drives).label("drives"),
            func.sum(DailySales.orders_count).label("orders"),
            func.sum(DailySales.deliveries).label("deliveries"),
        )
        .where(DailySales.report_date >= today - timedelta(days=trend_days - 1))
        .group_by(DailySales.report_date)
        .order_by(DailySales.report_date)
    )
    trend = []
    for row in trend_result:
        trend.append(TrendPoint(
            date=row.report_date.isoformat(),
            store_visits=row.visits,
            test_drives=row.drives,
            orders=row.orders,
            deliveries=row.deliveries,
        ))

    # Fill missing days
    existing_dates = {t.date for t in trend}
    for i in range(trend_days):
        d = today - timedelta(days=trend_days - 1 - i)
        if d.isoformat() not in existing_dates:
            trend.insert(i, TrendPoint(
                date=d.isoformat(), store_visits=0, test_drives=0, orders=0, deliveries=0
            ))
    trend.sort(key=lambda t: t.date)

    # Ranking: today's top 5
    rank_result = await db.execute(
        select(
            DailySales.user_id,
            User.name,
            func.sum(DailySales.orders_count).label("orders"),
            func.sum(DailySales.deliveries).label("deliveries"),
            func.sum(DailySales.test_drives).label("drives"),
        )
        .join(User, User.id == DailySales.user_id)
        .where(DailySales.report_date >= start_date, DailySales.report_date <= today)
        .group_by(DailySales.user_id)
        .order_by(text("orders DESC"))
        .limit(5)
    )
    ranking = []
    for idx, row in enumerate(rank_result):
        cvr = round(row.orders / row.drives, 4) if row.drives and row.drives > 0 else None
        ranking.append(SalesRank(
            rank=idx + 1,
            user_id=row.user_id,
            name=row.name,
            orders=row.orders,
            deliveries=row.deliveries,
            test_drives=row.drives,
            test_drive_cvr=cvr,
        ))

    # Overdue followups
    overdue_result = await db.execute(
        select(
            Customer.id,
            Customer.name,
            Customer.level,
            Customer.overdue_days,
            Customer.next_followup_at,
        )
        .where(Customer.is_overdue == True, Customer.is_deleted == False)
        .order_by(Customer.overdue_days.desc())
        .limit(5)
    )
    overdue = [
        OverdueFollowup(
            customer_id=row.id,
            name=row.name,
            level=row.level,
            overdue_days=row.overdue_days,
            next_followup_at=row.next_followup_at.isoformat() if row.next_followup_at else None,
        )
        for row in overdue_result
    ]

    # Submission status: count submitted vs total users today
    total_users_result = await db.execute(
        select(func.count()).select_from(User).where(User.is_active == True)
    )
    total_users = total_users_result.scalar() or 0

    submitted_result = await db.execute(
        select(func.count(func.distinct(DailySales.user_id))).where(
            DailySales.report_date == today
        )
    )
    submitted = submitted_result.scalar() or 0

    dashboard = DashboardData(
        metrics=metrics,
        trend=trend,
        ranking=ranking,
        overdue_followups=overdue,
        submission_status={
            "submitted": submitted,
            "total": total_users,
            "unsubmitted": max(0, total_users - submitted),
            "unsubmitted_names": [],
        },
    )

    return {"code": 200, "message": "success", "data": dashboard.model_dump()}
