
"use client";

import { useEffect, useState } from "react";

import {
  FileText,
  ImageOff,
  LoaderCircle,
} from "lucide-react";

import { getRecordFile } from "../../lib/records";
import type { RecordData } from "../../types";

interface RecordThumbnailProps {
  record: RecordData;
  token: string;
}

export default function RecordThumbnail({
  record,
  token,
}: RecordThumbnailProps) {
  const [imageUrl, setImageUrl] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(false);

  useEffect(() => {
    // PDFの場合はファイル本体を取得しない
    if (record.file_type !== "image") {
      return;
    }

    const controller = new AbortController();

    let objectUrl: string | null = null;

    async function loadImage() {
      setLoading(true);
      setError(false);
      setImageUrl(null);

      try {
        const blob = await getRecordFile(
          record.id,
          token,
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        objectUrl = URL.createObjectURL(blob);

        setImageUrl(objectUrl);

      } catch {
        if (!controller.signal.aborted) {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadImage();

    return () => {
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [
    record.id,
    record.file_type,
    token,
  ]);

  // PDFの場合
  if (record.file_type === "pdf") {
    return (
      <div className="record-thumbnail record-thumbnail-pdf">

        <FileText
          size={54}
          strokeWidth={1.2}
        />

        <span>PDF DOCUMENT</span>

      </div>
    );
  }

  // 画像取得中
  if (loading) {
    return (
      <div className="record-thumbnail record-thumbnail-placeholder">

        <LoaderCircle
          size={28}
          className="auth-spinner"
        />

        <span>読み込み中...</span>

      </div>
    );
  }

  // 画像取得失敗
  if (error || !imageUrl) {
    return (
      <div className="record-thumbnail record-thumbnail-placeholder">

        <ImageOff
          size={36}
          strokeWidth={1.3}
        />

        <span>
          画像を取得できませんでした
        </span>

      </div>
    );
  }

  // 画像取得成功
  return (
    <div className="record-thumbnail">

      <img
        src={imageUrl}
        alt={record.title}
        className="record-thumbnail-image"
        onError={() => setError(true)}
      />

    </div>
  );
}
