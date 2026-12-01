import { supabase } from "@/constants/supabase";
import Constants from "expo-constants";
import { fileForUpload } from "@/utils/uploadFile";

const PRODUCTION_API = 'https://backend-016i.onrender.com';
const LOCAL_API_PORT = 3000;   // backend/.env PORT

// Dev (expo start): the local backend on the same machine as Metro, reached
// via the computer's LAN IP so real phones work too. Release builds: Render.
// EXPO_PUBLIC_API_URL overrides both.
function resolveBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (!__DEV__) return PRODUCTION_API;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:${LOCAL_API_PORT}` : `http://localhost:${LOCAL_API_PORT}`;
}

export const BASE_URL = resolveBaseUrl();
console.log('[API] base URL:', BASE_URL);

if (!BASE_URL) {
  throw new Error(
    'Missing EXPO_PUBLIC_API_URL. Copy .env.example to .env.local.',
  );
}

async function getToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/** Error carrying the HTTP status and the backend `error.code`, so callers can
 *  tell a 404 from a 410. The message is unchanged, so existing callers that
 *  only read `err.message` behave exactly as before. */
export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** Pagination block returned alongside list responses. */
export type ApiMeta = {
  total: number;
  page:  number;
  limit: number;
  pages: number;
};

async function request<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: Record<string, unknown> | FormData,
  options?: { envelope?: boolean },
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "ngrok-skip-browser-warning": "69420",
    "User-Agent": "GhafraApp/1.0",
  };

  if (!(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers["Authorization"] = `Bearer ${token}`;

  console.log(`[API] → ${method} ${path}`);
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    ...(body
      ? { body: body instanceof FormData ? body : JSON.stringify(body) }
      : {}),
  });

  console.log(
    `[API] ← ${res.status} ${path} | content-type: ${res.headers.get("content-type")}`,
  );
  if (res.status === 204) return null as T;

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("audio/")) {
    return (await res.blob()) as T;
  }
  if (!contentType.includes("application/json")) {
    const text = await res.text();
    console.error("[API] Unexpected response:", text.slice(0, 300));
    throw new ApiError(
      `Expected JSON but got ${contentType || "no content-type"} — status ${res.status}`,
      res.status,
    );
  }

  const json = await res.json();
  if (!res.ok) {
    throw new ApiError(
      json.error?.message ?? `Request failed: ${res.status}`,
      res.status,
      json.error?.code,
    );
  }
  return (options?.envelope ? json : json.data) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  /** Like `get`, but keeps the response envelope so list `meta` survives. */
  getWithMeta: <T>(path: string) =>
    request<{ data: T; meta?: ApiMeta }>(path, "GET", undefined, { envelope: true }),
  post: <T>(path: string, body: Record<string, unknown> | FormData) =>
    request<T>(path, "POST", body),
  put: <T>(path: string, body: Record<string, unknown>) =>
    request<T>(path, "PUT", body),
  patch: <T>(path: string, body: Record<string, unknown>) =>
    request<T>(path, "PATCH", body),
  delete: <T>(path: string) => request<T>(path, "DELETE"),
  interview: {
    getContext: () =>
      request<{
        userId: string;
        personalInfo: string | null;
        cvText: string | null;
        jobDescription: string | null;
        companyInfo: string | null;
        notes: string | null;
      }>("/interview/context"),

    saveContext: (body: {
      personalInfo?: string;
      cvText?: string;
      jobDescription?: string;
      companyInfo?: string;
      notes?: string;
    }) =>
      request<{ status: string; message: string }>(
        "/interview/context",
        "POST",
        body as Record<string, unknown>,
      ),

    respond: (text: string) =>
      request<{ answer: string; isQuestion: boolean }>(
        "/interview/respond",
        "POST",
        { text },
      ),

    transcribe: async (audioUri: string): Promise<{ text: string }> => {
      const token = await getToken();
      const formData = new FormData();
      formData.append("audio", fileForUpload(audioUri), "recording.m4a");
      console.log(`[API] → POST /interview/transcribe`);
      const res = await fetch(`${BASE_URL}/interview/transcribe`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "69420",
          "User-Agent": "GhafraApp/1.0",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      console.log(`[API] ← ${res.status} /interview/transcribe`);
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok) {
        let errorMsg = `Transcribe failed: ${res.status}`;
        if (contentType.includes("application/json")) {
          try {
            const json = await res.json();
            errorMsg = json.error?.message || json.message || errorMsg;
          } catch {}
        } else {
          const text = await res.text();
          console.error("[Transcribe Error Body]:", text.slice(0, 500));
        }
        throw new Error(errorMsg);
      }
      return await res.json();
    },
  },
};
