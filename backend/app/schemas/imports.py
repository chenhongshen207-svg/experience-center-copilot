from pydantic import BaseModel, Field
from typing import Any


class ImportUploadRequest(BaseModel):
    type: str = Field(..., pattern="^(daily_reports|customers|test_drives)$")


class ErrorRow(BaseModel):
    row: int
    errors: list[str]


class ImportPreviewResponse(BaseModel):
    session_key: str
    type: str
    headers: list[str]
    preview_rows: list[list[Any]]
    total_count: int
    valid_count: int
    error_rows: list[ErrorRow]


class ImportConfirmRequest(BaseModel):
    session_key: str
    type: str = Field(..., pattern="^(daily_reports|customers|test_drives)$")


class ImportResultResponse(BaseModel):
    message: str
    inserted: int
    skipped: int
    errors: list[ErrorRow]
