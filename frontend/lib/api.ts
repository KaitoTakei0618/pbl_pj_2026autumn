
const API_BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_HOST;


export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}


interface ApiOptions extends RequestInit {
  token?: string;
}


// 共通のHTTP通信処理
async function request(
  path: string,
  options: ApiOptions = {}
): Promise<Response> {
  if (!API_BASE_URL) {
    throw new Error(
      "API_BASE_URL is not configured"
    );
  }

  const {
    token,
    ...fetchOptions
  } = options;

  const headers = new Headers(
    fetchOptions.headers
  );

  if (token) {
    headers.set(
      "Authorization",
      `Bearer ${token}`
    );
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...fetchOptions,
      headers,
    }
  );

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
      message
    );
  }

  return response;
}


// JSON形式のレスポンスを取得
export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const response = await request(
    path,
    options
  );

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}


// バイナリ形式のレスポンスを取得
export async function apiBlobRequest(
  path: string,
  options: ApiOptions = {}
): Promise<Blob> {
  const response = await request(
    path,
    options
  );

  return await response.blob();
}
