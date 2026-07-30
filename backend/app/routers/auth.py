from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.user import LoginRequest, LoginResponse, TokenResponse, UserInfo
from datetime import datetime

router = APIRouter(prefix="/api/v1/auth", tags=["认证"])


@router.post("/login", response_model=dict)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User).where(User.employee_id == req.employee_id)
    )
    user = result.scalar_one_or_none()

    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail={"code": 40100, "message": "工号或密码错误"})

    if not user.is_active:
        raise HTTPException(status_code=403, detail={"code": 40301, "message": "账号已被停用"})

    user.last_login_at = datetime.now()
    user.login_attempts = 0
    await db.commit()

    token = create_access_token(data={"sub": str(user.id), "role": user.role})
    user_info = UserInfo.model_validate(user)

    return {
        "code": 200,
        "message": "success",
        "data": {
            "token": {"access_token": token, "token_type": "bearer"},
            "user": user_info.model_dump(),
        },
    }
