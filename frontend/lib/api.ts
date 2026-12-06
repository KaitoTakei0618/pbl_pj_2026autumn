
const API_BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_HOST;

// API通信時のエラー
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// API通信のオプション
interface ApiOptions extends RequestInit {
  token?: string;
}

// API通信の共通処理
export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("API_BASE_URL is not configured");
  }

  const { token, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);

  // JWTが指定されている場合
  if (token) {
    headers.set(
      "Authorization",
      `Bearer ${token}`,
    );
  }

  // FastAPIへのリクエスト
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...fetchOptions,
      headers,
    },
  );

  // HTTPエラーの処理
  if (!response.ok) {
    const errorData = await response
      .json()
      .catch(() => null);

    const message =
      typeof errorData?.detail === "string"
        ? errorData.detail
        : `HTTP Error: ${response.status}`;

    throw new ApiError(
      response.status,
      message,
    );
  }

  // DELETEなど、レスポンスボディがない場合
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
