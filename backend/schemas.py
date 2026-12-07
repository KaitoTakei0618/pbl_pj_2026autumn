from datetime import datetime

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
)


# =========================
# User schemas
# =========================

class UserCreate(BaseModel):
    display_name: str = Field(
        min_length=1,
        max_length=50,
    )

    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=128,
    )


class UserRead(BaseModel):
    public_id: str
    display_name: str
    email: EmailStr
    created_at: datetime

    avatar_path: str | None = None


class UserPublicRead(BaseModel):
    public_id: str
    display_name: str


class UserUpdate(BaseModel):

    display_name: str = Field(
        min_length=1,
        max_length=50,
    )


class PasswordUpdate(BaseModel):

    current_password: str = Field(
        min_length=8,
        max_length=128,
    )

    new_password: str = Field(
        min_length=8,
        max_length=128,
    )


# =========================
# Authentication schemas
# =========================

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# =========================
# Record schemas
# =========================

class RecordRead(BaseModel):
    id: int
    title: str
    file_type: str
    original_filename: str
    page_count: int
    created_at: datetime
    updated_at: datetime


class RecordDetailRead(RecordRead):
    is_owner: bool


class RecordUpdate(BaseModel):
    title: str = Field(
        min_length=1,
        max_length=100,
    )


# =========================
# Memo schemas
# =========================

class MemoCreate(BaseModel):
    page_number: int = Field(
        default=1,
        ge=1,
    )

    x_norm: float = Field(
        ge=0,
        le=1,
    )

    y_norm: float = Field(
        ge=0,
        le=1,
    )

    title: str = Field(
        min_length=1,
        max_length=100,
    )

    content: str = Field(
        default="",
        max_length=10000,
    )


class MemoUpdate(BaseModel):
    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )

    content: str | None = Field(
        default=None,
        max_length=10000,
    )


class MemoRead(BaseModel):
    id: int
    record_id: int
    page_number: int
    slot: int

    x_norm: float
    y_norm: float

    title: str
    content: str

    created_at: datetime
    updated_at: datetime


# =========================
# Attachment schemas
# =========================

class AttachmentRead(BaseModel):
    id: int
    memo_id: int

    file_name: str
    mime_type: str

    created_at: datetime


# =========================
# Record Share schemas
# =========================

class RecordShareCreate(BaseModel):

    public_id: str = Field(
        min_length=32,
        max_length=32,
        pattern=r"^[0-9a-fA-F]{32}$",
    )


class RecordShareRead(BaseModel):
    id: int
    record_id: int

    user: UserPublicRead

    permission: str
    created_at: datetime


class ReceivedRecordRead(RecordRead):

    owner: UserPublicRead

    permission: str
    shared_at: datetime


class SentRecordRead(RecordRead):

    shares: list[RecordShareRead]