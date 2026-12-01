
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session, select

from database import get_session
from models import User
from security import decode_access_token


oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/auth/login"
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_session),
) -> User:

    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # JWTの検証と公開IDの取得
    public_id = decode_access_token(token)

    if public_id is None:
        raise credentials_exception

    # 公開IDからユーザーを検索
    user = session.exec(
        select(User).where(User.public_id == public_id)
    ).first()

    if user is None:
        raise credentials_exception

    return user
