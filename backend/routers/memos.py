from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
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
    Memo,
    Attachment,
)

from schemas import (
    MemoCreate,
    MemoUpdate,
    MemoRead,
)


router = APIRouter(tags=["memos"])


# =========================
# 共通処理
# =========================

def get_owned_record(
    record_id: int,
    current_user: User,
    session: Session,
) -> Record:

    record = session.exec(
        select(Record).where(
            Record.id == record_id,
            Record.user_id == current_user.id,
        )
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Record not found",
        )

    return record


def get_owned_memo(
    memo_id: int,
    current_user: User,
    session: Session,
) -> Memo:

    memo = session.exec(
        select(Memo)
        .join(
            Record,
            Memo.record_id == Record.id,
        )
        .where(
            Memo.id == memo_id,
            Record.user_id == current_user.id,
        )
    ).first()

    if memo is None:
        raise HTTPException(
            status_code=404,
            detail="Memo not found",
        )

    return memo


def validate_page_number(
    record: Record,
    page_number: int,
) -> None:

    if not 1 <= page_number <= record.page_count:
        raise HTTPException(
            status_code=400,
            detail="Invalid page number",
        )


# =========================
# メモ一覧取得
# =========================

@router.get(
    "/records/{record_id}/memos",
    response_model=list[MemoRead],
)
def get_memos(
    record_id: int,

    page_number: int | None = Query(
        default=None,
        ge=1,
    ),

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    record = get_owned_record(
        record_id,
        current_user,
        session,
    )

    statement = select(Memo).where(
        Memo.record_id == record_id
    )

    if page_number is not None:

        validate_page_number(
            record,
            page_number,
        )

        statement = statement.where(
            Memo.page_number == page_number
        )

    statement = statement.order_by(
        Memo.page_number,
        Memo.slot,
    )

    return session.exec(statement).all()


# =========================
# メモ作成
# =========================

@router.post(
    "/records/{record_id}/memos",
    response_model=MemoRead,
    status_code=201,
)
def create_memo(
    record_id: int,
    data: MemoCreate,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    record = get_owned_record(
        record_id,
        current_user,
        session,
    )

    validate_page_number(
        record,
        data.page_number,
    )

    title = data.title.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Title must not be empty",
        )

    # 同じページに登録されているメモを取得
    existing_memos = session.exec(
        select(Memo).where(
            Memo.record_id == record_id,
            Memo.page_number == data.page_number,
        )
    ).all()

    used_slots = {
        memo.slot
        for memo in existing_memos
    }

    # 空いている登録枠を取得
    available_slot = next(
        (
            slot
            for slot in (1, 2)
            if slot not in used_slots
        ),
        None,
    )

    if available_slot is None:
        raise HTTPException(
            status_code=409,
            detail="Maximum of 2 memos per page",
        )

    memo = Memo(
        record_id=record_id,
        page_number=data.page_number,
        slot=available_slot,
        x_norm=data.x_norm,
        y_norm=data.y_norm,
        title=title,
        content=data.content,
    )

    try:

        session.add(memo)
        session.commit()

    except IntegrityError:

        session.rollback()

        raise HTTPException(
            status_code=409,
            detail="Memo slot conflict. Please retry.",
        )

    except SQLAlchemyError:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to create memo",
        )

    session.refresh(memo)

    return memo


# =========================
# メモ更新
# =========================

@router.patch(
    "/memos/{memo_id}",
    response_model=MemoRead,
)
def update_memo(
    memo_id: int,
    data: MemoUpdate,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    memo = get_owned_memo(
        memo_id,
        current_user,
        session,
    )

    update_data = data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update data provided",
        )

    if "title" in update_data:

        title = update_data["title"]

        if title is None or not title.strip():
            raise HTTPException(
                status_code=400,
                detail="Title must not be empty",
            )

        memo.title = title.strip()

    if "content" in update_data:

        content = update_data["content"]

        if content is None:
            raise HTTPException(
                status_code=400,
                detail="Content must not be null",
            )

        memo.content = content

    memo.updated_at = datetime.now(
        timezone.utc
    )

    try:

        session.add(memo)
        session.commit()

    except SQLAlchemyError:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to update memo",
        )

    session.refresh(memo)

    return memo


# =========================
# メモ削除
# =========================

@router.delete(
    "/memos/{memo_id}",
    status_code=204,
)
def delete_memo(
    memo_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    memo = get_owned_memo(
        memo_id,
        current_user,
        session,
    )

    # 添付ファイルの存在確認
    attachment = session.exec(
        select(Attachment).where(
            Attachment.memo_id == memo_id
        )
    ).first()

    if attachment is not None:
        raise HTTPException(
            status_code=409,
            detail="Memo has attachments",
        )

    try:

        session.delete(memo)
        session.commit()

    except SQLAlchemyError:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to delete memo",
        )

    return Response(status_code=204)