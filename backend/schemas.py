
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    display_name: str = Field(min_length=1, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserRead(BaseModel):
    public_id: str
    display_name: str
    email: EmailStr
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RecordRead(BaseModel):
    id: int
    title: str
    file_type: str
    original_filename: str
    page_count: int
    created_at: datetime
    updated_at: datetime

class RecordUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=100)