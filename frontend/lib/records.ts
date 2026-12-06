
import { apiRequest } from "./api";
import type { RecordData } from "../types";

// 記録のアップロード
export async function uploadRecord(
  title: string,
  file: File,
  token: string
): Promise<RecordData> {
  const formData = new FormData();

  formData.append("title", title);
  formData.append("file", file);

  return apiRequest<RecordData>("/records", {
    method: "POST",
    token,
    body: formData,
  });
}

// 記録一覧の取得
export async function getRecords(
  token: string
): Promise<RecordData[]> {
  return apiRequest<RecordData[]>("/records", {
    method: "GET",
    token,
    cache: "no-store",
  });
}

// 特定の記録情報の取得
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
