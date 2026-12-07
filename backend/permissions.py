from fastapi import HTTPException

from sqlalchemy import or_
from sqlmodel import Session, select

from models import (
    User,
    Record,
    Memo,
    Attachment,
    RecordShare,
)


# =========================
# 記録の閲覧権限条件
# =========================

def record_read_condition(
    current_user: User,
):

    shared_record_ids = (
        select(RecordShare.record_id)
        .where(
            RecordShare.user_id == current_user.id,
            RecordShare.permission.in_(
                ["view", "edit"]
            ),
        )
    )

    return or_(
        Record.user_id == current_user.id,
        Record.id.in_(shared_record_ids),
    )


# =========================
# 記録の所有権確認
# =========================

def get_owned_record(
    record_id: int,
    current_user: User,
    session: Session,
    *,
    for_update: bool = False,
) -> Record:

    statement = (
        select(Record)
        .where(
            Record.id == record_id,
            Record.user_id == current_user.id,
        )
    )

    if for_update:

        statement = statement.with_for_update()

    record = session.exec(statement).first()

    if record is None:

        raise HTTPException(
            status_code=404,
            detail="Record not found",
        )

    return record


# =========================
# 記録の閲覧権限確認
# =========================

def get_readable_record(
    record_id: int,
    current_user: User,
    session: Session,
) -> Record:

    statement = (
        select(Record)
        .where(
            Record.id == record_id,
            record_read_condition(current_user),
        )
    )

    record = session.exec(statement).first()

    if record is None:

        raise HTTPException(
            status_code=404,
            detail="Record not found",
        )

    return record


# =========================
# メモの所有権確認
# =========================

def get_owned_memo(
    memo_id: int,
    current_user: User,
    session: Session,
    *,
    for_update: bool = False,
) -> Memo:

    statement = (
        select(Memo)
        .join(
            Record,
            Memo.record_id == Record.id,
        )
        .where(
            Memo.id == memo_id,
            Record.user_id == current_user.id,
        )
    )

    if for_update:

        statement = statement.with_for_update(
            of=Memo
        )

    memo = session.exec(statement).first()

    if memo is None:

        raise HTTPException(
            status_code=404,
            detail="Memo not found",
        )

    return memo


# =========================
# メモの閲覧権限確認
# =========================

def get_readable_memo(
    memo_id: int,
    current_user: User,
    session: Session,
) -> Memo:

    statement = (
        select(Memo)
        .join(
            Record,
            Memo.record_id == Record.id,
        )
        .where(
            Memo.id == memo_id,
            record_read_condition(current_user),
        )
    )

    memo = session.exec(statement).first()

    if memo is None:

        raise HTTPException(
            status_code=404,
            detail="Memo not found",
        )

    return memo


# =========================
# 添付画像の所有権確認
# =========================

def get_owned_attachment(
    attachment_id: int,
    current_user: User,
    session: Session,
) -> Attachment:

    statement = (
        select(Attachment)
        .join(
            Memo,
            Attachment.memo_id == Memo.id,
        )
        .join(
            Record,
            Memo.record_id == Record.id,
        )
        .where(
            Attachment.id == attachment_id,
            Record.user_id == current_user.id,
        )
    )

    attachment = session.exec(statement).first()

    if attachment is None:

        raise HTTPException(
            status_code=404,
            detail="Attachment not found",
        )

    return attachment


# =========================
# 添付画像の閲覧権限確認
# =========================

def get_readable_attachment(
    attachment_id: int,
    current_user: User,
    session: Session,
) -> Attachment:

    statement = (
        select(Attachment)
        .join(
            Memo,
            Attachment.memo_id == Memo.id,
        )
        .join(
            Record,
            Memo.record_id == Record.id,
        )
        .where(
            Attachment.id == attachment_id,
            record_read_condition(current_user),
        )
    )

    attachment = session.exec(statement).first()

    if attachment is None:

        raise HTTPException(
            status_code=404,
            detail="Attachment not found",
        )

    return attachment