import uuid
import time
import io
from urllib.parse import quote
from datetime import date, datetime
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, UploadFile, File, Form, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.daily_data import DailySales
from app.models.customer import Customer
from app.models.user import User
from app.schemas.imports import (
    ImportPreviewResponse,
    ImportConfirmRequest,
    ImportResultResponse,
    ErrorRow,
)

router = APIRouter(prefix="/api/v1/imports", tags=["数据导入"])

# In-memory session cache: {session_key: {type, rows, expires_at}}
_SESSIONS: dict[str, dict[str, Any]] = {}
_SESSION_TTL = 300


def _cleanup():
    now = time.time()
    expired = [k for k, v in _SESSIONS.items() if v["expires_at"] < now]
    for k in expired:
        del _SESSIONS[k]


# ═══════════════════════════════════════════
# TEMPLATE DEFINITIONS
# ═══════════════════════════════════════════

TEMPLATES: dict[str, dict[str, Any]] = {
    "daily_reports": {
        "filename": "日报导入模板.xlsx",
        "columns": ["日期", "销售员工号", "进店量", "试驾量", "订单量", "交付量", "备注"],
        "required": ["日期", "销售员工号", "进店量", "试驾量", "订单量", "交付量"],
    },
    "customers": {
        "filename": "客户导入模板.xlsx",
        "columns": ["姓名", "电话", "性别", "来源", "等级", "状态", "销售顾问ID", "备注"],
        "required": ["姓名", "电话", "来源", "等级", "状态", "销售顾问ID"],
    },
    "test_drives": {
        "filename": "试驾导入模板.xlsx",
        "columns": ["客户姓名", "车型", "试驾日期", "销售顾问ID", "状态", "评分"],
        "required": ["客户姓名", "车型", "试驾日期", "销售顾问ID", "状态"],
    },
}

VALID_GENDERS = {"male", "female", "other"}
VALID_SOURCES = {"walk_in", "online_leads", "referral", "event", "other"}
VALID_LEVELS = {"A", "B", "C", "D"}
VALID_CUSTOMER_STATUSES = {
    "new_lead", "contacted", "interested", "test_drive_booked",
    "test_driven", "ordered", "delivered", "lost",
}
VALID_TEST_DRIVE_STATUSES = {"completed", "scheduled", "no_show", "cancelled"}


# ═══════════════════════════════════════════
# GET /template/{type}
# ═══════════════════════════════════════════

@router.get("/template/{data_type}")
async def download_template(data_type: str):
    if data_type not in TEMPLATES:
        return {"code": 404, "message": f"Unknown type: {data_type}"}

    t = TEMPLATES[data_type]
    df = pd.DataFrame(columns=t["columns"])
    output = io.BytesIO()
    df.to_excel(output, index=False, sheet_name="Sheet1")
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(t['filename'])}"},
    )


# ═══════════════════════════════════════════
# POST /upload — parse & validate, cache, return preview
# ═══════════════════════════════════════════

@router.post("/upload")
async def upload_excel(
    file: UploadFile = File(...),
    data_type: str = Form(...),
    db: AsyncSession = Depends(get_db),
):
    _cleanup()

    if data_type not in TEMPLATES:
        return {"code": 400, "message": f"不支持的数据类型: {data_type}"}

    t = TEMPLATES[data_type]
    contents = await file.read()

    try:
        df = pd.read_excel(io.BytesIO(contents), dtype=str)
    except Exception as e:
        return {"code": 400, "message": f"Excel 文件解析失败: {str(e)}"}

    if df.empty:
        return {"code": 400, "message": "Excel 文件为空或没有数据行"}

    # Normalize column names
    df.columns = [c.strip() for c in df.columns]
    missing = [c for c in t["required"] if c not in df.columns]
    if missing:
        return {"code": 400, "message": f"缺少必填列: {', '.join(missing)}"}

    # Pre-load user lookup
    user_result = await db.execute(select(User.id, User.name))
    users_by_id = {row[0]: row[1] for row in user_result.all()}
    users_by_name = {row[1]: row[0] for row in user_result.all()}

    headers = t["columns"]
    preview_rows: list[list[Any]] = []
    error_rows: list[ErrorRow] = []
    valid_count = 0
    total_count = len(df)

    for idx, (_, row) in enumerate(df.iterrows()):
        row_num = idx + 2  # Excel row (1-indexed + header)
        errors: list[str] = []

        if data_type == "daily_reports":
            errors = _validate_daily_report(row, users_by_id)
        elif data_type == "customers":
            errors = _validate_customer(row, users_by_id)
        elif data_type == "test_drives":
            errors = _validate_test_drive(row, users_by_id)

        values = []
        for col in headers:
            v = row.get(col, "")
            values.append(str(v) if pd.notna(v) else "")

        preview_rows.append(values)
        if errors:
            error_rows.append(ErrorRow(row=row_num, errors=errors))
        else:
            valid_count += 1

        if len(preview_rows) >= 100:
            preview_rows = preview_rows[:100]

    # Truncate preview
    display_preview = preview_rows[:20]

    session_key = str(uuid.uuid4())
    _SESSIONS[session_key] = {
        "type": data_type,
        "rows": [dict(r) for _, r in df.iterrows()],
        "expires_at": time.time() + _SESSION_TTL,
    }

    return {
        "code": 200,
        "message": "success",
        "data": {
            "session_key": session_key,
            "type": data_type,
            "headers": headers,
            "preview_rows": display_preview,
            "total_count": total_count,
            "valid_count": valid_count,
            "error_rows": error_rows,
        },
    }


# ═══════════════════════════════════════════
# POST /confirm — bulk insert from cache
# ═══════════════════════════════════════════

@router.post("/confirm")
async def confirm_import(
    body: ImportConfirmRequest,
    db: AsyncSession = Depends(get_db),
):
    _cleanup()

    session = _SESSIONS.pop(body.session_key, None)
    if session is None:
        return {"code": 404, "message": "会话已过期，请重新上传"}

    if session["type"] != body.type:
        return {"code": 400, "message": "数据类型不匹配"}

    rows = session["rows"]
    t = TEMPLATES[body.type]

    # Pre-load user lookup
    user_result = await db.execute(select(User.id, User.name))
    users_by_id = {row[0]: row[1] for row in user_result.all()}
    users_by_name = {row[1]: row[0] for row in user_result.all()}

    inserted = 0
    skipped = 0
    errors: list[ErrorRow] = []

    if body.type == "daily_reports":
        for idx, row in enumerate(rows):
            row_num = idx + 2
            errs = _validate_daily_report(row, users_by_id)
            if errs:
                skipped += 1
                errors.append(ErrorRow(row=row_num, errors=errs))
                continue
            uid = int(row.get("销售员工号", "0"))
            rpt_date = pd.to_datetime(row["日期"]).date()
            visits = int(float(row["进店量"]))
            drives = int(float(row["试驾量"]))
            orders = int(float(row["订单量"]))
            deliveries = int(float(row["交付量"]))
            notes_val = row.get("备注", "")
            notes_val = str(notes_val) if pd.notna(notes_val) else None

            dv_cvr = round(orders / drives, 3) if drives else None
            vd_cvr = round(drives / visits, 3) if visits else None

            rec = DailySales(
                user_id=uid,
                report_date=rpt_date,
                store_visits=visits,
                test_drives=drives,
                orders_count=orders,
                deliveries=deliveries,
                test_drive_cvr=dv_cvr,
                visit_to_drive_cvr=vd_cvr,
                notes=notes_val,
                status="submitted",
                is_anomaly=visits >= 200,
                anomaly_reason=f"进店量异常偏高 ({visits})" if visits >= 200 else None,
            )
            db.add(rec)
            inserted += 1

    elif body.type == "customers":
        for idx, row in enumerate(rows):
            row_num = idx + 2
            errs = _validate_customer(row, users_by_id)
            if errs:
                skipped += 1
                errors.append(ErrorRow(row=row_num, errors=errs))
                continue

            notes_val = row.get("备注", "")
            notes_val = str(notes_val) if pd.notna(notes_val) else None

            rec = Customer(
                name=str(row["姓名"]).strip(),
                phone=str(row["电话"]).strip(),
                gender=str(row.get("性别", "")).strip() or None,
                source=str(row["来源"]).strip(),
                level=str(row["等级"]).strip(),
                status=str(row["状态"]).strip(),
                assigned_to=int(float(row["销售顾问ID"])),
                notes=notes_val,
                is_deleted=False,
            )
            db.add(rec)
            inserted += 1

    elif body.type == "test_drives":
        # Test drives: no DB table yet; count as "skipped" with note
        for idx, row in enumerate(rows):
            row_num = idx + 2
            errs = _validate_test_drive(row, users_by_id)
            if errs:
                skipped += 1
                errors.append(ErrorRow(row=row_num, errors=errs))
            else:
                skipped += 1
                errors.append(ErrorRow(row=row_num, errors=["试驾记录表尚未支持数据库写入，请使用前端页面管理"]))

    await db.commit()

    return {
        "code": 200,
        "message": "success",
        "data": {
            "message": f"导入完成: 成功 {inserted} 条, 跳过 {skipped} 条",
            "inserted": inserted,
            "skipped": skipped,
            "errors": errors,
        },
    }


# ═══════════════════════════════════════════
# VALIDATORS
# ═══════════════════════════════════════════

def _validate_daily_report(row: pd.Series, users_by_id: dict[int, str]) -> list[str]:
    errors: list[str] = []
    val = row.get("日期")
    if pd.isna(val):
        errors.append("日期不能为空")
    else:
        try:
            pd.to_datetime(val)
        except Exception:
            errors.append(f"日期格式无效: {val}")

    uid_val = row.get("销售员工号")
    if pd.isna(uid_val):
        errors.append("销售员工号不能为空")
    else:
        try:
            uid = int(float(uid_val))
            if uid not in users_by_id:
                errors.append(f"销售员工号不存在: {uid}")
        except ValueError:
            errors.append(f"销售员工号格式无效: {uid_val}")

    def _check_int(col: str, name: str, lo: int, hi: int):
        v = row.get(col)
        if pd.isna(v):
            errors.append(f"{name}不能为空")
            return
        try:
            n = int(float(v))
            if n < lo or n > hi:
                errors.append(f"{name}超出范围 ({lo}-{hi}): {n}")
        except ValueError:
            errors.append(f"{name}格式无效: {v}")

    _check_int("进店量", "进店量", 0, 9999)
    _check_int("试驾量", "试驾量", 0, 9999)
    _check_int("订单量", "订单量", 0, 9999)
    _check_int("交付量", "交付量", 0, 9999)

    return errors


def _validate_customer(row: pd.Series, users_by_id: dict[int, str]) -> list[str]:
    errors: list[str] = []

    name = row.get("姓名")
    if pd.isna(name) or str(name).strip() == "":
        errors.append("姓名不能为空")

    phone = row.get("电话")
    if pd.isna(phone) or str(phone).strip() == "":
        errors.append("电话不能为空")

    src = row.get("来源")
    if pd.isna(src):
        errors.append("来源不能为空")
    elif str(src).strip() not in VALID_SOURCES:
        errors.append(f"来源无效 '{src}'，可选: {', '.join(sorted(VALID_SOURCES))}")

    lvl = row.get("等级")
    if pd.isna(lvl):
        errors.append("等级不能为空")
    elif str(lvl).strip() not in VALID_LEVELS:
        errors.append(f"等级无效 '{lvl}'，可选: {', '.join(sorted(VALID_LEVELS))}")

    st = row.get("状态")
    if pd.isna(st):
        errors.append("状态不能为空")
    elif str(st).strip() not in VALID_CUSTOMER_STATUSES:
        errors.append(f"状态无效 '{st}'")

    uid_val = row.get("销售顾问ID")
    if pd.isna(uid_val):
        errors.append("销售顾问ID不能为空")
    else:
        try:
            uid = int(float(uid_val))
            if uid not in users_by_id:
                errors.append(f"销售顾问ID不存在: {uid}")
        except ValueError:
            errors.append(f"销售顾问ID格式无效: {uid_val}")

    g = row.get("性别")
    if pd.notna(g) and str(g).strip():
        if str(g).strip() not in VALID_GENDERS:
            errors.append(f"性别无效 '{g}'，可选: male, female, other")

    return errors


def _validate_test_drive(row: pd.Series, users_by_id: dict[int, str]) -> list[str]:
    errors: list[str] = []

    name = row.get("客户姓名")
    if pd.isna(name) or str(name).strip() == "":
        errors.append("客户姓名不能为空")

    vehicle = row.get("车型")
    if pd.isna(vehicle) or str(vehicle).strip() == "":
        errors.append("车型不能为空")

    dt = row.get("试驾日期")
    if pd.isna(dt):
        errors.append("试驾日期不能为空")
    else:
        try:
            pd.to_datetime(dt)
        except Exception:
            errors.append(f"试驾日期格式无效: {dt}")

    uid_val = row.get("销售顾问ID")
    if pd.isna(uid_val):
        errors.append("销售顾问ID不能为空")
    else:
        try:
            uid = int(float(uid_val))
            if uid not in users_by_id:
                errors.append(f"销售顾问ID不存在: {uid}")
        except ValueError:
            errors.append(f"销售顾问ID格式无效: {uid_val}")

    st = row.get("状态")
    if pd.isna(st):
        errors.append("状态不能为空")
    elif str(st).strip() not in VALID_TEST_DRIVE_STATUSES:
        errors.append(f"状态无效 '{st}'，可选: {', '.join(sorted(VALID_TEST_DRIVE_STATUSES))}")

    score = row.get("评分")
    if pd.notna(score) and str(score).strip():
        try:
            s = int(float(score))
            if s < 1 or s > 5:
                errors.append(f"评分超出范围 (1-5): {s}")
        except ValueError:
            errors.append(f"评分格式无效: {score}")

    return errors
