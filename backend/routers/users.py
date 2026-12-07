from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from fastapi.responses import FileResponse

from sqlmodel import Session, select

from database import get_session
from dependencies import get_current_user

from models import User
from schemas import UserPublicRead

from avatar_storage import get_avatar_path


router = APIRouter(
    prefix="/users",
    tags=["users"],
)


# =========================
# 公開IDによるユーザー検索
# =========================

@router.get(
    "/{public_id}",
    response_model=UserPublicRead,
)
def get_user_by_public_id(
    public_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    normalized_public_id = (
        public_id.strip().lower()
    )

    statement = (
        select(User)
        .where(
            User.public_id == normalized_public_id
        )
    )

    user = session.exec(statement).first()

    if user is None:

        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    return UserPublicRead(
        public_id=user.public_id,
        display_name=user.display_name,
    )


# =========================
# アイコン画像の取得
# =========================

@router.get(
    "/{public_id}/avatar",
)
def read_user_avatar(
    public_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    normalized_public_id = (
        public_id.strip().lower()
    )

    statement = (
        select(User)
        .where(
            User.public_id == normalized_public_id
        )
    )

    user = session.exec(statement).first()

    if user is None or not user.avatar_path:

        raise HTTPException(
            status_code=404,
            detail="Avatar not found",
        )

    file_path = get_avatar_path(
        user.avatar_path
    )

    if not file_path.is_file():

        raise HTTPException(
            status_code=404,
            detail="Avatar file not found",
        )

    return FileResponse(
        path=file_path,
        media_type="image/jpeg",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )