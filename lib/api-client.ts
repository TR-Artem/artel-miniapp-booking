export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "UNKNOWN") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const initData =
    typeof window !== "undefined"
      ? window.Telegram?.WebApp?.initData
      : undefined;

  if (initData) headers.set("x-telegram-init-data", initData);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
  };

  if (!response.ok) {
    throw new ApiClientError(
      data.error?.message || "Не удалось выполнить запрос",
      response.status,
      data.error?.code || "UNKNOWN",
    );
  }

  return data as T;
}
