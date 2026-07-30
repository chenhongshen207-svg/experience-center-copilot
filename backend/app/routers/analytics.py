from datetime import date, timedelta, datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case
from app.core.database import get_db
from app.models.daily_data import DailySales
from app.models.customer import Customer
from app.models.user import User
from app.schemas.analytics import (
    FunnelStage, FunnelData,
    ChannelItem, ChannelData,
    SalesComparisonItem, ComparisonData,
    WeeklyTrendPoint, WeeklyTrendData,
    KpiTarget, KpiProgressData,
    CvrTrendPoint, CvrTrendData,
)

router = APIRouter(prefix="/api/v1/analytics", tags=["销售分析"])


# ═══════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════

def week_range(monday: date) -> str:
    return f"{monday}"


async def get_users(db: AsyncSession) -> dict[int, str]:
    r = await db.execute(select(User.id, User.name))
    return {row[0]: row[1] for row in r.all()}


# ═══════════════════════════════════════════
# 8.1 转化漏斗
# ═══════════════════════════════════════════

@router.get("/funnel")
async def funnel(
    start_date: str = Query(default=""),
    end_date: str = Query(default=""),
    user_id: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    if not start_date:
        start_date = today.replace(day=1).isoformat()
    if not end_date:
        end_date = today.isoformat()

    q = select(
        func.sum(DailySales.store_visits),
        func.sum(DailySales.test_drives),
        func.sum(DailySales.orders_count),
        func.sum(DailySales.deliveries),
    ).where(
        DailySales.report_date >= start_date,
        DailySales.report_date <= end_date,
    )
    if user_id:
        q = q.where(DailySales.user_id == user_id)

    r = await db.execute(q)
    row = r.one()
    visits = row[0] or 0
    drives = row[1] or 0
    orders = row[2] or 0
    deliveries = row[3] or 0

    stages = [
        FunnelStage(stage="store_visits", label="进店", count=visits, rate=None),
        FunnelStage(stage="test_drives", label="试驾", count=drives, rate=round(drives / visits, 3) if visits else None),
        FunnelStage(stage="orders", label="订单", count=orders, rate=round(orders / drives, 3) if drives else None),
        FunnelStage(stage="deliveries", label="交付", count=deliveries, rate=round(deliveries / orders, 3) if orders else None),
    ]

    overall = round(deliveries / visits, 3) if visits else 0

    return {
        "code": 200, "message": "success",
        "data": FunnelData(
            period={"start": start_date, "end": end_date},
            stages=stages,
            overall_conversion=overall,
        ).model_dump(),
    }


# ═══════════════════════════════════════════
# 8.2 渠道来源分析
# ═══════════════════════════════════════════

CHANNELS = [
    ("walk_in", "自然进店"),
    ("online_leads", "线上线索"),
    ("referral", "老客推荐"),
    ("event", "活动引流"),
    ("other", "其他"),
]

@router.get("/channel")
async def channel(
    start_date: str = Query(default=""),
    end_date: str = Query(default=""),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    if not start_date:
        start_date = today.replace(day=1).isoformat()
    if not end_date:
        end_date = today.isoformat()

    channels_out = []
    total = 0

    for src, label in CHANNELS:
        driven_expr = case(
            (Customer.status == "test_driven", 1),
            (Customer.status == "ordered", 1),
            (Customer.status == "delivered", 1),
            else_=0,
        )
        ordered_expr = case(
            (Customer.status == "ordered", 1),
            (Customer.status == "delivered", 1),
            else_=0,
        )
        q = select(
            func.count(Customer.id),
            func.sum(driven_expr),
            func.sum(ordered_expr),
        ).where(
            Customer.source == src,
            Customer.is_deleted == False,
            Customer.created_at >= start_date + " 00:00:00",
            Customer.created_at <= end_date + " 23:59:59",
        )
        r = await db.execute(q)
        cnt, driven, ordered = r.one()
        cnt = cnt or 0
        driven = driven or 0
        ordered = ordered or 0
        total += cnt
        channels_out.append({
            "source": src, "label": label,
            "total_customers": cnt, "test_driven": int(driven), "ordered": int(ordered),
            "test_drive_rate": 0.0, "order_rate": 0.0,
        })

    if total == 0:
        total = 1  # avoid division by zero

    for ch in channels_out:
        ch["percentage"] = round(ch["total_customers"] / total * 100, 1)
        ch["test_drive_rate"] = round(ch["test_driven"] / ch["total_customers"], 3) if ch["total_customers"] else 0
        ch["order_rate"] = round(ch["ordered"] / ch["total_customers"], 3) if ch["total_customers"] else 0

    return {
        "code": 200, "message": "success",
        "data": {"channels": channels_out},
    }


# ═══════════════════════════════════════════
# 8.3 销售顾问业绩对比
# ═══════════════════════════════════════════

@router.get("/comparison")
async def comparison(
    start_date: str = Query(default=""),
    end_date: str = Query(default=""),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    if not start_date:
        start_date = today.replace(day=1).isoformat()
    if not end_date:
        end_date = today.isoformat()

    q = select(
        DailySales.user_id,
        func.sum(DailySales.store_visits),
        func.sum(DailySales.test_drives),
        func.sum(DailySales.orders_count),
        func.sum(DailySales.deliveries),
    ).where(
        DailySales.report_date >= start_date,
        DailySales.report_date <= end_date,
    ).group_by(DailySales.user_id)

    r = await db.execute(q)
    rows = r.all()
    users = await get_users(db)

    sales = []
    for row in rows:
        uid, v, d, o, dl = row
        v, d, o, dl = (v or 0), (d or 0), (o or 0), (dl or 0)
        sales.append(SalesComparisonItem(
            user_id=uid, name=users.get(uid, f"用户{uid}"),
            store_visits=v, test_drives=d, orders=o, deliveries=dl,
            test_drive_cvr=round(o / d, 3) if d else 0,
            visit_to_drive_cvr=round(d / v, 3) if v else 0,
        ))

    n = len(sales) or 1
    avgs = {
        "store_visits": round(sum(s.store_visits for s in sales) / n, 1),
        "test_drives": round(sum(s.test_drives for s in sales) / n, 1),
        "orders": round(sum(s.orders for s in sales) / n, 1),
        "deliveries": round(sum(s.deliveries for s in sales) / n, 1),
        "test_drive_cvr": round(sum(s.test_drive_cvr for s in sales) / n, 3),
        "visit_to_drive_cvr": round(sum(s.visit_to_drive_cvr for s in sales) / n, 3),
    }

    return {
        "code": 200, "message": "success",
        "data": ComparisonData(
            period={"start": start_date, "end": end_date},
            sales=sales,
            averages=avgs,
        ).model_dump(),
    }


# ═══════════════════════════════════════════
# 8.4 周度趋势
# ═══════════════════════════════════════════

@router.get("/trend-weekly")
async def trend_weekly(
    weeks: int = Query(default=8, ge=2, le=52),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    # go back to monday of N weeks ago
    start_monday = today - timedelta(days=today.weekday()) - timedelta(weeks=weeks - 1)

    q = select(
        DailySales.report_date,
        func.sum(DailySales.store_visits),
        func.sum(DailySales.test_drives),
        func.sum(DailySales.orders_count),
        func.sum(DailySales.deliveries),
    ).where(
        DailySales.report_date >= start_monday.isoformat(),
    ).group_by(DailySales.report_date).order_by(DailySales.report_date)

    r = await db.execute(q)
    day_rows = r.all()

    # aggregate into weeks
    from collections import defaultdict
    wk = defaultdict(lambda: {"visits": 0, "drives": 0, "orders": 0, "deliveries": 0})

    for row in day_rows:
        d = row[0]
        if isinstance(d, str):
            d = datetime.strptime(d, "%Y-%m-%d").date()
        monday = d - timedelta(days=d.weekday())
        wk[monday]["visits"] += (row[1] or 0)
        wk[monday]["drives"] += (row[2] or 0)
        wk[monday]["orders"] += (row[3] or 0)
        wk[monday]["deliveries"] += (row[4] or 0)

    week_list = []
    for monday in sorted(wk.keys()):
        wd = wk[monday]
        sunday = monday + timedelta(days=6)
        cvr = round(wd["orders"] / wd["drives"], 3) if wd["drives"] else 0
        week_list.append(WeeklyTrendPoint(
            week_start=monday.isoformat(), week_end=sunday.isoformat(),
            store_visits=wd["visits"], test_drives=wd["drives"],
            orders=wd["orders"], deliveries=wd["deliveries"],
            test_drive_cvr=cvr,
        ))

    return {
        "code": 200, "message": "success",
        "data": WeeklyTrendData(weeks=week_list).model_dump(),
    }


# ═══════════════════════════════════════════
# 8.5 KPI达成进度
# ═══════════════════════════════════════════

@router.get("/kpi-progress")
async def kpi_progress(
    period: str = Query(default="this_month"),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()

    if period == "this_month":
        month_start = today.replace(day=1)
        month_end = today.replace(day=28) + timedelta(days=4)
        month_end = month_end.replace(day=1) - timedelta(days=1)
        days_total = month_end.day
        days_elapsed = today.day
    else:
        # default to this month
        month_start = today.replace(day=1)
        days_total = 31
        days_elapsed = today.day

    q = select(
        func.sum(DailySales.orders_count),
        func.sum(DailySales.deliveries),
    ).where(
        DailySales.report_date >= month_start.isoformat(),
        DailySales.report_date <= today.isoformat(),
    )
    r = await db.execute(q)
    act_orders, act_deliveries = r.one()
    act_orders = act_orders or 0
    act_deliveries = act_deliveries or 0

    # compute approximate CVR
    q2 = select(func.sum(DailySales.test_drives)).where(
        DailySales.report_date >= month_start.isoformat(),
        DailySales.report_date <= today.isoformat(),
    )
    r2 = await db.execute(q2)
    drives = r2.scalar() or 1

    targets = [
        KpiTarget(
            metric="orders", label="订单",
            target=150, actual=act_orders,
            pct=round(act_orders / 150, 3), on_track=act_orders / 150 >= days_elapsed / days_total,
        ),
        KpiTarget(
            metric="deliveries", label="交付",
            target=100, actual=act_deliveries,
            pct=round(act_deliveries / 100, 3), on_track=act_deliveries / 100 >= days_elapsed / days_total,
        ),
        KpiTarget(
            metric="test_drive_cvr", label="试驾转化率",
            target=0.30, actual=round(act_orders / drives, 3),
            pct=round(act_orders / drives / 0.30, 2),
            on_track=(act_orders / drives) >= 0.28,
        ),
    ]

    return {
        "code": 200, "message": "success",
        "data": KpiProgressData(
            period=today.strftime("%Y-%m"),
            days_elapsed=days_elapsed,
            days_total=days_total,
            progress_pct=round(days_elapsed / days_total, 3),
            targets=targets,
        ).model_dump(),
    }


# ═══════════════════════════════════════════
# 8.6 试驾转化率趋势
# ═══════════════════════════════════════════

@router.get("/test-drive-cvr-trend")
async def test_drive_cvr_trend(
    weeks: int = Query(default=12, ge=4, le=52),
    user_id: int = Query(default=0),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    start_monday = today - timedelta(days=today.weekday()) - timedelta(weeks=weeks - 1)

    q = select(
        DailySales.report_date,
        func.sum(DailySales.test_drives),
        func.sum(DailySales.orders_count),
    ).where(
        DailySales.report_date >= start_monday.isoformat(),
    )
    if user_id:
        q = q.where(DailySales.user_id == user_id)
    q = q.group_by(DailySales.report_date).order_by(DailySales.report_date)

    r = await db.execute(q)
    day_rows = r.all()

    from collections import defaultdict
    wk = defaultdict(lambda: {"drives": 0, "orders": 0})

    for row in day_rows:
        d = row[0]
        if isinstance(d, str):
            d = datetime.strptime(d, "%Y-%m-%d").date()
        monday = d - timedelta(days=d.weekday())
        wk[monday]["drives"] += (row[1] or 0)
        wk[monday]["orders"] += (row[2] or 0)

    series = []
    cvrs = []
    for monday in sorted(wk.keys()):
        wd = wk[monday]
        cvr = round(wd["orders"] / wd["drives"], 3) if wd["drives"] else 0
        cvrs.append(cvr)
        series.append(CvrTrendPoint(
            week_start=monday.isoformat(),
            test_drive_cvr=cvr,
            test_drives=wd["drives"],
            orders=wd["orders"],
        ))

    avg_cvr = round(sum(cvrs) / len(cvrs), 3) if cvrs else 0
    if len(cvrs) >= 2:
        first_half = sum(cvrs[:len(cvrs)//2]) / (len(cvrs)//2)
        second_half = sum(cvrs[len(cvrs)//2:]) / (len(cvrs) - len(cvrs)//2)
        if second_half - first_half > 0.02:
            trend = "up"
        elif first_half - second_half > 0.02:
            trend = "down"
        else:
            trend = "stable"
    else:
        trend = "stable"

    return {
        "code": 200, "message": "success",
        "data": CvrTrendData(series=series, avg_cvr=avg_cvr, trend=trend).model_dump(),
    }
