import os
from pathlib import Path

from fastapi import HTTPException, UploadFile

from storage import (
    STORAGE_DIR,
    save_file,
    delete_file,
)


# 添付画像専用の保存先
ATTACHMENT_STORAGE_DIR = Path(
    os.environ.get(
        "ATTACHMENT_STORAGE_DIR",
        str(STORAGE_DIR.parent / "attachments"),
    )
)

ATTACHMENT_STORAGE_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


# 保存形式に対応するMIMEタイプ
IMAGE_MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def save_attachment(
    file: UploadFile,
) -> tuple[str, str, str]:
    """
    添付画像を保存する。

    戻り値:
        保存ファイル名,
        元のファイル名,
        MIMEタイプ
    """

    filename, _, _ = save_file(
        file,
        storage_dir=ATTACHMENT_STORAGE_DIR,
        allowed_file_types=("image",),
    )

    extension = Path(filename).suffix.lower()

    mime_type = IMAGE_MIME_TYPES[extension]

    # 元のファイル名を取得
    original_filename = (
        file.filename or "image"
    )

    # パス情報を除去
    original_filename = Path(
        original_filename.replace("\\", "/")
    ).name

    if not original_filename:
        original_filename = "image"

    # 実際の保存形式と拡張子を一致させる
    original_filename = (
        Path(original_filename).stem
        + extension
    )

    return (
        filename,
        original_filename,
        mime_type,
    )


def get_attachment_path(
    filename: str,
) -> Path:
    """
    添付画像の保存パスを安全に取得する。
    """

    storage_root = (
        ATTACHMENT_STORAGE_DIR.resolve()
    )

    file_path = (
        storage_root / filename
    ).resolve()

    # 保存先ディレクトリ外へのアクセスを防止
    if file_path.parent != storage_root:
        raise HTTPException(
            status_code=404,
            detail="Attachment file not found",
        )

    return file_path


def delete_attachment_file(
    filename: str,
) -> None:
    """
    添付画像をストレージから削除する。
    """

    file_path = get_attachment_path(
        filename
    )

    delete_file(
        file_path.name,
        storage_dir=ATTACHMENT_STORAGE_DIR,
    )