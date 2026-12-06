import logging
from pathlib import Path

from fastapi import HTTPException
from sqlmodel import Session, select

from models import (
    Record,
    Memo,
    Attachment,
    RecordShare,
)

from storage import (
    STORAGE_DIR,
    delete_file,
)

from attachment_storage import (
    get_attachment_path,
    delete_attachment_file,
)


logger = logging.getLogger(__name__)


# =========================
# 記録ファイルのパス検証
# =========================

def validate_record_path(
    filename: str,
) -> Path:

    storage_root = STORAGE_DIR.resolve()

    file_path = (
        storage_root / filename
    ).resolve()

    if file_path.parent != storage_root:
        raise HTTPException(
            status_code=500,
            detail="Invalid storage path",
        )

    return file_path


# =========================
# メモと添付画像のDB削除
# =========================

def delete_memo_data(
    memo: Memo,
    session: Session,
) -> list[str]:
    """
    メモと関連する添付画像を
    データベースから削除する。

    コミットと実ファイルの削除は行わない。

    戻り値:
        削除対象の添付画像ファイル名一覧
    """

    attachments = session.exec(
        select(Attachment)
        .where(
            Attachment.memo_id == memo.id
        )
        .order_by(Attachment.id)
        .with_for_update()
    ).all()

    attachment_filenames: list[str] = []

    # 削除対象のファイルパスを事前に検証
    for attachment in attachments:

        get_attachment_path(
            attachment.file_path
        )

        attachment_filenames.append(
            attachment.file_path
        )

    # 添付画像のDB情報を削除
    for attachment in attachments:

        session.delete(attachment)

    # 外部キー制約を考慮して
    # 添付画像の削除を先に反映
    session.flush()

    # メモのDB情報を削除
    session.delete(memo)

    session.flush()

    return attachment_filenames


# =========================
# 記録と関連データのDB削除
# =========================

def delete_record_data(
    record: Record,
    session: Session,
) -> tuple[str, list[str]]:
    """
    記録・メモ・添付画像・共有情報を
    データベースから削除する。

    コミットと実ファイルの削除は行わない。

    戻り値:
        記録ファイル名,
        添付画像ファイル名一覧
    """

    record_filename = record.file_path

    # 記録ファイルのパスを事前に検証
    validate_record_path(
        record_filename
    )

    # 記録に関連する全メモを取得
    memos = session.exec(
        select(Memo)
        .where(
            Memo.record_id == record.id
        )
        .order_by(Memo.id)
        .with_for_update()
    ).all()

    attachment_filenames: list[str] = []

    # メモと添付画像を削除
    for memo in memos:

        filenames = delete_memo_data(
            memo,
            session,
        )

        attachment_filenames.extend(
            filenames
        )

    # 記録に関連する共有情報を取得
    shares = session.exec(
        select(RecordShare)
        .where(
            RecordShare.record_id == record.id
        )
        .order_by(RecordShare.id)
        .with_for_update()
    ).all()

    # 共有情報を削除
    for share in shares:

        session.delete(share)

    session.flush()

    # 最後に記録自体を削除
    session.delete(record)

    session.flush()

    return (
        record_filename,
        attachment_filenames,
    )


# =========================
# 添付画像の実ファイル削除
# =========================

def cleanup_attachment_files(
    filenames: list[str],
) -> None:
    """
    DBのコミット成功後に呼び出す。
    """

    for filename in filenames:

        try:

            delete_attachment_file(
                filename
            )

        except (OSError, HTTPException):

            logger.exception(
                "Failed to delete attachment file: %s",
                filename,
            )


# =========================
# 記録の実ファイル削除
# =========================

def cleanup_record_file(
    filename: str,
) -> None:
    """
    DBのコミット成功後に呼び出す。
    """

    try:

        validate_record_path(
            filename
        )

        delete_file(filename)

    except (OSError, HTTPException):

        logger.exception(
            "Failed to delete record file: %s",
            filename,
        )