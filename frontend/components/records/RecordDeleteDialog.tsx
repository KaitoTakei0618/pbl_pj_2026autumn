"use client";

import { useState } from "react";

import {
  TriangleAlert,
  AlertCircle,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import RecordDialog from "./RecordDialog";

import { deleteRecord } from "../../lib/records";
import { ApiError } from "../../lib/api";

import type {
  RecordData,
} from "../../types";


interface RecordDeleteDialogProps {
  record: RecordData;
  token: string;

  onClose: () => void;
  onSuccess: (recordId: number) => void;
  onUnauthorized: () => void;
}


export default function RecordDeleteDialog({
  record,
  token,
  onClose,
  onSuccess,
  onUnauthorized,
}: RecordDeleteDialogProps) {

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  // =========================
  // 記録と関連データの一括削除
  // =========================

  async function handleDelete() {

    if (loading) return;

    setError("");
    setLoading(true);

    try {

      // バックエンド側で記録本体、
      // メモ、添付画像、共有情報を一括削除
      await deleteRecord(
        record.id,
        token
      );

      onSuccess(record.id);

    } catch (err) {

      if (err instanceof ApiError) {

        if (err.status === 401) {

          onUnauthorized();

          return;
        }

        if (err.status === 404) {

          setError(
            "対象の記録が見つからないか、削除する権限がありません。"
          );

          return;
        }

      }

      setError(
        "記録の削除に失敗しました。"
      );

    } finally {

      setLoading(false);

    }
  }


  return (

    <RecordDialog
      title="記録を削除しますか？"
      onClose={onClose}
      busy={loading}
    >

      <div className="record-delete-content">

        <div className="record-delete-icon">

          <TriangleAlert
            size={34}
            strokeWidth={1.5}
          />

        </div>

        <p className="record-delete-description">

          以下の記録を削除します。

        </p>

        <div className="record-delete-target">

          <strong>{record.title}</strong>

          <span>
            {record.original_filename}
          </span>

        </div>

        <p className="record-delete-description">

          記録本体と、関連するすべてのメモ、
          マーカー、添付画像が削除されます。

          <br />
          <br />

          PDFの場合は、すべてのページの
          メモと添付画像が削除されます。

          <br />
          <br />

          他のユーザーと共有している場合は、
          共有情報も削除されます。

        </p>

        <p className="record-delete-warning">

          削除したデータは元に戻せません。

        </p>

        {error && (

          <div
            className="record-dialog-error"
            role="alert"
          >

            <AlertCircle size={18} />

            {error}

          </div>

        )}

        <div className="record-dialog-actions">

          <button
            type="button"
            className="auth-secondary-button"
            onClick={onClose}
            disabled={loading}
            autoFocus
          >

            キャンセル

          </button>

          <button
            type="button"
            className="record-danger-button"
            onClick={handleDelete}
            disabled={loading}
          >

            {loading ? (

              <>

                <LoaderCircle
                  size={18}
                  className="auth-spinner"
                />

                削除中...

              </>

            ) : (

              <>

                <Trash2 size={16} />

                削除する

              </>

            )}

          </button>

        </div>

      </div>

    </RecordDialog>

  );

}