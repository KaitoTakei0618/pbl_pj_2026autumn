import logging
import os

from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps

from storage import (
    STORAGE_DIR,
    MAX_FILE_SIZE,
    validate_file,
)


logger = logging.getLogger(__name__)


# =========================
# アイコン画像の保存設定
# =========================

AVATAR_STORAGE_DIR = Path(
    os.environ.get(
        "AVATAR_STORAGE_DIR",
        str(STORAGE_DIR.parent / "avatars"),
    )
)

AVATAR_STORAGE_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

AVATAR_SIZE = 256


# =========================
# アイコン画像の保存
# =========================

def save_avatar(file: UploadFile) -> str:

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
            detail="File size exceeds 20 MB",
        )

    # 既存の画像検証処理を利用
    validate_file(
        file,
        allowed_file_types=("image",),
    )

    # 保存ファイル名
    filename = f"{uuid4().hex}.jpg"

    destination = (
        AVATAR_STORAGE_DIR / filename
    )

    created = False

    try:

        file.file.seek(0)

        with Image.open(file.file) as image:

            # EXIFによる向きの補正
            corrected = ImageOps.exif_transpose(
                image
            )

            # 透過画像にも対応
            rgba_image = corrected.convert("RGBA")

            # 画像を中央から正方形に切り抜く
            fitted_image = ImageOps.fit(
                rgba_image,
                (AVATAR_SIZE, AVATAR_SIZE),
                method=Image.Resampling.LANCZOS,
                centering=(0.5, 0.5),
            )

            # 透過部分を背景色で補完
            background = Image.new(
                "RGB",
                (AVATAR_SIZE, AVATAR_SIZE),
                (244, 239, 229),
            )

            background.paste(
                fitted_image,
                mask=fitted_image.getchannel("A"),
            )

            # JPEG形式で保存
            with destination.open("xb") as output:

                created = True

                background.save(
                    output,
                    format="JPEG",
                    quality=90,
                    optimize=True,
                )

    except OSError as exc:

        if created:
            delete_avatar_file(filename)

        raise HTTPException(
            status_code=500,
            detail="Failed to process or save avatar",
        ) from exc

    except Exception as exc:

        if created:
            delete_avatar_file(filename)

        raise HTTPException(
            status_code=400,
            detail="Invalid avatar image",
        ) from exc

    finally:
        file.file.seek(0)

    return filename


# =========================
# 保存パスの取得
# =========================

def get_avatar_path(filename: str) -> Path:

    storage_root = (
        AVATAR_STORAGE_DIR.resolve()
    )

    file_path = (
        storage_root / filename
    ).resolve()

    if file_path.parent != storage_root:

        raise HTTPException(
            status_code=404,
            detail="Avatar not found",
        )

    return file_path


# =========================
# アイコン画像の削除
# =========================

def delete_avatar_file(filename: str) -> None:

    try:

        file_path = get_avatar_path(
            filename
        )

        file_path.unlink(missing_ok=True)

    except (OSError, HTTPException):

        logger.exception(
            "Failed to delete avatar file: %s",
            filename,
        )