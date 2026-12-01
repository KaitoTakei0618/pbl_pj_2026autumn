
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from database import get_session
from models import User
from schemas import UserCreate, UserRead, Token
from security import (
    hash_password,
    verify_password,
    create_access_token,
)

from dependencies import get_current_user

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


# ユーザー登録API
@router.post(
    "/register",
    response_model=UserRead,
    status_code=201,
)
def register(
    data: UserCreate,
    session: Session = Depends(get_session),
):
    email = str(data.email).lower()

    # メールアドレスの重複確認
    existing_user = session.exec(
        select(User).where(User.email == email)
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered",
        )

    # ユーザー情報の作成
    user = User(
        display_name=data.display_name,
        email=email,
        hashed_password=hash_password(data.password),
    )

    # データベースへの保存
    try:
        session.add(user)
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="User registration conflict",
        )

    session.refresh(user)

    return user


# ログインAPI
@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    session: Session = Depends(get_session),
):
    email = form_data.username.lower()

    # メールアドレスからユーザーを検索
    user = session.exec(
        select(User).where(User.email == email)
    ).first()

    # ユーザーの存在確認とパスワードの照合
    if user is None or not verify_password(
        form_data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # JWTの発行
    access_token = create_access_token(user.public_id)

    return Token(access_token=access_token)

# ログイン中のユーザー情報取得API
@router.get("/me", response_model=UserRead)
def read_me(
    current_user: User = Depends(get_current_user),
):
    return current_user