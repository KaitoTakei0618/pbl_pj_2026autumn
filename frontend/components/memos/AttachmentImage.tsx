"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ImageOff,
  LoaderCircle,
  Maximize2,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import {
  getAttachmentFile,
} from "../../lib/attachments";

import { ApiError } from "../../lib/api";

import type {
  AttachmentData,
} from "../../types";


interface AttachmentImageProps {
  attachment: AttachmentData;
  token: string;

  disabled: boolean;
  deleting: boolean;

  readOnly?: boolean;

  onUnauthorized: () => void;

  onDelete: (
    attachment: AttachmentData
  ) => void;
}


// =========================
// 画像拡大ダイアログ
// =========================

interface AttachmentPreviewProps {
  imageUrl: string;
  fileName: string;
  onClose: () => void;
}


function AttachmentPreview({
  imageUrl,
  fileName,
  onClose,
}: AttachmentPreviewProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);


  useEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };

  }, []);


  return (
    <dialog
      ref={dialogRef}
      className="attachment-preview-dialog"
      aria-label={fileName}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          onClose();
        }
      }}
    >

      <div className="attachment-preview-content">

        <div className="attachment-preview-header">

          <span title={fileName}>
            {fileName}
          </span>

          <button
            type="button"
            className="attachment-preview-close"
            aria-label="拡大画像を閉じる"
            onClick={onClose}
          >
            <X size={23} />
          </button>

        </div>


        <div className="attachment-preview-image-area">

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={fileName}
            className="attachment-preview-image"
            draggable={false}
          />

        </div>

      </div>

    </dialog>
  );
}


// =========================
// 添付画像
// =========================

export default function AttachmentImage({
  attachment,
  token,
  disabled,
  deleting,
  readOnly = false,
  onUnauthorized,
  onDelete,
}: AttachmentImageProps) {

  const [imageUrl, setImageUrl] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [expanded, setExpanded] =
    useState(false);

  const [reloadCount, setReloadCount] =
    useState(0);


  const unauthorizedRef =
    useRef(onUnauthorized);


  useEffect(() => {

    unauthorizedRef.current =
      onUnauthorized;

  }, [onUnauthorized]);


  // =========================
  // 画像ファイルの取得
  // =========================

  useEffect(() => {

    const controller =
      new AbortController();

    let objectUrl: string | null = null;

    setLoading(true);
    setError("");
    setImageUrl(null);
    setExpanded(false);


    async function loadImage() {

      try {

        const blob = await getAttachmentFile(
          attachment.id,
          token,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        objectUrl =
          URL.createObjectURL(blob);

        setImageUrl(objectUrl);

      } catch (err) {

        if (controller.signal.aborted) {
          return;
        }

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          unauthorizedRef.current();
          return;
        }

        setError(
          "画像を取得できませんでした。"
        );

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
    attachment.id,
    token,
    reloadCount,
  ]);


  function handleDelete() {

    if (
      readOnly ||
      disabled ||
      deleting
    ) {
      return;
    }

    onDelete(attachment);

  }


  return (
    <>

      <div className="attachment-image-card">

        <div className="attachment-thumbnail">

          {loading ? (

            <div className="attachment-thumbnail-state">

              <LoaderCircle
                size={24}
                className="auth-spinner"
              />

            </div>

          ) : error || !imageUrl ? (

            <div className="attachment-thumbnail-state">

              <ImageOff size={25} />

              <span>読み込み失敗</span>

              <button
                type="button"
                className="attachment-image-retry"
                disabled={disabled}
                onClick={() => {
                  setReloadCount(
                    (previous) => previous + 1
                  );
                }}
              >
                <RefreshCw size={13} />
                再試行
              </button>

            </div>

          ) : (

            <button
              type="button"
              className="attachment-thumbnail-button"
              aria-label={`${attachment.file_name}を拡大表示`}
              disabled={disabled}
              onClick={() => {
                setExpanded(true);
              }}
            >

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={attachment.file_name}
                draggable={false}
                onError={() => {
                  setError(
                    "画像を表示できませんでした。"
                  );
                }}
              />

              <span className="attachment-expand-icon">
                <Maximize2 size={15} />
              </span>

            </button>

          )}

        </div>


        <div className="attachment-image-footer">

          <span
            className="attachment-image-name"
            title={attachment.file_name}
          >
            {attachment.file_name}
          </span>


          {/* 所有者のみ削除可能 */}
          {!readOnly && (

            <button
              type="button"
              className="attachment-image-delete"
              aria-label={`${attachment.file_name}を削除`}
              title="画像を削除"
              disabled={disabled || deleting}
              onClick={handleDelete}
            >

              {deleting ? (

                <LoaderCircle
                  size={15}
                  className="auth-spinner"
                />

              ) : (

                <Trash2 size={15} />

              )}

            </button>

          )}

        </div>

      </div>


      {expanded && imageUrl && !error && (

        <AttachmentPreview
          imageUrl={imageUrl}
          fileName={attachment.file_name}
          onClose={() => {
            setExpanded(false);
          }}
        />

      )}

    </>
  );
}