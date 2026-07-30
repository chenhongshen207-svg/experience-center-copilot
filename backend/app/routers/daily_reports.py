from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.daily_data import DailySales
from app.models.user import User
from app.schemas.daily_report import (
    DailyReportCreate, DailyReportUpdate, ReviewAction,
    DailyReportItem, DailyReportDetail, MonthlyStats,
)

router = APIRouter(prefix="/api/v1/daily-reports", tags=["日报"])


async def get_users_map(db: AsyncSession) -> dict[int, dict]:
    r = await db.execute(select(User.id, User.name, User.role))
    return {row[0]: {"name": row[1], "role": row[2]} for row in r.all()}


def fmt_dt(dt) -> str:
    if dt is None:
        return None
    if isinstance(dt, str):
        return dt[:19] if "T" in dt else dt
    return dt.strftime("%Y-%m-%d %H:%M")


def fmt_date(d) -> str:
    if isinstance(d, str):
        return d[:10]
    return d.isoformat()


def compute_cvrs(visits: int, drives: int, orders: int) -> tuple[float | None, float | None]:
    td_cvr = round(orders / drives, 3) if drives else None
    vd_cvr = round(drives / visits, 3) if visits else None
    return td_cvr, vd_cvr


def row_to_item(r, user_map: dict) -> dict:
    uid = r.user_id
    u = user_map.get(uid, {"name": f"User#{uid}", "role": "sales"})
    reviewer_name = None
    if r.reviewed_by:
        rv = user_map.get(r.reviewed_by, {"name": f"User#{r.reviewed_by}"})
        reviewer_name = rv["name"]
    return {
        "id": r.id, "user_id": uid, "user_name": u["name"],
        "report_date": fmt_date(r.report_date),
        "store_visits": r.store_visits, "test_drives": r.test_drives,
        "orders_count": r.orders_count, "deliveries": r.deliveries,
        "test_drive_cvr": r.test_drive_cvr, "visit_to_drive_cvr": r.visit_to_drive_cvr,
        "notes": r.notes, "status": r.status, "is_anomaly": r.is_anomaly,
        "anomaly_reason": r.anomaly_reason,
        "reviewed_by": r.reviewed_by, "reviewer_name": reviewer_name,
        "reviewed_at": fmt_dt(r.reviewed_at), "review_note": r.review_note,
        "created_at": fmt_dt(r.created_at),
    }


# ═══════════════════════════════════════════
# 9.1 提交日报
# ═══════════════════════════════════════════

@router.post("")
async def create_daily_report(
    body: DailyReportCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rpt_date = body.report_date
    today = date.today().isoformat()

    if rpt_date > today:
        raise HTTPException(status_code=400, detail="不能提交未来日期")

    existing = await db.execute(
        select(DailySales).where(
            DailySales.user_id == current_user.id,
            DailySales.report_date == rpt_date,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="该日期已提交日报，请刷新后编辑")

    td_cvr, vd_cvr = compute_cvrs(body.store_visits, body.test_drives, body.orders_count)
    is_anomaly = False
    anomaly_reason = None
    if body.store_visits >= 200:
        is_anomaly = True
        anomaly_reason = f"进店量异常偏高 ({body.store_visits})"

    doc = DailySales(
        user_id=current_user.id,
        report_date=rpt_date,
        store_visits=body.store_visits,
        test_drives=body.test_drives,
        orders_count=body.orders_count,
        deliveries=body.deliveries,
        test_drive_cvr=td_cvr,
        visit_to_drive_cvr=vd_cvr,
        notes=body.notes or None,
        status="submitted",
        is_anomaly=is_anomaly,
        anomaly_reason=anomaly_reason,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    user_map = await get_users_map(db)
    return {
        "code": 200, "message": "日报提交成功",
        "data": row_to_item(doc, user_map),
    }


# ═══════════════════════════════════════════
# 9.2 日报列表（当前用户）
# ═══════════════════════════════════════════

@router.get("")
async def list_my_reports(
    start_date: str = Query(default=""),
    end_date: str = Query(default=""),
    status: str = Query(default=""),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=31, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    if not start_date:
        start_date = today.replace(day=1).isoformat()
    if not end_date:
        end_date = today.isoformat()

    q = select(DailySales).where(
        DailySales.user_id == current_user.id,
        DailySales.report_date >= start_date,
        DailySales.report_date <= end_date,
    )
    if status:
        q = q.where(DailySales.status == status)

    count_q = select(func.count(DailySales.id)).where(
        DailySales.user_id == current_user.id,
        DailySales.report_date >= start_date,
        DailySales.report_date <= end_date,
    )
    if status:
        count_q = count_q.where(DailySales.status == status)
    total = (await db.execute(count_q)).scalar() or 0

    q = q.order_by(DailySales.report_date.desc()).offset((page - 1) * page_size).limit(page_size)
    r = await db.execute(q)
    rows = r.scalars().all()

    user_map = await get_users_map(db)
    return {
        "code": 200, "message": "success",
        "data": {
            "items": [row_to_item(rw, user_map) for rw in rows],
            "pagination": {
                "page": page, "page_size": page_size, "total": total,
                "total_pages": max(1, (total + page_size - 1) // page_size),
            },
        },
    }


# ═══════════════════════════════════════════
# 9.3 检查今日是否已提交
# ═══════════════════════════════════════════

@router.get("/today")
async def check_today(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    today = date.today().isoformat()
    r = await db.execute(
        select(DailySales).where(
            DailySales.user_id == current_user.id,
            DailySales.report_date == today,
        )
    )
    doc = r.scalar_one_or_none()
    if doc:
        user_map = await get_users_map(db)
        return {"code": 200, "message": "已提交", "data": row_to_item(doc, user_map)}
    return {"code": 200, "message": "未提交", "data": None}


# ═══════════════════════════════════════════
# 9.4 日报详情
# ═══════════════════════════════════════════

@router.get("/{report_id}")
async def get_report_detail(
    report_id: int,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    r = await db.execute(select(DailySales).where(DailySales.id == report_id))
    doc = r.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="日报不存在")

    if current_user.role not in ("admin", "manager") and doc.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="无权查看")

    user_map = await get_users_map(db)
    item = row_to_item(doc, user_map)
    item["updated_at"] = fmt_dt(doc.updated_at)
    return {"code": 200, "message": "success", "data": item}


# ═══════════════════════════════════════════
# 9.5 编辑日报
# ═══════════════════════════════════════════

@router.put("/{report_id}")
async def update_daily_report(
    report_id: int,
    body: DailyReportUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    r = await db.execute(select(DailySales).where(DailySales.id == report_id))
    doc = r.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="日报不存在")
    if doc.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="只能编辑自己的日报")
    if doc.status in ("reviewed", "locked"):
        raise HTTPException(status_code=400, detail="已审核/锁定状态不可编辑")

    changed = False
    for field in ("store_visits", "test_drives", "orders_count", "deliveries", "notes"):
        v = getattr(body, field)
        if v is not None:
            setattr(doc, field, v)
            changed = True

    if changed:
        td_cvr, vd_cvr = compute_cvrs(doc.store_visits, doc.test_drives, doc.orders_count)
        doc.test_drive_cvr = td_cvr
        doc.visit_to_drive_cvr = vd_cvr
        doc.updated_at = datetime.now()
        await db.commit()
        await db.refresh(doc)

    user_map = await get_users_map(db)
    return {"code": 200, "message": "更新成功", "data": row_to_item(doc, user_map)}


# ═══════════════════════════════════════════
# 9.6 待审核列表（经理/管理员）
# ═══════════════════════════════════════════

@router.get("/reviews/pending")
async def pending_reviews(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="无审核权限")

    q = select(DailySales).where(DailySales.status == "submitted")
    count_q = select(func.count(DailySales.id)).where(DailySales.status == "submitted")
    total = (await db.execute(count_q)).scalar() or 0

    q = q.order_by(DailySales.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    r = await db.execute(q)
    rows = r.scalars().all()

    user_map = await get_users_map(db)
    return {
        "code": 200, "message": "success",
        "data": {
            "items": [row_to_item(rw, user_map) for rw in rows],
            "pagination": {
                "page": page, "page_size": page_size, "total": total,
                "total_pages": max(1, (total + page_size - 1) // page_size),
            },
        },
    }


# ═══════════════════════════════════════════
# 9.7 审核操作
# ═══════════════════════════════════════════

@router.post("/{report_id}/review")
async def review_report(
    report_id: int,
    body: ReviewAction,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="无审核权限")

    r = await db.execute(select(DailySales).where(DailySales.id == report_id))
    doc = r.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="日报不存在")
    if doc.status != "submitted":
        raise HTTPException(status_code=400, detail="该日报非待审核状态")

    if body.action == "approved":
        doc.status = "reviewed"
    elif body.action == "rejected":
        doc.status = "rejected"
    else:
        raise HTTPException(status_code=400, detail="action 必须为 approved 或 rejected")

    doc.reviewed_by = current_user.id
    doc.reviewed_at = datetime.now()
    doc.review_note = body.review_note or None
    await db.commit()
    await db.refresh(doc)

    user_map = await get_users_map(db)
    return {"code": 200, "message": "审核完成", "data": row_to_item(doc, user_map)}


# ═══════════════════════════════════════════
# 9.8 月度统计
# ═══════════════════════════════════════════

@router.get("/stats/monthly")
async def monthly_stats(
    year: int = Query(default=0, ge=0),
    month: int = Query(default=0, ge=0, le=12),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    if not year:
        year = today.year
    if not month:
        month = today.month

    month_start = date(year, month, 1)
    if month == 12:
        month_end = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        month_end = date(year, month + 1, 1) - timedelta(days=1)

    q = select(
        func.count(DailySales.id),
        func.sum(case((DailySales.status == "reviewed", 1), else_=0)),
        func.sum(DailySales.store_visits),
        func.sum(DailySales.test_drives),
        func.sum(DailySales.orders_count),
        func.sum(DailySales.deliveries),
    ).where(
        DailySales.report_date >= month_start.isoformat(),
        DailySales.report_date <= month_end.isoformat(),
    )
    if current_user.role == "sales":
        q = q.where(DailySales.user_id == current_user.id)
    r = await db.execute(q)
    reported, approved, visits, drives, orders, deliveries = r.one()
    reported = reported or 0
    approved = approved or 0
    visits = visits or 0
    drives = drives or 0
    orders = orders or 0
    deliveries = deliveries or 0

    workdays = 0
    d = month_start
    while d <= min(month_end, today):
        if d.weekday() < 5:
            workdays += 1
        d += timedelta(days=1)
    if workdays == 0:
        workdays = 1

    avg_cvr = round(orders / drives, 3) if drives else 0

    return {
        "code": 200, "message": "success",
        "data": {
            "year": year, "month": month,
            "total_days": month_end.day,
            "reported_days": reported,
            "approved_days": approved,
            "total_visits": visits, "total_drives": drives,
            "total_orders": orders, "total_deliveries": deliveries,
            "avg_cvr": avg_cvr,
            "submission_rate": round(reported / workdays, 2),
        },
    }
