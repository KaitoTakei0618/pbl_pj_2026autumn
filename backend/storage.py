
import os
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from PIL import Image
from pypdf import PdfReader


# ファイルの保存先
STORAGE_DIR = Path(os.environ["RECORD_STORAGE_DIR"])
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# 最大ファイルサイズ（20 MiB）
MAX_FILE_SIZE = 20 * 1024 * 1024

# 対応する画像形式
IMAGE_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
}


def validate_file(file: UploadFile) -> tuple[str, str, int]:
    """
    ファイル形式を検証する。

    戻り値:
        ファイル種別, 拡張子, ページ数
    """

    file.file.seek(0)
    header = file.file.read(5)
    file.file.seek(0)

    # PDFの場合
    if header == b"%PDF-":
        try:
            reader = PdfReader(file.file)

            if reader.is_encrypted:
                raise ValueError("Encrypted PDF")

            page_count = len(reader.pages)

            if page_count < 1:
                raise ValueError("Empty PDF")

            return "pdf", ".pdf", page_count

        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail="Invalid or encrypted PDF",
            ) from exc

        finally:
            file.file.seek(0)

    # 画像の場合
    try:
        with Image.open(file.file) as image:
            image_format = image.format

            if image_format not in IMAGE_FORMATS:
                raise ValueError("Unsupported image format")

            image.verify()

        return "image", IMAGE_FORMATS[image_format], 1

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image",
        ) from exc

    finally:
        file.file.seek(0)


def save_file(file: UploadFile) -> tuple[str, str, int]:
    """
    ファイルを検証して保存する。

    戻り値:
        保存ファイル名, ファイル種別, ページ数
    """

    # ファイルサイズの確認
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)

    if file_size == 0:
        raise HTTPException(
            status_code=400,
            detail="Empty file",
        )

    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds 20 MiB",
        )

    # ファイル形式の検証
    file_type, extension, page_count = validate_file(file)

    # 保存用ファイル名の生成
    filename = f"{uuid4().hex}{extension}"
    file_path = STORAGE_DIR / filename

    # ファイルの保存
    try:
        with file_path.open("xb") as destination:
            while chunk := file.file.read(1024 * 1024):
                destination.write(chunk)

    except OSError as exc:
        if not isinstance(exc, FileExistsError):
            file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Failed to save file",
        ) from exc

    return filename, file_type, page_count


def delete_file(filename: str) -> None:
    file_path = STORAGE_DIR / filename
    file_path.unlink(missing_ok=True)
