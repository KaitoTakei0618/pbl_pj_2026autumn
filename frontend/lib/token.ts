
const TOKEN_KEY = "omomaji_access_token";

// JWTを保存
export function saveToken(token: string): void {
  if (typeof window === "undefined") return;

  sessionStorage.setItem(TOKEN_KEY, token);
}

// JWTを取得
export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  return sessionStorage.getItem(TOKEN_KEY);
}

// JWTを削除
export function removeToken(): void {
  if (typeof window === "undefined") return;

  sessionStorage.removeItem(TOKEN_KEY);
}
