
import logging
from datetime import datetime, timezone
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Response,
    UploadFile,
)
from fastapi.responses import FileResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import Session, select

from database import get_session
from dependencies import get_current_user
from models import Record, User, Memo, RecordShare
from schemas import RecordRead, RecordUpdate
from storage import STORAGE_DIR, save_file, delete_file


router = APIRouter(
    prefix="/records",
    tags=["Records"],
)

logger = logging.getLogger(__name__)


# 写真・PDFをアップロードするAPI
@router.post(
    "",
    response_model=RecordRead,
    status_code=201,
)
def upload_record(
    title: str = Form(..., min_length=1, max_length=100),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    # タイトルの確認
    title = title.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Title must not be empty",
        )

    # ファイルの検証と保存
    # HEIC・HEIFの場合はJPEGへ変換して保存
    filename, file_type, page_count = save_file(file)

    # Recordオブジェクトの作成
    record = Record(
        user_id=current_user.id,
        title=title,
        file_type=file_type,
        file_path=filename,
        original_filename=file.filename or filename,
        page_count=page_count,
    )

    # データベースへの保存
    try:
        session.add(record)
        session.commit()

    except SQLAlchemyError as exc:
        session.rollback()

        # DBへの登録に失敗した場合はファイルも削除
        delete_file(filename)

        raise HTTPException(
            status_code=500,
            detail="Failed to create record",
        ) from exc

    session.refresh(record)

    return record


# 自分の記録一覧を取得するAPI
@router.get("", response_model=list[RecordRead])
def get_records(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    records = session.exec(
        select(Record)
        .where(Record.user_id == current_user.id)
        .order_by(Record.created_at.desc())
    ).all()

    return records


# 指定された記録を取得し、所有者を確認する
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


# 指定された記録の情報を取得するAPI
@router.get("/{record_id}", response_model=RecordRead)
def get_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    return get_owned_record(
        record_id,
        current_user,
        session,
    )


# 写真・PDF本体を取得するAPI
@router.get("/{record_id}/file")
def get_record_file(
    record_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    # 記録の取得と所有者の確認
    record = get_owned_record(
        record_id,
        current_user,
        session,
    )

    # ファイルの保存先を取得
    storage_dir = STORAGE_DIR.resolve()
    file_path = (storage_dir / record.file_path).resolve()

    # 保存ディレクトリ外へのアクセスを防止
    if file_path.parent != storage_dir:
        raise HTTPException(
            status_code=500,
            detail="Invalid storage path",
        )

    # ファイルの存在確認
    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="File not found",
        )

    # 保存されているファイルの拡張子
    extension = file_path.suffix.lower()

    # ファイル形式に対応するMIMEタイプ
    media_types = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".pdf": "application/pdf",
    }

    media_type = media_types.get(extension)

    if media_type is None:
        raise HTTPException(
            status_code=500,
            detail="Unsupported stored file type",
        )

    # 元のファイル名を取得
    response_filename = Path(
        record.original_filename
    ).name

    # 保存形式と元の拡張子が異なる場合は補正
    # 例: IMG_2026.HEIC → IMG_2026.jpg
    if Path(response_filename).suffix.lower() != extension:
        response_filename = Path(
            response_filename
        ).with_suffix(extension).name

    # ファイル本体を返す
    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=response_filename,
        content_disposition_type="inline",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


# 記録情報を編集するAPI
@router.patch(
    "/{record_id}",
    response_model=RecordRead,
)
def update_record(
    record_id: int,
    data: RecordUpdate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    # 記録の取得と所有者の確認
    record = get_owned_record(
        record_id,
        current_user,
        session,
    )

    # タイトルの検証
    title = data.title.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Title must not be empty",
        )

    # 記録情報の更新
    record.title = title
    record.updated_at = datetime.now(timezone.utc)

    # データベースへの保存
    try:
        session.add(record)
        session.commit()

    except SQLAlchemyError as exc:
        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to update record",
        ) from exc

    session.refresh(record)

    return record


# 記録を削除するAPI
@router.delete("/{record_id}", status_code=204)
def delete_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    # 記録の取得と所有者の確認
    record = get_owned_record(
        record_id,
        current_user,
        session,
    )

    # 関連するメモの確認
    memo = session.exec(
        select(Memo).where(
            Memo.record_id == record_id
        )
    ).first()

    # 関連する共有情報の確認
    share = session.exec(
        select(RecordShare).where(
            RecordShare.record_id == record_id
        )
    ).first()

    # 関連データが存在する場合は削除を拒否
    if memo is not None or share is not None:
        raise HTTPException(
            status_code=409,
            detail="Record has related data",
        )

    # ファイルの保存先を取得
    storage_dir = STORAGE_DIR.resolve()
    file_path = (storage_dir / record.file_path).resolve()

    # 保存ディレクトリ外へのアクセスを防止
    if file_path.parent != storage_dir:
        raise HTTPException(
            status_code=500,
            detail="Invalid storage path",
        )

    # データベースから記録を削除
    try:
        session.delete(record)
        session.commit()

    except SQLAlchemyError as exc:
        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to delete record",
        ) from exc

    # ファイル本体を削除
    try:
        file_path.unlink(missing_ok=True)

    except OSError:
        logger.exception(
            "Failed to delete stored file: %s",
            file_path,
        )

    return Response(status_code=204)
