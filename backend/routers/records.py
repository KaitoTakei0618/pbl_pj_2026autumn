
from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
)
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import Session, select

from database import get_session
from dependencies import get_current_user
from models import Record, User
from schemas import RecordRead
from storage import STORAGE_DIR, save_file, delete_file
from fastapi.responses import FileResponse

router = APIRouter(
    prefix="/records",
    tags=["Records"],
)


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

    # ファイル形式に対応するMIMEタイプ
    media_types = {
        ".jpg": "image/jpeg",
        ".png": "image/png",
        ".pdf": "application/pdf",
    }

    media_type = media_types.get(file_path.suffix.lower())

    if media_type is None:
        raise HTTPException(
            status_code=500,
            detail="Unsupported stored file type",
        )

    # ファイル本体を返す
    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=record.original_filename,
        content_disposition_type="inline",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
