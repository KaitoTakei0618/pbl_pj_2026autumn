from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
)

from sqlalchemy.exc import (
    IntegrityError,
    SQLAlchemyError,
)

from sqlmodel import Session, select

from database import get_session
from dependencies import get_current_user

from models import (
    User,
    Record,
    RecordShare,
)

from schemas import (
    UserPublicRead,
    RecordShareCreate,
    RecordShareRead,
    ReceivedRecordRead,
    SentRecordRead,
)

from permissions import get_owned_record


router = APIRouter(
    tags=["shares"],
)


# =========================
# 共有情報のレスポンス生成
# =========================

def build_share_response(
    share: RecordShare,
    user: User,
) -> RecordShareRead:

    return RecordShareRead(
        id=share.id,
        record_id=share.record_id,
        user=UserPublicRead(
            public_id=user.public_id,
            display_name=user.display_name,
        ),
        permission=share.permission,
        created_at=share.created_at,
    )


# =========================
# 記録の共有
# =========================

@router.post(
    "/records/{record_id}/shares",
    response_model=RecordShareRead,
    status_code=201,
)
def create_share(
    record_id: int,
    data: RecordShareCreate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    # 記録の所有権を確認し、行をロック
    get_owned_record(
        record_id,
        current_user,
        session,
        for_update=True,
    )

    # 共有相手の公開IDを正規化
    public_id = data.public_id.lower()

    # 共有相手を検索
    target_user = session.exec(
        select(User)
        .where(
            User.public_id == public_id
        )
    ).first()

    if target_user is None:

        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    # 自分自身への共有を禁止
    if target_user.id == current_user.id:

        raise HTTPException(
            status_code=400,
            detail="Cannot share a record with yourself",
        )

    # 既存の共有情報を確認
    existing_share = session.exec(
        select(RecordShare)
        .where(
            RecordShare.record_id == record_id,
            RecordShare.user_id == target_user.id,
        )
    ).first()

    if existing_share is not None:

        raise HTTPException(
            status_code=409,
            detail="Record is already shared with this user",
        )

    # 閲覧専用の共有情報を作成
    share = RecordShare(
        record_id=record_id,
        user_id=target_user.id,
        permission="view",
    )

    try:

        session.add(share)
        session.commit()

    except IntegrityError as exc:

        session.rollback()

        raise HTTPException(
            status_code=409,
            detail="Share registration conflict",
        ) from exc

    except SQLAlchemyError as exc:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to create share",
        ) from exc

    session.refresh(share)

    return build_share_response(
        share,
        target_user,
    )


# =========================
# 共有相手一覧の取得
# =========================

@router.get(
    "/records/{record_id}/shares",
    response_model=list[RecordShareRead],
)
def get_record_shares(
    record_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    # 記録の所有権を確認
    get_owned_record(
        record_id,
        current_user,
        session,
    )

    # 共有情報と共有相手を取得
    statement = (
        select(
            RecordShare,
            User,
        )
        .join(
            User,
            RecordShare.user_id == User.id,
        )
        .where(
            RecordShare.record_id == record_id
        )
        .order_by(
            RecordShare.created_at,
            RecordShare.id,
        )
    )

    results = session.exec(statement).all()

    return [
        build_share_response(
            share,
            user,
        )
        for share, user in results
    ]


# =========================
# 共有解除
# =========================

@router.delete(
    "/records/{record_id}/shares/{share_id}",
    status_code=204,
)
def delete_share(
    record_id: int,
    share_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    # 記録の所有権を確認し、行をロック
    get_owned_record(
        record_id,
        current_user,
        session,
        for_update=True,
    )

    # 対象の共有情報を取得
    share = session.exec(
        select(RecordShare)
        .where(
            RecordShare.id == share_id,
            RecordShare.record_id == record_id,
        )
        .with_for_update()
    ).first()

    if share is None:

        raise HTTPException(
            status_code=404,
            detail="Share not found",
        )

    # 共有情報のみを削除
    try:

        session.delete(share)
        session.commit()

    except SQLAlchemyError as exc:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to delete share",
        ) from exc

    return Response(
        status_code=204
    )


# =========================
# 自分が共有している記録一覧
# =========================

@router.get(
    "/shared/sent",
    response_model=list[SentRecordRead],
)
def get_sent_records(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    # 自分が所有する記録と、その共有情報を取得
    statement = (
        select(
            Record,
            RecordShare,
            User,
        )
        .join(
            RecordShare,
            Record.id == RecordShare.record_id,
        )
        .join(
            User,
            RecordShare.user_id == User.id,
        )
        .where(
            Record.user_id == current_user.id
        )
        .order_by(
            Record.updated_at.desc(),
            Record.id.desc(),
            RecordShare.created_at,
            RecordShare.id,
        )
    )

    results = session.exec(statement).all()

    # 同じ記録に属する共有情報をまとめる
    records_by_id: dict[int, SentRecordRead] = {}

    for record, share, user in results:

        if record.id not in records_by_id:

            records_by_id[record.id] = SentRecordRead(
                id=record.id,
                title=record.title,
                file_type=record.file_type,
                original_filename=record.original_filename,
                page_count=record.page_count,
                created_at=record.created_at,
                updated_at=record.updated_at,
                shares=[],
            )

        records_by_id[record.id].shares.append(
            build_share_response(
                share,
                user,
            )
        )

    return list(
        records_by_id.values()
    )


# =========================
# 自分に共有された記録一覧
# =========================

@router.get(
    "/shared/received",
    response_model=list[ReceivedRecordRead],
)
def get_received_records(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):

    # 自分に共有された記録と、その所有者を取得
    statement = (
        select(
            Record,
            RecordShare,
            User,
        )
        .join(
            RecordShare,
            Record.id == RecordShare.record_id,
        )
        .join(
            User,
            Record.user_id == User.id,
        )
        .where(
            RecordShare.user_id == current_user.id,
            RecordShare.permission.in_(
                ["view", "edit"]
            ),
        )
        .order_by(
            RecordShare.created_at.desc(),
            RecordShare.id.desc(),
        )
    )

    results = session.exec(statement).all()

    return [
        ReceivedRecordRead(
            id=record.id,
            title=record.title,
            file_type=record.file_type,
            original_filename=record.original_filename,
            page_count=record.page_count,
            created_at=record.created_at,
            updated_at=record.updated_at,
            owner=UserPublicRead(
                public_id=owner.public_id,
                display_name=owner.display_name,
            ),
            permission=share.permission,
            shared_at=share.created_at,
        )
        for record, share, owner in results
    ]