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

from models import (
    Record,
    User,
)

from schemas import (
    RecordRead,
    RecordUpdate,
)

from storage import (
    STORAGE_DIR,
    save_file,
    delete_file,
)

from deletion import (
    delete_record_data,
    cleanup_attachment_files,
    cleanup_record_file,
)


router = APIRouter(
    prefix="/records",
    tags=["Records"],
)


# =========================
# 写真・PDFアップロード
# =========================

@router.post(
    "",
    response_model=RecordRead,
    status_code=201,
)
def upload_record(
    title: str = Form(
        ...,
        min_length=1,
        max_length=100,
    ),

    file: UploadFile = File(...),

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # タイトルの確認
    title = title.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Title must not be empty",
        )

    # ファイルの検証と保存
    # HEIC・HEIFの場合はJPEGへ変換
    filename, file_type, page_count = save_file(
        file
    )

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

        # DB登録に失敗した場合は
        # 保存したファイルも削除
        cleanup_record_file(filename)

        raise HTTPException(
            status_code=500,
            detail="Failed to create record",
        ) from exc

    session.refresh(record)

    return record


# =========================
# 自分の記録一覧取得
# =========================

@router.get(
    "",
    response_model=list[RecordRead],
)
def get_records(
    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    records = session.exec(
        select(Record)
        .where(
            Record.user_id == current_user.id
        )
        .order_by(
            Record.created_at.desc()
        )
    ).all()

    return records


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

    statement = select(Record).where(
        Record.id == record_id,
        Record.user_id == current_user.id,
    )

    if for_update:

        statement = statement.with_for_update()

    record = session.exec(
        statement
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Record not found",
        )

    return record


# =========================
# 記録情報取得
# =========================

@router.get(
    "/{record_id}",
    response_model=RecordRead,
)
def get_record(
    record_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    return get_owned_record(
        record_id,
        current_user,
        session,
    )


# =========================
# 写真・PDF本体取得
# =========================

@router.get(
    "/{record_id}/file"
)
def get_record_file(
    record_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # 記録の取得と所有者の確認
    record = get_owned_record(
        record_id,
        current_user,
        session,
    )

    # ファイルの保存先を取得
    storage_dir = STORAGE_DIR.resolve()

    file_path = (
        storage_dir / record.file_path
    ).resolve()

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

    media_type = media_types.get(
        extension
    )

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
    if (
        Path(response_filename).suffix.lower()
        != extension
    ):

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


# =========================
# 記録情報更新
# =========================

@router.patch(
    "/{record_id}",
    response_model=RecordRead,
)
def update_record(
    record_id: int,
    data: RecordUpdate,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # 記録の取得と所有者の確認
    record = get_owned_record(
        record_id,
        current_user,
        session,
        for_update=True,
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

    record.updated_at = datetime.now(
        timezone.utc
    )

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


# =========================
# 記録と関連データの一括削除
# =========================

@router.delete(
    "/{record_id}",
    status_code=204,
)
def delete_record(
    record_id: int,

    current_user: User = Depends(
        get_current_user
    ),

    session: Session = Depends(
        get_session
    ),
):

    # 所有権の確認と記録のロック
    record = get_owned_record(
        record_id,
        current_user,
        session,
        for_update=True,
    )

    try:

        # 記録・メモ・添付画像・共有情報を削除
        (
            record_filename,
            attachment_filenames,
        ) = delete_record_data(
            record,
            session,
        )

        # DBの変更を確定
        session.commit()

    except HTTPException:

        session.rollback()

        raise

    except SQLAlchemyError as exc:

        session.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to delete record",
        ) from exc

    # 添付画像の実ファイルを削除
    cleanup_attachment_files(
        attachment_filenames
    )

    # 記録の実ファイルを削除
    cleanup_record_file(
        record_filename
    )

    return Response(
        status_code=204
    )