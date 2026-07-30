from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import verify_password, hash_password
from app.models.user import User
from app.schemas.settings import ProfileUpdate, PasswordChange, UserProfile

router = APIRouter(prefix="/api/v1/settings", tags=["设置"])


def fmt_dt(dt) -> str | None:
    if dt is None:
        return None
    if isinstance(dt, str):
        return dt[:19]
    return dt.strftime("%Y-%m-%d %H:%M")


def profile_response(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "employee_id": user.employee_id,
        "phone": user.phone,
        "role": user.role,
        "avatar_url": user.avatar_url,
        "is_active": user.is_active,
        "last_login_at": fmt_dt(user.last_login_at),
    }


@router.get("/profile")
async def get_profile(
    current_user=Depends(get_current_user),
):
    return {"code": 200, "message": "success", "data": profile_response(current_user)}


@router.put("/profile")
async def update_profile(
    body: ProfileUpdate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    current_user.name = body.name
    if body.phone is not None:
        current_user.phone = body.phone or None
    if body.avatar_url is not None:
        current_user.avatar_url = body.avatar_url or None
    current_user.updated_at = datetime.now()
    await db.commit()
    await db.refresh(current_user)
    return {"code": 200, "message": "个人信息更新成功", "data": profile_response(current_user)}


@router.put("/password")
async def change_password(
    body: PasswordChange,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not verify_password(body.old_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail={"code": 40000, "message": "原密码错误"})

    current_user.password_hash = hash_password(body.new_password)
    current_user.password_changed_at = datetime.now()
    current_user.updated_at = datetime.now()
    await db.commit()

    return {"code": 200, "message": "密码修改成功", "data": None}
