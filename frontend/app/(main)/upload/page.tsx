
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  Upload,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import FileDropzone from "../../../components/upload/FileDropzone";
import FilePreview from "../../../components/upload/FilePreview";

import { useAuth } from "../../../contexts/AuthContext";
import { uploadRecord } from "../../../lib/records";
import { ApiError } from "../../../lib/api";

import {
  validateRecordFile,
  getDefaultTitle,
} from "../../../lib/fileValidation";


export default function UploadPage() {
  const router = useRouter();

  const { token, logout } = useAuth();

  const [file, setFile] =
    useState<File | null>(null);

  const [title, setTitle] =
    useState("");

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);


  // ファイル選択
  function handleFileSelect(
    selectedFile: File
  ) {
    if (loading) return;

    setError("");

    const validationError =
      validateRecordFile(selectedFile);

    if (validationError) {
      setError(validationError);
      return;
    }

    setFile(selectedFile);

    setTitle(
      getDefaultTitle(selectedFile.name)
    );
  }


  // ファイル選択解除
  function handleRemoveFile() {
    if (loading) return;

    setFile(null);
    setTitle("");
    setError("");
  }


  // アップロード
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!file) {
      setError(
        "ファイルを選択してください。"
      );
      return;
    }

    const normalizedTitle = title.trim();

    if (
      normalizedTitle.length === 0 ||
      normalizedTitle.length > 100
    ) {
      setError(
        "タイトルは1〜100文字で入力してください。"
      );
      return;
    }

    if (!token) {
      logout();
      return;
    }

    setLoading(true);

    try {
      await uploadRecord(
        normalizedTitle,
        file,
        token
      );

    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.status) {
          case 400:
            setError(
              "ファイルの内容または入力情報が正しくありません。"
            );
            break;

          case 401:
            logout();
            break;

          case 413:
            setError(
              "ファイルサイズが上限を超えています。"
            );
            break;

          case 415:
            setError(
              "対応していないファイル形式です。"
            );
            break;

          case 422:
            setError(
              "入力内容を確認してください。"
            );
            break;

          default:
            setError(
              "アップロードに失敗しました。"
            );
        }
      } else {
        setError(
          "通信に失敗しました。接続状況を確認してください。"
        );
      }

      setLoading(false);
      return;
    }

    // アップロード成功後に記録一覧へ移動
    router.replace("/records");
  }


  return (
    <div className="upload-page fade-in">

      <div className="upload-page-heading">

        <h1>アップロード</h1>

        <p>
          写真やPDFを記録として追加します。
        </p>

      </div>

      <form
        className="upload-card"
        onSubmit={handleSubmit}
      >

        {file ? (
          <FilePreview
            file={file}
            onRemove={handleRemoveFile}
            disabled={loading}
          />
        ) : (
          <FileDropzone
            onFileSelect={handleFileSelect}
            onError={setError}
            disabled={loading}
          />
        )}

        <div className="upload-title-field">

          <label htmlFor="record-title">
            記録のタイトル
          </label>

          <input
            id="record-title"
            type="text"
            className="upload-title-input"
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            placeholder="タイトルを入力"
            maxLength={100}
            disabled={!file || loading}
            required
          />

          <span className="upload-title-count">
            {title.length} / 100
          </span>

        </div>

        {error && (
          <div
            className="upload-error"
            role="alert"
          >
            <AlertCircle size={20} />

            <span>{error}</span>
          </div>
        )}

        <div className="upload-actions">

          <button
            type="button"
            className="auth-secondary-button"
            onClick={handleRemoveFile}
            disabled={!file || loading}
          >
            キャンセル
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={
              !file ||
              !title.trim() ||
              loading
            }
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={19}
                  className="auth-spinner"
                />
                アップロード中...
              </>
            ) : (
              <>
                <Upload size={19} />
                アップロード
              </>
            )}
          </button>

        </div>

      </form>

    </div>
  );
}
