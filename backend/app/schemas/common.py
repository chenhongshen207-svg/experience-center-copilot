from datetime import datetime, date
from pydantic import BaseModel, Field
from typing import Generic, TypeVar, Any

T = TypeVar("T")


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    pagination: PaginationMeta


class ApiResponse(BaseModel, Generic[T]):
    code: int = 200
    message: str = "success"
    data: T | None = None


class ErrorResponse(BaseModel):
    code: int
    message: str
    detail: list[dict] | None = None
