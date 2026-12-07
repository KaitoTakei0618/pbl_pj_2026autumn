import { apiRequest } from "./api";

import type {
  UserPublicData,
} from "../types";


// =========================
// 公開IDによるユーザー検索
// =========================

export async function getUserByPublicId(
  publicId: string,
  token: string,
  signal?: AbortSignal
): Promise<UserPublicData> {

  const normalizedPublicId = publicId
    .trim()
    .toLowerCase();

  return apiRequest<UserPublicData>(
    `/users/${encodeURIComponent(normalizedPublicId)}`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}