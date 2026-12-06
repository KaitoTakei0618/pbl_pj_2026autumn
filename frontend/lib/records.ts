
import {
  apiRequest,
  apiBlobRequest,
} from "./api";

import type {
  RecordData,
} from "../types";


// 記録のアップロード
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
      token,
      body: formData,
    }
  );
}


// 記録一覧の取得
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


// 個別の記録情報を取得
export async function getRecord(
  recordId: number,
  token: string
): Promise<RecordData> {
  return apiRequest<RecordData>(
    `/records/${recordId}`,
    {
      method: "GET",
      token,
      cache: "no-store",
    }
  );
}


// ファイル本体の取得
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


// 記録タイトルの変更
export async function updateRecord(
  recordId: number,
  title: string,
  token: string
): Promise<RecordData> {
  return apiRequest<RecordData>(
    `/records/${recordId}`,
    {
      method: "PATCH",
      token,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
      }),
    }
  );
}


// 記録の削除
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
