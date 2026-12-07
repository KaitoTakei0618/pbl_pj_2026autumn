import {
  apiRequest,
  apiBlobRequest,
} from "./api";

import type {
  RecordData,
  RecordDetailData,
} from "../types";


// =========================
// 記録アップロード
// =========================

export async function uploadRecord(
  title: string,
  file: File,
  token: string
): Promise<RecordData> {

  const formData = new FormData();

  formData.append("title", title);
  formData.append("file", file);

  return apiRequest<RecordData>(
    "/records",
    {
      method: "POST",
      body: formData,
      token,
    }
  );
}


// =========================
// 自分の記録一覧取得
// =========================

export async function getRecords(
  token: string
): Promise<RecordData[]> {

  return apiRequest<RecordData[]>(
    "/records",
    {
      method: "GET",
      token,
      cache: "no-store",
    }
  );
}


// =========================
// 記録詳細取得
// =========================

export async function getRecord(
  recordId: number,
  token: string
): Promise<RecordDetailData> {

  return apiRequest<RecordDetailData>(
    `/records/${recordId}`,
    {
      method: "GET",
      token,
      cache: "no-store",
    }
  );
}


// =========================
// 写真・PDF本体取得
// =========================

export async function getRecordFile(
  recordId: number,
  token: string,
  signal?: AbortSignal
): Promise<Blob> {

  return apiBlobRequest(
    `/records/${recordId}/file`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}


// =========================
// 記録情報更新
// =========================

export async function updateRecord(
  recordId: number,
  title: string,
  token: string
): Promise<RecordData> {

  return apiRequest<RecordData>(
    `/records/${recordId}`,
    {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        title,
      }),

      token,
    }
  );
}


// =========================
// 記録削除
// =========================

export async function deleteRecord(
  recordId: number,
  token: string
): Promise<void> {

  return apiRequest<void>(
    `/records/${recordId}`,
    {
      method: "DELETE",
      token,
    }
  );
}