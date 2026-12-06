import logging

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
)

from fastapi.responses import FileResponse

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

from schemas import AttachmentRead

from routers.memos import get_owned_memo

from attachment_storage import (
    save_attachment,
    get_attachment_path,
    delete_attachment_file,
)


router = APIRouter(
    tags=["attachments"]
)

logger = logging.getLogger(__name__)


# 1メモあたりの最大添付枚数
MAX_ATTACHMENTS_PER_MEMO = 5


# =========================
# 共通処理
# =========================

def get_owned_attachment(
    attachment_id: int,
    current_user: User,
    session: Session,
) -> Attachment:

    attachment = session.exec(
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
    ).first()

    if attachment is None:
        raise HTTPException(
            status_code=404,
            detail="Attachment not found",
        )

    return attachment


def cleanup_attachment_file(
    filename: str,
) -> None:
    """
    DB登録失敗時や削除後にファイルを整理する。
    """

    try:
        delete_attachment_file(filename)

    except (OSError, HTTPException):

        logger.exception(
            "Failed to delete attachment file: %s",
            filename,
        )


# =========================
# 添付画像一覧取得
# =========================

@router.get(
    "/memos/{memo_id}/attachments",
    response_model=list[AttachmentRead],
)
def get_attachments(
    memo_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # メモの所有権を確認
    get_owned_memo(
        memo_id,
        current_user,
        session,
    )

    statement = (
        select(Attachment)
        .where(
            Attachment.memo_id == memo_id
        )
        .order_by(
            Attachment.created_at,
            Attachment.id,
        )
    )

    return session.exec(statement).all()


# =========================
# 添付画像アップロード
# =========================

@router.post(
    "/memos/{memo_id}/attachments",
    response_model=AttachmentRead,
    status_code=201,
)
def create_attachment(
    memo_id: int,

    file: UploadFile = File(...),

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # メモの所有権を確認し、
    # 同じメモへの同時アップロードを制御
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
        .with_for_update(of=Memo)
    ).first()

    if memo is None:
        raise HTTPException(
            status_code=404,
            detail="Memo not found",
        )

    # 現在の添付画像を取得
    existing_attachments = session.exec(
        select(Attachment).where(
            Attachment.memo_id == memo_id
        )
    ).all()

    # 添付枚数の上限を確認
    if (
        len(existing_attachments)
        >= MAX_ATTACHMENTS_PER_MEMO
    ):
        raise HTTPException(
            status_code=409,
            detail="Maximum of 5 attachments per memo",
        )

    # 画像を検証してストレージに保存
    (
        filename,
        original_filename,
        mime_type,
    ) = save_attachment(file)

    # DBに登録する情報
    attachment = Attachment(
        memo_id=memo_id,
        file_name=original_filename,
        file_path=filename,
        mime_type=mime_type,
    )

    try:

        session.add(attachment)
        session.commit()

    except IntegrityError:

        session.rollback()

        cleanup_attachment_file(
            filename
        )

        raise HTTPException(
            status_code=409,
            detail="Attachment registration conflict",
        )

    except SQLAlchemyError:

        session.rollback()

        cleanup_attachment_file(
            filename
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to create attachment",
        )

    session.refresh(attachment)

    return attachment


# =========================
# 添付画像ファイル取得
# =========================

@router.get(
    "/attachments/{attachment_id}/file",
    response_class=FileResponse,
)
def get_attachment_file(
    attachment_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # 添付画像の所有権を確認
    attachment = get_owned_attachment(
        attachment_id,
        current_user,
        session,
    )

    # 保存ファイルのパスを取得
    file_path = get_attachment_path(
        attachment.file_path
    )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Attachment file not found",
        )

    return FileResponse(
        path=file_path,
        media_type=attachment.mime_type,
        filename=attachment.file_name,
        content_disposition_type="inline",

        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


# =========================
# 添付画像削除
# =========================

@router.delete(
    "/attachments/{attachment_id}",
    status_code=204,
)
def delete_attachment(
    attachment_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # 添付画像の所有権を確認
    attachment = get_owned_attachment(
        attachment_id,
        current_user,
        session,
    )

    filename = attachment.file_path

    # DBから削除
    try:

        session.delete(attachment)
        session.commit()

    except SQLAlchemyError:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to delete attachment",
        )

    # DBの削除成功後に実ファイルを削除
    cleanup_attachment_file(
        filename
    )

    return Response(
        status_code=204
    )