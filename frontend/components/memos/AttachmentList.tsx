"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ImageIcon,
  AlertCircle,
  AlertTriangle,
  LoaderCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";

import AttachmentImage from "./AttachmentImage";
import AttachmentUpload from "./AttachmentUpload";

import {
  useAttachments,
  MAX_ATTACHMENTS,
} from "../../hooks/useAttachments";

import type {
  AttachmentData,
} from "../../types";


// =========================
// 画像削除確認ダイアログ
// =========================

interface AttachmentDeleteDialogProps {
  attachment: AttachmentData;
  deleting: boolean;
  error: string;

  onConfirm: () => Promise<void>;
  onCancel: () => void;
}


function AttachmentDeleteDialog({
  attachment,
  deleting,
  error,
  onConfirm,
  onCancel,
}: AttachmentDeleteDialogProps) {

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


  function handleCancel() {
    if (!deleting) {
      onCancel();
    }
  }


  return (
    <dialog
      ref={dialogRef}
      className="memo-delete-dialog"
      aria-labelledby="attachment-delete-title"
      onCancel={(event) => {
        event.preventDefault();
        handleCancel();
      }}
    >

      <div className="memo-delete-body">

        <div className="memo-delete-icon">
          <AlertTriangle size={30} />
        </div>

        <h2 id="attachment-delete-title">
          添付画像を削除しますか？
        </h2>

        <p className="memo-delete-target">
          {attachment.file_name}
        </p>

        <p className="memo-delete-description">
          この画像のみ削除されます。
          メモ本文や他の画像は削除されません。
          削除した画像は元に戻せません。
        </p>


        {error && (

          <div
            className="memo-create-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>

        )}


        <div className="memo-delete-actions">

          <button
            type="button"
            className="memo-create-cancel"
            disabled={deleting}
            onClick={handleCancel}
            autoFocus
          >
            キャンセル
          </button>

          <button
            type="button"
            className="memo-delete-confirm"
            disabled={deleting}
            onClick={() => {
              void onConfirm();
            }}
          >

            {deleting ? (

              <>
                <LoaderCircle
                  size={17}
                  className="auth-spinner"
                />
                削除中...
              </>

            ) : (

              <>
                <Trash2 size={17} />
                削除する
              </>

            )}

          </button>

        </div>

      </div>

    </dialog>
  );
}


// =========================
// 添付画像一覧
// =========================

interface AttachmentListProps {
  memoId: number;
  token: string;

  disabled?: boolean;
  readOnly?: boolean;

  onUnauthorized: () => void;
  onBusyChange: (busy: boolean) => void;
}


export default function AttachmentList({
  memoId,
  token,
  disabled = false,
  readOnly = false,
  onUnauthorized,
  onBusyChange,
}: AttachmentListProps) {

  const {
    attachments,
    loading,
    uploading,
    deletingId,
    busy,
    error,
    uploadProgress,
    remainingSlots,
    uploadFiles,
    removeAttachment,
    reload,
    clearError,

  } = useAttachments({
    memoId,
    token,
    onUnauthorized,
  });


  const [deleteTarget, setDeleteTarget] =
    useState<AttachmentData | null>(null);

  const [listFailed, setListFailed] =
    useState(false);


  // 一覧取得エラーと更新エラーを区別
  useEffect(() => {

    if (loading) {
      setListFailed(false);
      return;
    }

    if (
      error === "添付画像の取得に失敗しました。"
    ) {
      setListFailed(true);
    }

  }, [loading, error]);


  // 親コンポーネントへの通知
  useEffect(() => {

    onBusyChange(
      uploading || deletingId !== null
    );

    return () => {
      onBusyChange(false);
    };

  }, [
    uploading,
    deletingId,
    onBusyChange,
  ]);


  // =========================
  // 画像アップロード
  // =========================

  async function handleUpload(files: File[]) {

    if (
      readOnly ||
      disabled ||
      busy ||
      deleteTarget !== null
    ) {
      return {
        succeeded: 0,
        failed: files.length,
      };
    }

    return await uploadFiles(files);

  }


  // =========================
  // 画像削除
  // =========================

  function handleOpenDelete(
    attachment: AttachmentData
  ) {

    if (
      readOnly ||
      busy ||
      disabled
    ) {
      return;
    }

    clearError();
    setDeleteTarget(attachment);

  }


  function handleCancelDelete() {

    if (deletingId !== null) {
      return;
    }

    setDeleteTarget(null);
    clearError();

  }


  async function handleDelete() {

    if (
      readOnly ||
      !deleteTarget ||
      busy ||
      disabled
    ) {
      return;
    }

    const success = await removeAttachment(
      deleteTarget.id
    );

    if (success) {
      setDeleteTarget(null);
    }

  }


  return (
    <section className="attachment-section">

      <div className="attachment-heading">

        <div className="attachment-heading-title">
          <ImageIcon size={16} />
          <h4>添付画像</h4>
        </div>


        <div className="attachment-heading-controls">

          <span className="attachment-count">

            {readOnly
              ? `${attachments.length}枚`
              : `${attachments.length} / ${MAX_ATTACHMENTS}枚`}

          </span>

          <button
            type="button"
            className="attachment-reload-button"
            aria-label="添付画像一覧を再取得"
            title="一覧を再取得"
            disabled={
              busy ||
              disabled ||
              deleteTarget !== null
            }
            onClick={reload}
          >
            <RefreshCw size={14} />
          </button>

        </div>

      </div>


      {loading ? (

        <div className="attachment-list-state">

          <LoaderCircle
            size={22}
            className="auth-spinner"
          />

          <span>
            添付画像を読み込んでいます...
          </span>

        </div>

      ) : listFailed ? (

        <div className="attachment-list-state">

          <AlertCircle size={23} />

          <span>
            添付画像の取得に失敗しました。
          </span>

          <button
            type="button"
            className="attachment-image-retry"
            disabled={disabled}
            onClick={reload}
          >
            <RefreshCw size={14} />
            再試行
          </button>

        </div>

      ) : (

        <>

          {attachments.length > 0 ? (

            <div className="attachment-grid">

              {attachments.map((attachment) => (

                <AttachmentImage
                  key={attachment.id}
                  attachment={attachment}
                  token={token}
                  readOnly={readOnly}
                  disabled={
                    disabled ||
                    busy ||
                    deleteTarget !== null
                  }
                  deleting={
                    deletingId === attachment.id
                  }
                  onUnauthorized={onUnauthorized}
                  onDelete={handleOpenDelete}
                />

              ))}

            </div>

          ) : (

            <div className="attachment-empty">

              <ImageIcon size={22} />

              <span>
                添付画像はありません。
              </span>

            </div>

          )}


          {error && !deleteTarget && (

            <div
              className="attachment-error"
              role="alert"
            >
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>

          )}


          {/* 所有者のみ画像を追加できる */}
          {!readOnly && (

            <AttachmentUpload
              remainingSlots={remainingSlots}
              disabled={
                disabled ||
                busy ||
                deleteTarget !== null
              }
              uploading={uploading}
              uploadProgress={uploadProgress}
              onUpload={handleUpload}
            />

          )}

        </>

      )}


      {!readOnly && deleteTarget && (

        <AttachmentDeleteDialog
          attachment={deleteTarget}
          deleting={deletingId !== null}
          error={error}
          onConfirm={handleDelete}
          onCancel={handleCancelDelete}
        />

      )}

    </section>
  );
}