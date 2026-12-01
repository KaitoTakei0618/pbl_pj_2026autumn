
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


# ユーザー登録時に受け取るデータ
class UserCreate(BaseModel):
    display_name: str = Field(min_length=1, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# ユーザー情報として返すデータ
class UserRead(BaseModel):
    public_id: str
    display_name: str
    email: EmailStr
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"