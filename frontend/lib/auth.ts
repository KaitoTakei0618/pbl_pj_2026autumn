
import { apiRequest } from "./api";

import type {
  User,
  UserCreate,
  Token,
} from "../types";

// ユーザー登録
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

// ログイン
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

// ログインユーザーの情報取得
export async function getCurrentUser(
  token: string
): Promise<User> {
  return apiRequest<User>("/auth/me", {
    method: "GET",
    token,
  });
}
