from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Response,
)

from fastapi.security import OAuth2PasswordRequestForm

from sqlalchemy.exc import (
    IntegrityError,
    SQLAlchemyError,
)

from sqlmodel import Session, select

from database import get_session
from models import User

from schemas import (
    UserCreate,
    UserRead,
    UserUpdate,
    PasswordUpdate,
    Token,
)

from security import (
    hash_password,
    verify_password,
    create_access_token,
)

from dependencies import get_current_user

from avatar_storage import (
    save_avatar,
    delete_avatar_file,
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


# =========================
# 更新対象ユーザーの取得
# =========================

def get_user_for_update(
    current_user: User,
    session: Session,
) -> User:

    statement = (
        select(User)
        .where(User.id == current_user.id)
        .with_for_update()
        .execution_options(
            populate_existing=True
        )
    )

    user = session.exec(statement).first()

    if user is None:

        raise HTTPException(
            status_code=401,
            detail="User not found",
        )

    return user


# =========================
# ユーザー登録API
# =========================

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


# =========================
# ログインAPI
# =========================

@router.post(
    "/login",
    response_model=Token,
)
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
            headers={
                "WWW-Authenticate": "Bearer"
            },
        )

    # JWTの発行
    access_token = create_access_token(
        user.public_id
    )

    return Token(
        access_token=access_token
    )


# =========================
# ログインユーザー情報取得
# =========================

@router.get(
    "/me",
    response_model=UserRead,
)
def read_me(
    current_user: User = Depends(get_current_user),
):

    return current_user


# =========================
# 表示名変更API
# =========================

@router.patch(
    "/me",
    response_model=UserRead,
)
def update_me(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    display_name = data.display_name.strip()

    if not display_name:

        raise HTTPException(
            status_code=400,
            detail="Display name cannot be empty",
        )

    user = get_user_for_update(
        current_user,
        session,
    )

    user.display_name = display_name

    try:

        session.add(user)
        session.commit()

    except SQLAlchemyError as exc:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to update user",
        ) from exc

    session.refresh(user)

    return user


# =========================
# パスワード変更API
# =========================

@router.patch(
    "/me/password",
    status_code=204,
)
def update_password(
    data: PasswordUpdate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    user = get_user_for_update(
        current_user,
        session,
    )

    # 現在のパスワードを照合
    if not verify_password(
        data.current_password,
        user.hashed_password,
    ):

        raise HTTPException(
            status_code=400,
            detail="Incorrect current password",
        )

    # 現在と同じパスワードは禁止
    if data.current_password == data.new_password:

        raise HTTPException(
            status_code=400,
            detail="New password must be different",
        )

    # 新しいパスワードをハッシュ化
    user.hashed_password = hash_password(
        data.new_password
    )

    try:

        session.add(user)
        session.commit()

    except SQLAlchemyError as exc:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to update password",
        ) from exc

    return Response(
        status_code=204
    )


# =========================
# アイコン画像登録・変更API
# =========================

@router.post(
    "/me/avatar",
    response_model=UserRead,
)
def update_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    # 新しい画像を保存
    new_avatar = save_avatar(file)

    try:

        user = get_user_for_update(
            current_user,
            session,
        )

        old_avatar = user.avatar_path

        user.avatar_path = new_avatar

        session.add(user)
        session.commit()

    except HTTPException:

        session.rollback()

        delete_avatar_file(new_avatar)

        raise

    except SQLAlchemyError as exc:

        session.rollback()

        delete_avatar_file(new_avatar)

        raise HTTPException(
            status_code=500,
            detail="Failed to update avatar",
        ) from exc

    # DB更新成功後に古い画像を削除
    if old_avatar:

        delete_avatar_file(old_avatar)

    session.refresh(user)

    return user


# =========================
# アイコン画像削除API
# =========================

@router.delete(
    "/me/avatar",
    response_model=UserRead,
)
def remove_avatar(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    user = get_user_for_update(
        current_user,
        session,
    )

    old_avatar = user.avatar_path

    # 未設定の場合はそのまま返す
    if old_avatar is None:

        return user

    user.avatar_path = None

    try:

        session.add(user)
        session.commit()

    except SQLAlchemyError as exc:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to remove avatar",
        ) from exc

    # DB更新成功後に画像を削除
    delete_avatar_file(old_avatar)

    session.refresh(user)

    return user