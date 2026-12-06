
"use client";

import { useEffect, useState } from "react";

import {
  FileText,
  ImageIcon,
  Smartphone,
  X,
} from "lucide-react";

import {
  formatFileSize,
  isHeifFile,
} from "../../lib/fileValidation";

interface FilePreviewProps {
  file: File;
  onRemove: () => void;
  disabled?: boolean;
}

export default function FilePreview({
  file,
  onRemove,
  disabled = false,
}: FilePreviewProps) {
  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const isPdf =
    file.name.toLowerCase().endsWith(".pdf");

  const isHeif = isHeifFile(file);

  useEffect(() => {
    if (isPdf || isHeif) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file, isPdf, isHeif]);

  return (
    <div className="file-preview">

      <div className="file-preview-visual">

        {isPdf ? (
          <div className="pdf-preview">

            <FileText
              size={72}
              strokeWidth={1.2}
            />

            <span>PDF DOCUMENT</span>

          </div>
        ) : isHeif ? (
          <div className="heif-preview">

            <Smartphone
              size={68}
              strokeWidth={1.2}
            />

            <p>HEIC / HEIF</p>

            <span>
              アップロード時にJPEGへ変換されます。
            </span>

          </div>
        ) : previewUrl ? (
          <img
            src={previewUrl}
            alt="選択した画像のプレビュー"
            className="preview-image"
          />
        ) : (
          <ImageIcon
            size={56}
            strokeWidth={1.2}
          />
        )}

      </div>

      <div className="file-preview-info">

        {isPdf ? (
          <FileText size={24} />
        ) : (
          <ImageIcon size={24} />
        )}

        <div className="file-preview-details">

          <p className="file-preview-name">
            {file.name}
          </p>

          <p className="file-preview-size">
            {formatFileSize(file.size)}
            {" · "}
            {isPdf
              ? "PDF"
              : isHeif
                ? "HEIC / HEIF"
                : "画像"}
          </p>

        </div>

        <button
          type="button"
          className="file-remove-button"
          onClick={onRemove}
          disabled={disabled}
          aria-label="ファイルの選択を解除"
          title="ファイルの選択を解除"
        >
          <X size={20} />
        </button>

      </div>

    </div>
  );
}
