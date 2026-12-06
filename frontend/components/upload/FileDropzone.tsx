"use client";

import { useRef, useState } from "react";
import type {
  ChangeEvent,
  DragEvent,
} from "react";

import { CloudUpload } from "lucide-react";

interface FileDropzoneProps {
  onFileSelect: (file: File) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

export default function FileDropzone({
  onFileSelect,
  onError,
  disabled = false,
}: FileDropzoneProps) {
  const inputRef =
    useRef<HTMLInputElement>(null);

  const dragCounter = useRef(0);

  const [isDragging, setIsDragging] =
    useState(false);

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (file && !disabled) {
      onFileSelect(file);
    }

    // 同じファイルを再選択できるようにする
    event.target.value = "";
  }

  function handleDragEnter(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();

    if (disabled) return;

    dragCounter.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();

    event.dataTransfer.dropEffect =
      disabled ? "none" : "copy";
  }

  function handleDragLeave(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();

    dragCounter.current = Math.max(
      0,
      dragCounter.current - 1
    );

    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();

    dragCounter.current = 0;
    setIsDragging(false);

    if (disabled) return;

    const files = event.dataTransfer.files;

    if (files.length !== 1) {
      onError(
        "ファイルは1つずつ選択してください。"
      );
      return;
    }

    onFileSelect(files[0]);
  }

  return (
    <div
      className={[
        "file-dropzone",
        isDragging ? "dragging" : "",
        disabled ? "disabled" : "",
      ].join(" ")}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <CloudUpload
        size={56}
        strokeWidth={1.2}
        className="dropzone-icon"
      />

      <p className="dropzone-title">
        ファイルをドラッグ＆ドロップ
      </p>

      <p className="dropzone-separator">
        または
      </p>

      <input
        ref={inputRef}
        type="file"
        accept={[
          ".jpg",
          ".jpeg",
          ".png",
          ".webp",
          ".heic",
          ".heif",
          ".pdf",
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/heic",
          "image/heif",
          "application/pdf",
        ].join(",")}
        onChange={handleFileChange}
        disabled={disabled}
        hidden
      />

      <button
        type="button"
        className="primary-button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
      >
        ファイルを選択
      </button>

      <p className="dropzone-hint">
        JPEG・PNG・WebP・HEIC・HEIF・PDF
        <br />
        最大20MB / iPhoneの写真にも対応
      </p>
    </div>
  );
}