import { apiRequest } from "./api";

import type {
  RecordShareCreate,
  RecordShareData,
  SentRecordData,
  ReceivedRecordData,
} from "../types";


// =========================
// 記録の共有登録
// =========================

export async function createRecordShare(
  recordId: number,
  data: RecordShareCreate,
  token: string
): Promise<RecordShareData> {

  return apiRequest<RecordShareData>(
    `/records/${recordId}/shares`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(data),

      token,
    }
  );
}


// =========================
// 記録の共有相手一覧取得
// =========================

export async function getRecordShares(
  recordId: number,
  token: string,
  signal?: AbortSignal
): Promise<RecordShareData[]> {

  return apiRequest<RecordShareData[]>(
    `/records/${recordId}/shares`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}


// =========================
// 記録の共有解除
// =========================

export async function deleteRecordShare(
  recordId: number,
  shareId: number,
  token: string
): Promise<void> {

  return apiRequest<void>(
    `/records/${recordId}/shares/${shareId}`,
    {
      method: "DELETE",
      token,
    }
  );
}


// =========================
// 自分が共有している記録一覧取得
// =========================

export async function getSentRecords(
  token: string,
  signal?: AbortSignal
): Promise<SentRecordData[]> {

  return apiRequest<SentRecordData[]>(
    "/shared/sent",
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}


// =========================
// 他者から共有された記録一覧取得
// =========================

export async function getReceivedRecords(
  token: string,
  signal?: AbortSignal
): Promise<ReceivedRecordData[]> {

  return apiRequest<ReceivedRecordData[]>(
    "/shared/received",
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}