from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import get_settings
from app.core.exceptions import AppException
from app.routers import auth, dashboard, customers, analytics, daily_reports, ai, user_settings, imports

settings = get_settings()

app = FastAPI(
    title="Experience Center Sales Ops Copilot",
    version="1.0.0",
    description="新能源汽车体验中心销售运营AI助手 API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": exc.code, "message": exc.message, "detail": exc.detail},
    )


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "version": "1.0.0"}


app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(customers.router)
app.include_router(analytics.router)
app.include_router(daily_reports.router)
app.include_router(ai.router)
app.include_router(user_settings.router)
app.include_router(imports.router)
