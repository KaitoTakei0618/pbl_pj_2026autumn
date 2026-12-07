import {
  apiRequest,
  apiBlobRequest,
} from "./api";

import type {
  User,
  UserCreate,
  UserUpdate,
  PasswordUpdate,
  Token,
} from "../types";


// =========================
// ユーザー登録
// =========================

export async function registerUser(
  data: UserCreate
): Promise<User> {

  return apiRequest<User>("/auth/register", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(data),
  });
}


// =========================
// ログイン
// =========================

export async function loginUser(
  email: string,
  password: string
): Promise<Token> {

  const formData = new URLSearchParams();

  formData.set("username", email);
  formData.set("password", password);

  return apiRequest<Token>("/auth/login", {
    method: "POST",

    headers: {
      "Content-Type":
        "application/x-www-form-urlencoded",
    },

    body: formData.toString(),
  });
}


// =========================
// ログインユーザー情報取得
// =========================

export async function getCurrentUser(
  token: string
): Promise<User> {

  return apiRequest<User>("/auth/me", {
    method: "GET",
    token,
    cache: "no-store",
  });
}


// =========================
// 表示名変更
// =========================

export async function updateCurrentUser(
  data: UserUpdate,
  token: string
): Promise<User> {

  return apiRequest<User>("/auth/me", {
    method: "PATCH",
    token,

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(data),
  });
}


// =========================
// パスワード変更
// =========================

export async function updatePassword(
  data: PasswordUpdate,
  token: string
): Promise<void> {

  return apiRequest<void>(
    "/auth/me/password",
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
// アイコン登録・変更
// =========================

export async function uploadAvatar(
  file: File,
  token: string
): Promise<User> {

  const formData = new FormData();

  formData.append("file", file);

  return apiRequest<User>(
    "/auth/me/avatar",
    {
      method: "POST",
      token,
      body: formData,
    }
  );
}


// =========================
// アイコン画像取得
// =========================

export async function getUserAvatar(
  publicId: string,
  token: string,
  signal?: AbortSignal
): Promise<Blob> {

  return apiBlobRequest(
    `/users/${encodeURIComponent(publicId)}/avatar`,
    {
      method: "GET",
      token,
      cache: "no-store",
      signal,
    }
  );
}


// =========================
// アイコン削除
// =========================

export async function deleteAvatar(
  token: string
): Promise<User> {

  return apiRequest<User>(
    "/auth/me/avatar",
    {
      method: "DELETE",
      token,
    }
  );
}