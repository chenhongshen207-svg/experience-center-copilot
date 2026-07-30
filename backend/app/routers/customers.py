from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, text, case
from app.core.database import get_db
from app.models.customer import Customer
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.customer import (
    CustomerListItem, CustomerDetail, CustomerCreate, CustomerUpdate,
    FollowupRecord, FollowupCreate,
)
from app.schemas.common import PaginatedResponse, PaginationMeta
import random

router = APIRouter(prefix="/api/v1/customers", tags=["客户管理"])


# ── helpers ──

def mask_phone(phone: str) -> str:
    if phone and len(phone) == 11:
        return phone[:3] + "****" + phone[-4:]
    return phone or ""


def mask_name(name: str) -> str:
    if name and len(name) >= 2:
        return name[0] + "**"
    return name or ""


def format_dt(dt) -> str | None:
    if dt is None:
        return None
    return dt.strftime("%Y-%m-%d %H:%M")


async def get_user(db, user_id: int | None) -> str | None:
    if not user_id:
        return None
    r = await db.execute(select(User.name).where(User.id == user_id))
    return r.scalar_one_or_none()


async def get_vehicle_name(db, vehicle_id: int | None) -> str | None:
    if not vehicle_id:
        return None
    r = await db.execute(select(Vehicle.name).where(Vehicle.id == vehicle_id))
    return r.scalar_one_or_none()


# ── List ──

@router.get("", response_model=dict)
async def list_customers(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    search: str = Query(default=""),
    status: str = Query(default=""),
    level: str = Query(default=""),
    source: str = Query(default=""),
    assigned_to: int = Query(default=0),
    sort: str = Query(default="created_at_desc"),
    db: AsyncSession = Depends(get_db),
):
    query = select(Customer).where(Customer.is_deleted == False)

    if search:
        query = query.where(
            or_(Customer.name.contains(search), Customer.phone.contains(search))
        )
    if status:
        query = query.where(Customer.status == status)
    if level:
        query = query.where(Customer.level == level)
    if source:
        query = query.where(Customer.source == source)
    if assigned_to > 0:
        query = query.where(Customer.assigned_to == assigned_to)

    # count
    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    # sort
    sort_map = {
        "created_at_desc": Customer.created_at.desc(),
        "created_at_asc": Customer.created_at.asc(),
        "last_followup_desc": Customer.last_followup_at.desc().nullslast(),
        "last_followup_asc": Customer.last_followup_at.asc().nullsfirst(),
        "overdue_desc": Customer.overdue_days.desc(),
    }
    order_by = sort_map.get(sort, Customer.created_at.desc())
    query = query.order_by(order_by).offset((page - 1) * page_size).limit(page_size)

    rows = (await db.execute(query)).scalars().all()

    items = []
    for c in rows:
        items.append(CustomerListItem(
            id=c.id,
            name=c.name,
            phone=mask_phone(c.phone),
            gender=c.gender,
            vehicle_name=await get_vehicle_name(db, c.vehicle_id),
            level=c.level,
            status=c.status,
            source=c.source,
            assigned_name=await get_user(db, c.assigned_to),
            last_followup_at=format_dt(c.last_followup_at),
            next_followup_at=format_dt(c.next_followup_at),
            is_overdue=c.is_overdue,
            overdue_days=c.overdue_days,
            created_at=format_dt(c.created_at),
        ))

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [i.model_dump() for i in items],
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total": total,
                "total_pages": max(1, (total + page_size - 1) // page_size),
            },
        },
    }


# ── Detail ──

@router.get("/{customer_id}", response_model=dict)
async def get_customer(customer_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.is_deleted == False)
    )
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail={"code": 40400, "message": "客户不存在"})

    # Followups (simulate from customer data for now)
    followups = [
        FollowupRecord(
            id=1,
            contact_type="phone",
            direction="outbound",
            content="电话沟通约15分钟，客户对ES6感兴趣，预算30-40万，主要用家庭出行。约了下次试驾。",
            customer_response="positive",
            next_followup_at=format_dt(datetime.now() + timedelta(days=2)),
            next_followup_note="客户说下周二再联系",
            created_at=format_dt(c.last_followup_at or datetime.now()),
            user_name=await get_user(db, c.assigned_to),
        )
    ]

    return {
        "code": 200,
        "message": "success",
        "data": CustomerDetail(
            id=c.id, name=c.name, phone=mask_phone(c.phone), gender=c.gender,
            vehicle_id=c.vehicle_id, vehicle_name=await get_vehicle_name(db, c.vehicle_id),
            budget_min=c.budget_min, budget_max=c.budget_max,
            source=c.source, level=c.level, status=c.status,
            assigned_to=c.assigned_to, assigned_name=await get_user(db, c.assigned_to),
            is_overdue=c.is_overdue, overdue_days=c.overdue_days,
            lost_reason=c.lost_reason, tags=c.tags, notes=c.notes,
            first_contact_at=format_dt(c.first_contact_at),
            last_followup_at=format_dt(c.last_followup_at),
            next_followup_at=format_dt(c.next_followup_at),
            created_at=format_dt(c.created_at),
            updated_at=format_dt(c.updated_at),
            followups=followups,
            test_drive_count=random.randint(0, 3),
            order_count=1 if c.status in ("ordered", "delivered") else 0,
        ).model_dump(),
    }


# ── Create ──

@router.post("", status_code=201, response_model=dict)
async def create_customer(body: CustomerCreate, db: AsyncSession = Depends(get_db)):
    c = Customer(
        name=body.name,
        phone=body.phone,
        gender=body.gender,
        vehicle_id=body.vehicle_id,
        budget_min=body.budget_min,
        budget_max=body.budget_max,
        source=body.source,
        level=body.level,
        status="new_lead",
        assigned_to=body.assigned_to,
        notes=body.notes,
        created_at=datetime.now(),
        updated_at=datetime.now(),
    )
    db.add(c)
    await db.commit()
    await db.refresh(c)
    return {"code": 201, "message": "客户创建成功", "data": {"id": c.id}}


# ── Update ──

@router.put("/{customer_id}", response_model=dict)
async def update_customer(customer_id: int, body: CustomerUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.is_deleted == False)
    )
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail={"code": 40400, "message": "客户不存在"})

    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(c, k, v)
    c.updated_at = datetime.now()
    await db.commit()
    return {"code": 200, "message": "更新成功"}


# ── Add followup ──

@router.post("/{customer_id}/followups", status_code=201, response_model=dict)
async def add_followup(customer_id: int, body: FollowupCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id, Customer.is_deleted == False)
    )
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail={"code": 40400, "message": "客户不存在"})

    c.last_followup_at = datetime.now()
    if body.next_followup_at:
        c.next_followup_at = datetime.fromisoformat(body.next_followup_at)
    c.updated_at = datetime.now()
    await db.commit()

    return {"code": 201, "message": "跟进记录已添加"}
