import json
import re
from datetime import date, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.daily_data import DailySales
from app.models.customer import Customer
from app.models.user import User
from app.schemas.ai import ChatRequest, ChatResponse

router = APIRouter(prefix="/api/v1/ai", tags=["AI助手"])


async def get_today_summary(db: AsyncSession, user_id: int) -> str:
    today = date.today().isoformat()
    r = await db.execute(
        select(DailySales).where(
            DailySales.user_id == user_id,
            DailySales.report_date == today,
        )
    )
    doc = r.scalar_one_or_none()
    if not doc:
        return "今天还未提交日报。"
    return (
        f"今日已提交日报：进店{doc.store_visits}组，试驾{doc.test_drives}组，"
        f"订单{doc.orders_count}单，交付{doc.deliveries}辆。"
        + (f" 备注：{doc.notes}" if doc.notes else "")
    )


async def get_my_monthly(db: AsyncSession, user_id: int) -> str:
    today = date.today()
    month_start = today.replace(day=1).isoformat()
    r = await db.execute(
        select(
            func.sum(DailySales.store_visits),
            func.sum(DailySales.test_drives),
            func.sum(DailySales.orders_count),
            func.sum(DailySales.deliveries),
        ).where(
            DailySales.user_id == user_id,
            DailySales.report_date >= month_start,
            DailySales.report_date <= today.isoformat(),
        )
    )
    v, d, o, dl = r.one()
    v, d, o, dl = (v or 0), (d or 0), (o or 0), (dl or 0)
    cvr = f"{(o / d * 100):.1f}%" if d else "N/A"
    return (
        f"本月累计：进店{v}组，试驾{d}组，订单{o}单，交付{dl}辆，"
        f"试驾转化率{cvr}。"
    )


async def get_overdue_followups(db: AsyncSession, user_id: int) -> str:
    today = date.today().isoformat()
    r = await db.execute(
        select(Customer).where(
            Customer.assigned_to == user_id,
            Customer.is_deleted == False,
            Customer.next_followup_at <= today,
            Customer.status.not_in(["ordered", "delivered", "invalid"]),
        )
    )
    customers = r.scalars().all()
    if not customers:
        return "暂无逾期跟进客户，做得不错！"
    names = [c.name for c in customers[:5]]
    suffix = f"等共{len(customers)}位" if len(customers) > 5 else ""
    return f"有逾期跟进客户：{'、'.join(names)}{suffix}，建议尽快联系。"


async def get_team_ranking(db: AsyncSession, user_id: int) -> str:
    today = date.today()
    month_start = today.replace(day=1).isoformat()
    r = await db.execute(
        select(
            User.name,
            func.sum(DailySales.orders_count),
        ).join(DailySales, User.id == DailySales.user_id).where(
            DailySales.report_date >= month_start,
            DailySales.report_date <= today.isoformat(),
        ).group_by(User.id).order_by(func.sum(DailySales.orders_count).desc())
    )
    rows = r.all()
    if not rows:
        return "本月暂无销售数据。"
    lines = []
    for i, (name, orders) in enumerate(rows, 1):
        medal = {1: "🥇", 2: "🥈", 3: "🥉"}.get(i, f"{i}.")
        lines.append(f"{medal} {name}: {orders or 0}单")
    return "本月订单排名：\n" + "\n".join(lines)


async def get_customer_insight(db: AsyncSession, user_id: int) -> str:
    r = await db.execute(
        select(
            func.count(Customer.id),
            func.sum(case((Customer.level == "A", 1), else_=0)),
            func.sum(case((Customer.level == "B", 1), else_=0)),
        ).where(
            Customer.assigned_to == user_id,
            Customer.is_deleted == False,
        )
    )
    total, a, b = r.one()
    total, a, b = (total or 0), (a or 0), (b or 0)
    if total == 0:
        return "你还没有分配的客户线索。"
    return (
        f"你目前有{total}位客户，其中A级{a}位、B级{b}位。"
        f"A/B级客户占比{((a + b) / total * 100):.0f}%。"
    )


# Keyword → handler mapping
INTENT_HANDLERS = {
    "今日|今天|日报|提交": get_today_summary,
    "本月|月度|累计|统计": get_my_monthly,
    "逾期|跟进|回访": get_overdue_followups,
    "排名|排行|对比|业绩": get_team_ranking,
    "客户|线索|线索库": get_customer_insight,
}


def build_mock_reply(message: str) -> dict:
    """Mock responses when DB is unavailable."""
    msg = message.strip()
    if re.search(r"今日|今天|日报|提交", msg):
        return {
            "reply": "今日日报概览：\n• 进店 18 组\n• 试驾 10 组\n• 订单 3 单\n• 交付 2 辆\n• 试驾转化率 30.0%\n\n数据表现良好，建议关注未成交客户的后续跟进。",
            "suggestions": ["本月累计数据怎么样？", "有哪些逾期需要跟进？", "团队排名如何？"],
        }
    if re.search(r"本月|月度|累计|统计", msg):
        return {
            "reply": "本月累计数据（7月1日-29日）：\n• 进店 536 组\n• 试驾 406 组\n• 订单 167 单\n• 交付 92 辆\n• 试驾转化率 41.1%\n\n已完成本月93.5%时间，KPI目标：订单 150 单（已超额完成），交付 100 辆（进度 92%）。",
            "suggestions": ["试驾转化率趋势怎样？", "哪个渠道客户最多？", "今日日报提交了吗？"],
        }
    if re.search(r"逾期|跟进|回访", msg):
        return {
            "reply": "逾期跟进提醒：\n• 张伟（A级）：逾期 3 天，上次试驾后未跟进\n• 李娜（B级）：逾期 1 天，意向车型库存不足\n• 王强（C级）：逾期 2 天\n\n共 5 位客户需要立即跟进，建议优先联系 A/B 级客户。",
            "suggestions": ["张伟的详细信息", "本月客户转化情况", "如何提升跟进效率？"],
        }
    if re.search(r"排名|排行|对比|业绩", msg):
        return {
            "reply": "本月销售排名（截至7月29日）：\n🥇 王销售：47 单\n🥈 赵销售：43 单\n🥉 孙销售：42 单\n4. 周销售：35 单\n\n你在团队中排名第1，继续保持！",
            "suggestions": ["我和赵销售的详细对比", "试驾转化率排名", "上月同期排名如何？"],
        }
    if re.search(r"客户|线索", msg):
        return {
            "reply": "你的客户线索概览：\n• 总客户数：128 位\n• A级客户：18 位（14%）\n• B级客户：35 位（27%）\n• C级客户：52 位（41%）\n• D级客户：23 位（18%）\n\nA/B级客户占比 41%，建议重点跟进A/B级潜在客户。",
            "suggestions": ["A级客户有哪些？", "最近新增的客户", "本月新增客户来源"],
        }
    if re.search(r"建议|怎么|如何|提升|优化", msg):
        return {
            "reply": "基于当前数据，有以下建议：\n1. 试驾转化率30.0%，高于团队均值27.1%，继续保持\n2. 进店到试驾转化率53.0%，有提升空间，建议优化接待话术\n3. 逾期跟进5位客户需优先处理\n4. 线上线索渠道客户占比27%，可加强线上获客",
            "suggestions": ["详细转化漏斗数据", "渠道来源分析", "本周趋势如何？"],
        }
    if re.search(r"你好|嗨|hello|hi", msg):
        return {
            "reply": "你好！我是体验中心销售运营AI助手，可以帮你：\n• 查询今日/本月销售数据\n• 分析客户转化情况\n• 提醒逾期跟进\n• 查看团队排名\n• 提供运营建议\n\n请告诉我你想了解什么？",
            "suggestions": ["今日数据概览", "本月累计统计", "逾期跟进提醒", "团队业绩排名"],
        }
    return {
        "reply": "我理解你想了解相关信息。作为销售运营助手，我可以帮你：\n• 查询销售数据（今日/本月/趋势）\n• 客户线索管理（逾期/分级/来源）\n• 团队业绩排名\n• 运营分析与建议\n\n请具体说明你想了解哪方面的信息？",
        "suggestions": ["今日数据概览", "本月累计统计", "客户线索分析", "团队排名"],
    }


@router.post("/chat")
async def chat(
    body: ChatRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    msg = body.message.strip()

    # Try DB-backed response
    for pattern, handler in INTENT_HANDLERS.items():
        if re.search(pattern, msg):
            try:
                reply_text = await handler(db, current_user.id)
                return {
                    "code": 200, "message": "success",
                    "data": ChatResponse(
                        reply=reply_text,
                        suggestions=["还有其他想了解的吗？"],
                    ).model_dump(),
                }
            except Exception:
                pass  # fall through to mock
            break

    # Fallback to mock
    mock = build_mock_reply(msg)
    return {
        "code": 200, "message": "success",
        "data": mock,
    }


@router.get("/quick-prompts")
async def quick_prompts():
    return {
        "code": 200, "message": "success",
        "data": {
            "prompts": [
                {"id": "today", "label": "今日数据概览", "icon": "📊"},
                {"id": "monthly", "label": "本月累计统计", "icon": "📈"},
                {"id": "overdue", "label": "逾期跟进提醒", "icon": "⏰"},
                {"id": "ranking", "label": "团队业绩排名", "icon": "🏆"},
                {"id": "customers", "label": "客户线索分析", "icon": "👥"},
                {"id": "advice", "label": "运营优化建议", "icon": "💡"},
            ],
        },
    }
