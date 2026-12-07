import os
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener
from pypdf import PdfReader


# PillowでHEIC・HEIFを読み込めるようにする
register_heif_opener()


# ファイルの保存先
STORAGE_DIR = Path(os.environ["RECORD_STORAGE_DIR"])
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# 最大ファイルサイズ（20 MB）
MAX_FILE_SIZE = 20 * 1000 * 1000

# 展開後の最大画素数（50メガピクセル）
MAX_IMAGE_PIXELS = 50_000_000

# 対応する画像形式と保存時の拡張子
IMAGE_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
    "HEIF": ".jpg",
    "HEIC": ".jpg",
    "MPO": ".jpg",
}


# JPEGに変換する画像形式
CONVERT_TO_JPEG = {
    "HEIF",
    "HEIC",
    "MPO",
}


def validate_file(
    file: UploadFile,
    allowed_file_types: tuple[str, ...] = ("image", "pdf"),
) -> tuple[str, str, int]:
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

        if "pdf" not in allowed_file_types:
            raise HTTPException(
                status_code=400,
                detail="PDF files are not allowed",
            )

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

    # 画像が許可されているか確認
    if "image" not in allowed_file_types:
        raise HTTPException(
            status_code=400,
            detail="Image files are not allowed",
        )

    # 画像の場合
    try:
        with Image.open(file.file) as image:
            image_format = image.format

            if image_format not in IMAGE_FORMATS:
                raise ValueError(
                    "Unsupported image format"
                )

            # MPOの場合は先頭画像を使用する
            if image_format == "MPO":
                image.seek(0)

            width, height = image.size

            if width * height > MAX_IMAGE_PIXELS:
                raise HTTPException(
                    status_code=400,
                    detail="Image resolution is too large",
                )

            # HEIC・HEIF・MPOはJPEGに変換する。
            # その他の複数フレーム画像は拒否する。
            if (
                image_format not in CONVERT_TO_JPEG
                and getattr(image, "n_frames", 1) > 1
            ):
                raise ValueError(
                    "Animated images are not supported"
                )

            image.verify()

        return (
            "image",
            IMAGE_FORMATS[image_format],
            1,
        )

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image",
        ) from exc

    finally:
        file.file.seek(0)


def convert_to_jpeg(
    file: UploadFile,
    destination,
) -> None:
    """
    HEIC・HEIF・MPO画像をJPEGに変換する。
    """

    file.file.seek(0)

    try:
        with Image.open(file.file) as image:

            # MPOの場合は先頭画像を使用する
            if image.format == "MPO":
                image.seek(0)

            # EXIF情報に基づいて画像の向きを補正
            corrected_image = ImageOps.exif_transpose(
                image
            )

            # JPEGで保存できるRGB形式に変換
            rgb_image = corrected_image.convert("RGB")

            rgb_image.save(
                destination,
                format="JPEG",
                quality=95,
                subsampling=0,
                optimize=True,
            )

    finally:
        file.file.seek(0)


def save_file(
    file: UploadFile,
    *,
    storage_dir: Path = STORAGE_DIR,
    allowed_file_types: tuple[str, ...] = ("image", "pdf"),
) -> tuple[str, str, int]:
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
            detail="File size exceeds 20 MB",
        )

    # ファイル形式の検証
    file_type, extension, page_count = validate_file(
        file,
        allowed_file_types=allowed_file_types,
    )

    # JPEGへの変換が必要か確認
    requires_conversion = False

    if file_type == "image":
        try:
            with Image.open(file.file) as image:
                requires_conversion = (
                    image.format in CONVERT_TO_JPEG
                )

        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail="Invalid image",
            ) from exc

        finally:
            file.file.seek(0)

    # 保存用ファイル名の生成
    filename = f"{uuid4().hex}{extension}"
    file_path = storage_dir / filename

    # ファイルの保存
    created = False

    try:
        storage_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

        with file_path.open("xb") as destination:
            created = True

            if requires_conversion:
                convert_to_jpeg(
                    file,
                    destination,
                )

            else:
                while chunk := file.file.read(
                    1024 * 1024
                ):
                    destination.write(chunk)

        # JPEG変換後のファイルサイズも確認
        if file_path.stat().st_size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Saved file exceeds 20 MB",
            )

    except HTTPException:
        if created:
            file_path.unlink(missing_ok=True)

        raise

    except OSError as exc:
        if created:
            file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Failed to process or save file",
        ) from exc

    except Exception as exc:
        if created:
            file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=400,
            detail="Failed to convert image",
        ) from exc

    return filename, file_type, page_count


def delete_file(
    filename: str,
    *,
    storage_dir: Path = STORAGE_DIR,
) -> None:

    file_path = storage_dir / filename
    file_path.unlink(missing_ok=True)