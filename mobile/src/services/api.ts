import { config } from "../config";
import type { ApiUser, FriendRequest, FriendUser } from "../types";

const BASE_URL = config.serverUrl;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  accessToken?: string;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "X-Client-Platform": "mobile",
  };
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
        if (data.error) message = data.error;
        const firstIssue = data.details?.[0];
        if (firstIssue?.message) {
          const field = firstIssue.path?.join(".");
          message = field ? `${field}: ${firstIssue.message}` : firstIssue.message;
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
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(408, "Request timed out. Check the server URL.");
    }
    throw new ApiError(0, "Network error — could not reach the server.");
  } finally {
    clearTimeout(timeout);
  }
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user: ApiUser;
}

export const api = {
  signup(body: {
    name: string;
    username: string;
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

  refresh(refreshToken: string): Promise<{ accessToken: string }> {
    return request<{ accessToken: string }>("/api/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    });
  },

  signout(refreshToken?: string): Promise<void> {
    return request<void>("/api/auth/signout", {
      method: "POST",
      body: refreshToken ? { refreshToken } : undefined,
    });
  },

  searchUsers(accessToken: string, q: string): Promise<{ users: FriendUser[] }> {
    return request<{ users: FriendUser[] }>(
      `/api/users/search?q=${encodeURIComponent(q)}`,
      { accessToken },
    );
  },

  listFriends(accessToken: string): Promise<{ friends: FriendUser[] }> {
    return request<{ friends: FriendUser[] }>("/api/friends", { accessToken });
  },

  listRequests(accessToken: string): Promise<{ requests: FriendRequest[] }> {
    return request<{ requests: FriendRequest[] }>("/api/friends/requests", {
      accessToken,
    });
  },

  sendRequest(
    accessToken: string,
    body: { username?: string; email?: string },
  ): Promise<{ message: string }> {
    return request<{ message: string }>("/api/friends/request", {
      method: "POST",
      accessToken,
      body,
    });
  },

  respondRequest(
    accessToken: string,
    body: { requestId: string; action: "accept" | "decline" },
  ): Promise<{ message: string }> {
    return request<{ message: string }>("/api/friends/respond", {
      method: "POST",
      accessToken,
      body,
    });
  },

  unfriend(accessToken: string, id: string): Promise<void> {
    return request<void>(`/api/friends/${id}`, {
      method: "DELETE",
      accessToken,
    });
  },

  block(accessToken: string, body: { username?: string; id?: string }): Promise<void> {
    return request<void>("/api/friends/block", {
      method: "POST",
      accessToken,
      body,
    });
  },

  setShareLocation(accessToken: string, share: boolean): Promise<void> {
    return request<void>("/api/users/me/location-sharing", {
      method: "PATCH",
      accessToken,
      body: { shareLocation: share },
    });
  },

  createCallToken(
    accessToken: string,
    body: { roomName: string; participants: string[] },
  ): Promise<{ url: string; token: string }> {
    return request<{ url: string; token: string }>("/api/calls/token", {
      method: "POST",
      accessToken,
      body,
    });
  },

  registerPushToken(accessToken: string, token: string): Promise<void> {
    return request<void>("/api/users/me/push-token", {
      method: "POST",
      accessToken,
      body: { token },
    });
  },
};