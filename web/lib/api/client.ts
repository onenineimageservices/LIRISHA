import { APP_CONFIG } from "@/constants/config";
import { ApiResponse, RequestOptions } from "@/types/api";
import { ApiError } from "./errors";
import { getToken } from "@/lib/auth/token";

const PRODUCTION_API_URL = "https://lirisha-api.onrender.com/api/v1";
const SESSION_CACHE_PREFIX = "lirisha_api_cache_v1:";

interface ClientCacheEntry {
  expiresAt: number;
  data: unknown;
}

const memoryCache = new Map<string, ClientCacheEntry>();
const inflightRequests = new Map<string, Promise<unknown>>();
let localApiOfflineUntil = 0;

export function clearClientApiCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
  } else {
    for (const key of memoryCache.keys()) {
      if (key.includes(prefix)) {
        memoryCache.delete(key);
      }
    }
  }

  if (typeof window !== "undefined") {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const k = window.sessionStorage.key(i);
        if (k && k.startsWith(SESSION_CACHE_PREFIX)) {
          if (!prefix || k.includes(prefix)) {
            keysToDelete.push(k);
          }
        }
      }
      keysToDelete.forEach((k) => window.sessionStorage.removeItem(k));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }
}

function readClientCache<T>(cacheKey: string): T | null {
  const memEntry = memoryCache.get(cacheKey);
  if (memEntry) {
    if (memEntry.expiresAt > Date.now()) {
      return memEntry.data as T;
    }
    memoryCache.delete(cacheKey);
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${cacheKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as ClientCacheEntry;
        if (parsed && parsed.expiresAt > Date.now()) {
          memoryCache.set(cacheKey, parsed);
          return parsed.data as T;
        }
        window.sessionStorage.removeItem(`${SESSION_CACHE_PREFIX}${cacheKey}`);
      }
    } catch {
      // Ignore malformed cache
    }
  }

  return null;
}

function writeClientCache(cacheKey: string, data: unknown, ttlMs: number): void {
  const entry: ClientCacheEntry = {
    expiresAt: Date.now() + ttlMs,
    data,
  };
  memoryCache.set(cacheKey, entry);

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${cacheKey}`, JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors
    }
  }
}

class ApiClient {
  private baseUrl?: string;

  constructor(baseUrl?: string) {
    if (baseUrl) {
      this.baseUrl = baseUrl.replace(/\/$/, "");
    }
  }

  private getBaseUrl(): string {
    const raw = (this.baseUrl || APP_CONFIG.apiUrl).replace(/\/$/, "");
    if (
      localApiOfflineUntil > Date.now() &&
      (raw.includes("localhost:8000") || raw.includes("127.0.0.1:8000"))
    ) {
      return PRODUCTION_API_URL;
    }
    return raw;
  }

  private buildUrl(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined | null>
  ): string {
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    const url = new URL(`${this.getBaseUrl()}${cleanEndpoint}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.append(key, String(value));
        }
      });
    }

    return url.toString();
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const {
      method = "GET",
      params,
      body,
      headers: customHeaders = {},
      timeoutMs = APP_CONFIG.requestTimeoutMs,
      revalidateSeconds,
      tags,
      clientCacheTtlMs,
      skipClientCache = false,
      ...rest
    } = options;

    const isBrowser = typeof window !== "undefined";
    const url = this.buildUrl(endpoint, params);
    const cacheKey = `${method}:${url}`;

    // 1. Client-side fast cache lookup & inflight deduplication for GETs
    if (isBrowser && method === "GET" && !skipClientCache) {
      if (clientCacheTtlMs && clientCacheTtlMs > 0) {
        const cached = readClientCache<T>(cacheKey);
        if (cached !== null) {
          return cached;
        }
      }
      const existingInflight = inflightRequests.get(cacheKey);
      if (existingInflight) {
        return existingInflight as Promise<T>;
      }
    }

    // Mutating requests invalidate client cache immediately
    if (method !== "GET") {
      clearClientApiCache();
    }

    const executeSingleAttempt = async (
      attemptTimeoutMs: number,
      attemptNum: number
    ): Promise<T> => {
      const attemptStartedAt = Date.now();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), attemptTimeoutMs);

      const token = getToken();
      const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

      const headers: Record<string, string> = {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(customHeaders as Record<string, string>),
      };

      if (!isFormData) {
        headers["Content-Type"] = "application/json";
      }

      const fetchInit: RequestInit = {
        method,
        headers,
        body: isFormData ? (body as BodyInit) : body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        ...rest,
      };

      if (method === "GET") {
        if (!isBrowser && typeof revalidateSeconds === "number") {
          fetchInit.next = {
            revalidate: revalidateSeconds,
            ...(tags && tags.length > 0 ? { tags } : {}),
          };
        } else if (!("cache" in rest) && !("next" in rest)) {
          fetchInit.cache = "no-store";
        }
      }

      let response: Response;
      try {
        try {
          response = await fetch(url, fetchInit);
        } catch (fetchErr: unknown) {
          // If local backend is down, trip circuit breaker for 60s and fall back to production Render API
          if (url.includes("localhost:8000") || url.includes("127.0.0.1:8000")) {
            localApiOfflineUntil = Date.now() + 60_000;
            const fallbackUrl = url.replace(
              /https?:\/\/(localhost|127\.0\.0\.1):8000\/api\/v1/,
              PRODUCTION_API_URL
            );
            response = await fetch(fallbackUrl, fetchInit);
          } else {
            throw fetchErr;
          }
        }

        clearTimeout(timeoutId);
        const durationMs = Date.now() - attemptStartedAt;

        if (!isBrowser && method === "GET") {
          const logFn = response.ok ? console.info : console.warn;
          logFn(
            `[apiClient] SSR GET ${endpoint} attempt=${attemptNum} status=${response.status} durationMs=${durationMs}`
          );
        }

        if (response.status === 204) {
          return {} as T;
        }

        const json = await response.json().catch(() => null);

        if (!response.ok) {
          if (json && json.success === false) {
            const err = ApiError.fromResponse(json, response.status);
            err.latencyMs = durationMs;
            throw err;
          }
          throw new ApiError(
            response.statusText || "HTTP Request Failed",
            response.status,
            "HTTP_ERROR",
            undefined,
            durationMs
          );
        }

        const apiResponse = json as ApiResponse<T>;
        const data = apiResponse.data;

        if (isBrowser && method === "GET" && clientCacheTtlMs && !skipClientCache) {
          writeClientCache(cacheKey, data, clientCacheTtlMs);
        }

        return data;
      } catch (error: unknown) {
        clearTimeout(timeoutId);
        const durationMs = Date.now() - attemptStartedAt;
        if (error instanceof ApiError) {
          if (error.latencyMs === undefined) error.latencyMs = durationMs;
          throw error;
        }
        const isTimeout = error instanceof Error && error.name === "AbortError";
        if (!isBrowser && method === "GET") {
          console.warn(
            `[apiClient] SSR GET ${endpoint} attempt=${attemptNum} status=${isTimeout ? "TIMEOUT" : "NETWORK_ERROR"} durationMs=${durationMs}`
          );
        }
        if (isTimeout) {
          throw new ApiError("Request timed out", 408, "TIMEOUT", undefined, durationMs);
        }
        throw new ApiError(
          error instanceof Error ? error.message : "Network error occurred",
          500,
          "NETWORK_ERROR",
          undefined,
          durationMs
        );
      }
    };

    const isRetryableSsrError = (err: unknown): boolean => {
      if (!(err instanceof ApiError)) return false;
      return (
        err.status === 408 ||
        err.status === 502 ||
        err.status === 503 ||
        err.status === 504 ||
        err.code === "NETWORK_ERROR" ||
        err.code === "TIMEOUT"
      );
    };

    const executeFetch = async (): Promise<T> => {
      const canRetrySsrGet = !isBrowser && method === "GET";
      const firstTimeoutMs = canRetrySsrGet ? Math.min(timeoutMs, 5_500) : timeoutMs;
      try {
        return await executeSingleAttempt(firstTimeoutMs, 1);
      } catch (firstErr: unknown) {
        if (!canRetrySsrGet || !isRetryableSsrError(firstErr)) {
          throw firstErr;
        }
        // Brief pause then 1 retry so Render cold-starts / transient 502s recover automatically
        await new Promise((resolve) => setTimeout(resolve, 300));
        return await executeSingleAttempt(Math.min(timeoutMs, 8_000), 2);
      }
    };

    if (isBrowser && method === "GET" && !skipClientCache) {
      const promise = executeFetch().finally(() => {
        inflightRequests.delete(cacheKey);
      });
      inflightRequests.set(cacheKey, promise);
      return promise;
    }

    return executeFetch();
  }

  public get<T>(endpoint: string, options?: Omit<RequestOptions, "method">): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "GET" });
  }

  public post<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "POST", body });
  }

  public put<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "PUT", body });
  }

  public patch<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "PATCH", body });
  }

  public delete<T>(endpoint: string, options?: Omit<RequestOptions, "method">): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
