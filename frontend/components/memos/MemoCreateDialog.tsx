"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  X,
  StickyNote,
  LoaderCircle,
  Save,
  AlertCircle,
} from "lucide-react";

import type {
  MarkerPosition,
  MemoCreate,
} from "../../types";


interface MemoCreateDialogProps {
  pageNumber: number;
  position: MarkerPosition;
  saving: boolean;
  error: string;

  onSubmit: (data: MemoCreate) => Promise<void>;
  onCancel: () => void;
}


const MAX_TITLE_LENGTH = 100;
const MAX_CONTENT_LENGTH = 10000;


export default function MemoCreateDialog({
  pageNumber,
  position,
  saving,
  error,
  onSubmit,
  onCancel,
}: MemoCreateDialogProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [title, setTitle] =
    useState("");

  const [content, setContent] =
    useState("");

  const [validationError, setValidationError] =
    useState("");


  // ダイアログを開く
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


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (saving) {
      return;
    }

    setValidationError("");

    const trimmedTitle = title.trim();

    if (!trimmedTitle) {

      setValidationError(
        "タイトルを入力してください。"
      );

      return;

    }

    if (
      trimmedTitle.length > MAX_TITLE_LENGTH
    ) {

      setValidationError(
        "タイトルは100文字以内で入力してください。"
      );

      return;

    }

    if (
      content.length > MAX_CONTENT_LENGTH
    ) {

      setValidationError(
        "本文は10000文字以内で入力してください。"
      );

      return;

    }

    await onSubmit({
      page_number: pageNumber,
      x_norm: position.x_norm,
      y_norm: position.y_norm,
      title: trimmedTitle,
      content,
    });

  }


  function handleCancel() {

    if (saving) {
      return;
    }

    onCancel();

  }


  return (

    <dialog
      ref={dialogRef}
      className="memo-create-dialog"

      aria-labelledby="memo-create-title"

      onCancel={(event) => {

        event.preventDefault();

        handleCancel();

      }}
    >

      {/* ヘッダー */}
      <div className="memo-create-header">

        <div className="memo-create-heading">

          <StickyNote
            size={21}
            strokeWidth={1.6}
          />

          <h2 id="memo-create-title">
            新しいメモ
          </h2>

        </div>

        <button
          type="button"
          className="memo-create-close"
          aria-label="メモ登録をキャンセル"
          disabled={saving}
          onClick={handleCancel}
        >

          <X size={21} />

        </button>

      </div>


      {/* 入力フォーム */}
      <form
        className="memo-create-form"
        onSubmit={handleSubmit}
      >

        <div className="memo-create-field">

          <div className="memo-create-label">

            <label htmlFor="memo-title">
              タイトル
            </label>

            <span className="memo-create-required">
              必須
            </span>

          </div>

          <input
            id="memo-title"
            type="text"
            placeholder="メモのタイトル"
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            disabled={saving}
            required
            autoFocus

            onChange={(event) => {

              setTitle(event.target.value);

              setValidationError("");

            }}
          />

          <span className="memo-create-count">

            {title.length} / {MAX_TITLE_LENGTH}

          </span>

        </div>


        <div className="memo-create-field">

          <div className="memo-create-label">

            <label htmlFor="memo-content">
              本文
            </label>

          </div>

          <textarea
            id="memo-content"
            placeholder="この場所について記録する..."
            value={content}
            maxLength={MAX_CONTENT_LENGTH}
            disabled={saving}
            rows={7}

            onChange={(event) => {

              setContent(event.target.value);

              setValidationError("");

            }}
          />

          <span className="memo-create-count">

            {content.length} / {MAX_CONTENT_LENGTH}

          </span>

        </div>


        {/* エラー表示 */}
        {(validationError || error) && (

          <div
            className="memo-create-error"
            role="alert"
          >

            <AlertCircle size={18} />

            <span>

              {validationError || error}

            </span>

          </div>

        )}


        {/* 操作ボタン */}
        <div className="memo-create-actions">

          <button
            type="button"
            className="memo-create-cancel"
            disabled={saving}
            onClick={handleCancel}
          >

            キャンセル

          </button>

          <button
            type="submit"
            className="memo-create-save"

            disabled={
              saving || !title.trim()
            }
          >

            {saving ? (

              <>

                <LoaderCircle
                  size={17}
                  className="auth-spinner"
                />

                保存中...

              </>

            ) : (

              <>

                <Save size={17} />

                保存

              </>

            )}

          </button>

        </div>

      </form>

    </dialog>

  );
}