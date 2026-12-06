"use client";

import { useRef } from "react";

import type { ChangeEvent } from "react";

import {
  ImagePlus,
  LoaderCircle,
} from "lucide-react";

import {
  ATTACHMENT_ACCEPT,
} from "../../hooks/useAttachments";


interface AttachmentUploadProps {
  remainingSlots: number;

  disabled: boolean;
  uploading: boolean;

  uploadProgress: {
    completed: number;
    total: number;
  };

  onUpload: (files: File[]) => Promise<unknown>;
}


export default function AttachmentUpload({
  remainingSlots,
  disabled,
  uploading,
  uploadProgress,
  onUpload,
}: AttachmentUploadProps) {

  const inputRef =
    useRef<HTMLInputElement>(null);


  async function handleChange(
    event: ChangeEvent<HTMLInputElement>
  ) {

    const files = Array.from(
      event.target.files ?? []
    );

    // 同じファイルを再選択できるようにする
    event.target.value = "";

    if (
      disabled ||
      uploading ||
      files.length === 0
    ) {
      return;
    }

    await onUpload(files);

  }


  const progressPercent =
    uploadProgress.total > 0
      ? (
          uploadProgress.completed /
          uploadProgress.total
        ) * 100
      : 0;


  return (

    <div className="attachment-upload">

      <input
        ref={inputRef}
        type="file"
        accept={ATTACHMENT_ACCEPT}
        multiple
        hidden
        disabled={
          disabled ||
          uploading ||
          remainingSlots === 0
        }
        onChange={handleChange}
      />


      {uploading ? (

        <div
          className="attachment-upload-progress"
          role="status"
        >

          <div className="attachment-progress-heading">

            <LoaderCircle
              size={17}
              className="auth-spinner"
            />

            <span>
              アップロード中...
            </span>

            <span>

              {uploadProgress.completed}
              {" / "}
              {uploadProgress.total}枚

            </span>

          </div>


          <progress
            className="attachment-progress-bar"
            max={100}
            value={progressPercent}
            aria-label="画像アップロード進捗"
          />

        </div>

      ) : (

        <button
          type="button"
          className="attachment-upload-button"

          disabled={
            disabled ||
            remainingSlots === 0
          }

          onClick={() => {
            inputRef.current?.click();
          }}
        >

          <ImagePlus size={25} />

          <strong>

            {remainingSlots === 0
              ? "登録上限に達しました"
              : "画像を追加"}

          </strong>

          {remainingSlots > 0 && (

            <>

              <span>
                あと{remainingSlots}枚追加できます
              </span>

              <span>
                JPEG・PNG・WebP・HEIC・HEIF
              </span>

              <span>
                1枚につき最大20MB
              </span>

            </>

          )}

        </button>

      )}

    </div>

  );

}