let csrfToken: string | undefined;
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const method = (init.method || "GET").toUpperCase();
  const open = [
    "/auth/login",
    "/auth/register",
    "/auth/demo",
    "/auth/forgot",
    "/auth/reset",
    "/auth/resend",
    "/auth/verify",
  ].includes(path);
  if (!["GET", "HEAD"].includes(method) && !open) {
    if (!csrfToken) await api("/me");
    if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
  }
  if (typeof init.body === "string" && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  const response = await fetch("/api" + path, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  const result =
    response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) csrfToken = undefined;
    const detail = result?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
              .map((v: { loc?: string[]; msg?: string }) =>
                [v.loc?.at(-1), v.msg].filter(Boolean).join(" — "),
              )
              .join(", ")
          : "Request failed. Please try again.";
    throw new ApiError(message, response.status);
  }
  if (result?.csrf_token) csrfToken = result.csrf_token;
  if (path === "/auth/logout") csrfToken = undefined;
  return result as T;
}
