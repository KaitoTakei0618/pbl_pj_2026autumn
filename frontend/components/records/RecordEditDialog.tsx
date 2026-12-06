
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import {
  Pencil,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import RecordDialog from "./RecordDialog";

import { updateRecord } from "../../lib/records";
import { ApiError } from "../../lib/api";

import type {
  RecordData,
} from "../../types";


interface RecordEditDialogProps {
  record: RecordData;
  token: string;

  onClose: () => void;
  onSuccess: (record: RecordData) => void;
  onUnauthorized: () => void;
}


export default function RecordEditDialog({
  record,
  token,
  onClose,
  onSuccess,
  onUnauthorized,
}: RecordEditDialogProps) {

  const [title, setTitle] =
    useState(record.title);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    const normalizedTitle = title.trim();

    if (
      normalizedTitle.length < 1 ||
      normalizedTitle.length > 100
    ) {
      setError(
        "タイトルは1〜100文字で入力してください。"
      );
      return;
    }

    if (normalizedTitle === record.title) {
      onClose();
      return;
    }

    setLoading(true);

    try {
      const updatedRecord =
        await updateRecord(
          record.id,
          normalizedTitle,
          token
        );

      onSuccess(updatedRecord);

    } catch (err) {

      if (err instanceof ApiError) {

        if (err.status === 401) {
          onUnauthorized();
          return;
        }

        if (err.status === 404) {
          setError(
            "対象の記録が見つかりません。"
          );
          return;
        }

        if (
          err.status === 400 ||
          err.status === 422
        ) {
          setError(
            "タイトルの入力内容を確認してください。"
          );
          return;
        }
      }

      setError(
        "タイトルの変更に失敗しました。"
      );

    } finally {
      setLoading(false);
    }
  }


  return (
    <RecordDialog
      title="タイトルを変更"
      onClose={onClose}
      busy={loading}
    >

      <form
        className="record-dialog-form"
        onSubmit={handleSubmit}
      >

        <div className="record-dialog-field">

          <label htmlFor="record-edit-title">
            記録のタイトル
          </label>

          <input
            id="record-edit-title"
            type="text"
            className="record-dialog-input"
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            maxLength={100}
            required
            disabled={loading}
            autoFocus
          />

          <span className="record-dialog-count">
            {title.length}/100文字
          </span>

        </div>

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
          >
            キャンセル
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={
              loading ||
              !title.trim() ||
              title.trim() === record.title
            }
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="auth-spinner"
                />
                保存中...
              </>
            ) : (
              <>
                <Pencil size={16} />
                保存する
              </>
            )}
          </button>

        </div>

      </form>

    </RecordDialog>
  );
}
