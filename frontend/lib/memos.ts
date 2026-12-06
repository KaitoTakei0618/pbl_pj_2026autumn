import { apiRequest } from "./api";

import type {
  MemoData,
  MemoCreate,
  MemoUpdate,
} from "../types";


// =========================
// メモ一覧取得
// =========================

export async function getMemos(
  recordId: number,
  token: string,
  pageNumber?: number,
  signal?: AbortSignal,
): Promise<MemoData[]> {

  const query =
    pageNumber === undefined
      ? ""
      : `?page_number=${pageNumber}`;

  return apiRequest<MemoData[]>(
    `/records/${recordId}/memos${query}`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}


// =========================
// メモ作成
// =========================

export async function createMemo(
  recordId: number,
  data: MemoCreate,
  token: string,
): Promise<MemoData> {

  return apiRequest<MemoData>(
    `/records/${recordId}/memos`,
    {
      method: "POST",
      token,

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(data),
    }
  );
}


// =========================
// メモ更新
// =========================

export async function updateMemo(
  memoId: number,
  data: MemoUpdate,
  token: string,
): Promise<MemoData> {

  return apiRequest<MemoData>(
    `/memos/${memoId}`,
    {
      method: "PATCH",
      token,

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(data),
    }
  );
}


// =========================
// メモ削除
// =========================

export async function deleteMemo(
  memoId: number,
  token: string,
): Promise<void> {

  return apiRequest<void>(
    `/memos/${memoId}`,
    {
      method: "DELETE",
      token,
    }
  );
}