import {
  apiRequest,
  apiBlobRequest,
} from "./api";

import type {
  AttachmentData,
} from "../types";


// =========================
// 添付画像一覧取得
// =========================

export async function getAttachments(
  memoId: number,
  token: string,
  signal?: AbortSignal,
): Promise<AttachmentData[]> {

  return apiRequest<AttachmentData[]>(
    `/memos/${memoId}/attachments`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    },
  );

}


// =========================
// 添付画像アップロード
// =========================

export async function uploadAttachment(
  memoId: number,
  file: File,
  token: string,
): Promise<AttachmentData> {

  const formData = new FormData();

  formData.append("file", file);

  return apiRequest<AttachmentData>(
    `/memos/${memoId}/attachments`,
    {
      method: "POST",
      token,
      body: formData,
    },
  );

}


// =========================
// 添付画像ファイル取得
// =========================

export async function getAttachmentFile(
  attachmentId: number,
  token: string,
  signal?: AbortSignal,
): Promise<Blob> {

  return apiBlobRequest(
    `/attachments/${attachmentId}/file`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    },
  );

}


// =========================
// 添付画像削除
// =========================

export async function deleteAttachment(
  attachmentId: number,
  token: string,
): Promise<void> {

  return apiRequest<void>(
    `/attachments/${attachmentId}`,
    {
      method: "DELETE",
      token,
    },
  );

}