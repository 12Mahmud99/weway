export interface ApiUser {
  id: string;
  name: string;
  email: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: ApiUser;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

import { config } from "../config";

const BASE_URL = config.serverUrl;

interface RequestOptions {
  method?: string;
  body?: unknown;
  accessToken?: string;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      credentials: "include",
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const data = (await response.json()) as {
          error?: string;
          details?: Array<{ message?: string; path?: Array<string | number> }>;
        };
        if (data.error) {
          message = data.error;
        }
        const firstIssue = data.details?.[0];
        if (firstIssue?.message) {
          const field = firstIssue.path?.join(".");
          message = field
            ? `${field}: ${firstIssue.message}`
            : firstIssue.message;
        }
      } catch {
        // response had no JSON body
      }
      throw new ApiError(response.status, message);
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        408,
        "Request timed out. Check the server URL and that the server is running.",
      );
    }
    throw new ApiError(0, "Network error — could not reach the server.");
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  signup(body: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ message: string }> {
    return request<{ message: string }>("/api/auth/signup", {
      method: "POST",
      body,
    });
  },

  signin(body: { identifier: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/signin", {
      method: "POST",
      body,
    });
  },

  me(accessToken: string): Promise<{ user: ApiUser }> {
    return request<{ user: ApiUser }>("/api/auth/me", { accessToken });
  },

  refresh(): Promise<{ accessToken: string }> {
    return request<{ accessToken: string }>("/api/auth/refresh", {
      method: "POST",
    });
  },

  signout(): Promise<void> {
    return request<void>("/api/auth/signout", { method: "POST" });
  },

  requestPasswordReset(body: {
    email: string;
  }): Promise<{ message: string }> {
    return request<{ message: string }>("/api/auth/request-password-reset", {
      method: "POST",
      body,
    });
  },

  resetPassword(body: {
    token: string;
    password: string;
  }): Promise<{ message: string }> {
    return request<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body,
    });
  },

  verifyEmail(token: string): Promise<{ message: string }> {
    return request<{ message: string }>(
      `/api/auth/verify-email?token=${encodeURIComponent(token)}`,
    );
  },

  resendVerification(
    accessToken: string,
  ): Promise<{ message: string }> {
    return request<{ message: string }>("/api/auth/resend-verification", {
      method: "POST",
      accessToken,
    });
  },

  resendVerificationEmail(body: {
    email: string;
  }): Promise<{ message: string }> {
    return request<{ message: string }>(
      "/api/auth/resend-verification-email",
      { method: "POST", body },
    );
  },
};