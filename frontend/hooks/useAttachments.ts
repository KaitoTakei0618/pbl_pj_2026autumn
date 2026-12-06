"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getAttachments,
  uploadAttachment,
  deleteAttachment,
} from "../lib/attachments";

import { ApiError } from "../lib/api";

import type {
  AttachmentData,
} from "../types";


// =========================
// 添付画像の制限
// =========================

export const MAX_ATTACHMENTS = 5;

export const MAX_ATTACHMENT_SIZE =
  20 * 1000 * 1000;


export const ATTACHMENT_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.heic,.heif";


const ALLOWED_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "heic",
  "heif",
]);


// =========================
// 型定義
// =========================

interface UseAttachmentsOptions {
  memoId: number;
  token: string;
  onUnauthorized: () => void;
}


interface UploadProgress {
  completed: number;
  total: number;
}


interface UploadResult {
  succeeded: number;
  failed: number;
}


// =========================
// ファイルの事前検証
// =========================

function validateAttachment(
  file: File,
): string | null {

  if (file.size === 0) {
    return `${file.name}：空のファイルです。`;
  }

  if (file.size > MAX_ATTACHMENT_SIZE) {

    return (
      `${file.name}：` +
      "ファイルサイズが20MBを超えています。"
    );

  }

  const extension = file.name
    .split(".")
    .pop()
    ?.toLowerCase();

  if (
    !extension ||
    !ALLOWED_EXTENSIONS.has(extension)
  ) {

    return (
      `${file.name}：` +
      "対応していない画像形式です。"
    );

  }

  return null;

}


// =========================
// APIエラーの変換
// =========================

function getUploadError(
  error: unknown,
  fileName: string,
): string {

  if (error instanceof ApiError) {

    switch (error.status) {

      case 400:

        return (
          `${fileName}：` +
          "無効な画像、または対応していない画像です。"
        );

      case 404:

        return (
          `${fileName}：` +
          "対象のメモが見つかりません。"
        );

      case 409:

        return (
          `${fileName}：` +
          "添付画像の登録上限に達しています。"
        );

      case 413:

        return (
          `${fileName}：` +
          "ファイルサイズが20MBを超えています。"
        );

    }

  }

  return (
    `${fileName}：` +
    "画像のアップロードに失敗しました。"
  );

}


// =========================
// カスタムフック
// =========================

export function useAttachments({
  memoId,
  token,
  onUnauthorized,
}: UseAttachmentsOptions) {

  const [attachments, setAttachments] =
    useState<AttachmentData[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [uploading, setUploading] =
    useState(false);

  const [deletingId, setDeletingId] =
    useState<number | null>(null);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);

  const [uploadProgress, setUploadProgress] =
    useState<UploadProgress>({
      completed: 0,
      total: 0,
    });


  // 同時更新を防止する
  const mutationRef = useRef(false);

  // 古い非同期処理による状態更新を防止する
  const generationRef = useRef(0);

  const loadingRef = useRef(true);

  const attachmentsRef =
    useRef<AttachmentData[]>([]);

  const unauthorizedRef =
    useRef(onUnauthorized);


  useEffect(() => {

    unauthorizedRef.current =
      onUnauthorized;

  }, [onUnauthorized]);


  // =========================
  // 添付画像一覧取得
  // =========================

  useEffect(() => {

    const controller =
      new AbortController();

    const generation =
      ++generationRef.current;

    loadingRef.current = true;

    mutationRef.current = false;

    attachmentsRef.current = [];

    setAttachments([]);

    setLoading(true);

    setUploading(false);

    setDeletingId(null);

    setError("");

    setUploadProgress({
      completed: 0,
      total: 0,
    });


    async function loadAttachments() {

      try {

        const data = await getAttachments(
          memoId,
          token,
          controller.signal,
        );

        if (
          controller.signal.aborted ||
          generationRef.current !== generation
        ) {
          return;
        }

        attachmentsRef.current = data;

        setAttachments(data);

      } catch (err) {

        if (
          controller.signal.aborted ||
          generationRef.current !== generation
        ) {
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
          "添付画像の取得に失敗しました。"
        );

      } finally {

        if (
          !controller.signal.aborted &&
          generationRef.current === generation
        ) {

          loadingRef.current = false;

          setLoading(false);

        }

      }

    }


    void loadAttachments();


    return () => {

      controller.abort();

      generationRef.current += 1;

    };

  }, [
    memoId,
    token,
    reloadCount,
  ]);


  // =========================
  // 複数画像アップロード
  // =========================

  const uploadFiles = useCallback(

    async (
      files: File[],
    ): Promise<UploadResult> => {

      if (
        files.length === 0 ||
        loadingRef.current ||
        mutationRef.current
      ) {

        return {
          succeeded: 0,
          failed: 0,
        };

      }

      setError("");

      const remainingSlots = Math.max(
        0,
        MAX_ATTACHMENTS -
          attachmentsRef.current.length,
      );


      // 登録可能枚数を超えていないか確認
      if (files.length > remainingSlots) {

        setError(
          `追加できる画像はあと${remainingSlots}枚です。`
        );

        return {
          succeeded: 0,
          failed: files.length,
        };

      }


      // 全ファイルを事前検証
      const validationErrors = files
        .map(validateAttachment)
        .filter(
          (message): message is string =>
            message !== null,
        );


      if (validationErrors.length > 0) {

        setError(
          validationErrors.join("\n")
        );

        return {
          succeeded: 0,
          failed: files.length,
        };

      }


      const generation =
        generationRef.current;

      mutationRef.current = true;

      setUploading(true);

      setUploadProgress({
        completed: 0,
        total: files.length,
      });


      let succeeded = 0;
      let failed = 0;

      const errors: string[] = [];


      try {

        for (
          let index = 0;
          index < files.length;
          index += 1
        ) {

          if (
            generationRef.current !== generation
          ) {
            break;
          }

          const file = files[index];

          let stopUploading = false;


          try {

            const attachment =
              await uploadAttachment(
                memoId,
                file,
                token,
              );

            succeeded += 1;


            if (
              generationRef.current !== generation
            ) {
              break;
            }


            const nextAttachments = [
              ...attachmentsRef.current,
              attachment,
            ];

            attachmentsRef.current =
              nextAttachments;

            setAttachments(nextAttachments);


          } catch (err) {

            failed += 1;

            if (
              generationRef.current !== generation
            ) {
              break;
            }


            if (
              err instanceof ApiError &&
              err.status === 401
            ) {

              unauthorizedRef.current();

              stopUploading = true;

            } else {

              errors.push(
                getUploadError(
                  err,
                  file.name,
                )
              );


              if (
                err instanceof ApiError &&
                (
                  err.status === 404 ||
                  err.status === 409
                )
              ) {

                stopUploading = true;

              }

            }

          }


          if (
            generationRef.current === generation
          ) {

            setUploadProgress({
              completed: index + 1,
              total: files.length,
            });

          }


          if (stopUploading) {
            break;
          }

        }


        // 中断により未処理となった画像数
        const unprocessed =
          files.length - succeeded - failed;

        if (unprocessed > 0) {

          failed += unprocessed;

          errors.push(
            `${unprocessed}枚のアップロードを中断しました。`
          );

        }


        if (
          generationRef.current === generation &&
          errors.length > 0
        ) {

          setError(
            errors.join("\n")
          );

        }


        return {
          succeeded,
          failed,
        };


      } finally {

        if (
          generationRef.current === generation
        ) {

          mutationRef.current = false;

          setUploading(false);

        }

      }

    },

    [
      memoId,
      token,
    ],

  );


  // =========================
  // 添付画像削除
  // =========================

  const removeAttachment = useCallback(

    async (
      attachmentId: number,
    ): Promise<boolean> => {

      if (
        loadingRef.current ||
        mutationRef.current
      ) {
        return false;
      }


      const exists =
        attachmentsRef.current.some(
          (attachment) =>
            attachment.id === attachmentId
        );

      if (!exists) {
        return false;
      }


      const generation =
        generationRef.current;

      mutationRef.current = true;

      setDeletingId(attachmentId);

      setError("");


      try {

        await deleteAttachment(
          attachmentId,
          token,
        );


        if (
          generationRef.current !== generation
        ) {
          return true;
        }


        const nextAttachments =
          attachmentsRef.current.filter(
            (attachment) =>
              attachment.id !== attachmentId
          );

        attachmentsRef.current =
          nextAttachments;

        setAttachments(nextAttachments);

        return true;


      } catch (err) {

        if (
          generationRef.current !== generation
        ) {
          return false;
        }


        if (
          err instanceof ApiError &&
          err.status === 401
        ) {

          unauthorizedRef.current();

          return false;

        }


        if (
          err instanceof ApiError &&
          err.status === 404
        ) {

          setError(
            "添付画像が見つかりません。一覧を再取得してください。"
          );

          return false;

        }


        setError(
          "添付画像の削除に失敗しました。"
        );

        return false;


      } finally {

        if (
          generationRef.current === generation
        ) {

          mutationRef.current = false;

          setDeletingId(null);

        }

      }

    },

    [token],

  );


  // =========================
  // 一覧の再取得
  // =========================

  const reload = useCallback(() => {

    if (
      mutationRef.current ||
      loadingRef.current
    ) {
      return;
    }

    loadingRef.current = true;

    setReloadCount(
      (previous) => previous + 1
    );

  }, []);


  // =========================
  // エラー解除
  // =========================

  const clearError = useCallback(() => {

    setError("");

  }, []);


  // =========================
  // 残りの登録可能枚数
  // =========================

  const remainingSlots = Math.max(
    0,
    MAX_ATTACHMENTS - attachments.length,
  );


  const busy =
    loading ||
    uploading ||
    deletingId !== null;


  return {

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

  };

}