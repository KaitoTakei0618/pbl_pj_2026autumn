"use client";

import {
  useEffect,
  useRef,
} from "react";

import {
  UserMinus,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import type {
  RecordShareData,
} from "../../types";


interface RecordShareRevokeDialogProps {
  share: RecordShareData;
  recordTitle: string;
  saving: boolean;
  error: string;

  onConfirm: () => Promise<void>;
  onCancel: () => void;
}


export default function RecordShareRevokeDialog({
  share,
  recordTitle,
  saving,
  error,
  onConfirm,
  onCancel,
}: RecordShareRevokeDialogProps) {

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
      className="record-share-revoke-dialog"
      aria-labelledby="share-revoke-title"
      onCancel={(event) => {

        event.preventDefault();

        if (!saving) {
          onCancel();
        }

      }}
    >

      <div className="record-delete-content">

        <div className="record-delete-icon">
          <UserMinus size={28} />
        </div>

        <h2 id="share-revoke-title">
          共有を解除しますか？
        </h2>

        <div className="record-delete-target">

          <strong>
            {share.user.display_name}
          </strong>

          <span>{recordTitle}</span>

        </div>

        <p className="record-delete-description">
          このユーザーは、今後この記録や関連する
          メモ・添付画像を閲覧できなくなります。
        </p>

        <p className="record-share-help">
          記録本体やメモは削除されません。
          必要に応じて再共有できます。
        </p>

        {error && (
          <div
            className="record-dialog-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="record-dialog-actions">

          <button
            type="button"
            className="auth-secondary-button"
            onClick={onCancel}
            disabled={saving}
            autoFocus
          >
            キャンセル
          </button>

          <button
            type="button"
            className="record-danger-button"
            onClick={() => void onConfirm()}
            disabled={saving}
          >

            {saving ? (
              <LoaderCircle
                size={18}
                className="auth-spinner"
              />
            ) : (
              <UserMinus size={18} />
            )}

            {saving
              ? "解除中..."
              : "共有を解除"}

          </button>

        </div>

      </div>

    </dialog>
  );
}