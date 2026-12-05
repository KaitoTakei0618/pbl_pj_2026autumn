
from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
)
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import Session

from database import get_session
from dependencies import get_current_user
from models import Record, User
from schemas import RecordRead
from storage import save_file, delete_file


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
