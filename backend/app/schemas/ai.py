from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ChatMessage(BaseModel):
    role: str = Field(description="user | assistant")
    content: str
    timestamp: str = ""


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    context: Optional[str] = Field(default=None, max_length=500, description="页面上下文，如 dashboard/customers/analytics")


class ChatResponse(BaseModel):
    reply: str
    suggestions: list[str] = []
