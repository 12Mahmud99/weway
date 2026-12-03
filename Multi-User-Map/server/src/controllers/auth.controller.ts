import type { Request, Response } from "express";
import { env } from "../env.js";
import { ApiError } from "../middleware/error.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import {
  requestPasswordResetSchema,
  resendVerificationEmailSchema,
  resetPasswordSchema,
  signinSchema,
  signupSchema,
} from "../validators/auth.js";
import * as authService from "../services/auth.service.js";

const REFRESH_COOKIE = "refreshToken";

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE ?? env.NODE_ENV === "production",
  sameSite: env.COOKIE_SAMESITE,
  path: "/api/auth",
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
} as const;

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions);
}

function readRefreshCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  return cookies?.[REFRESH_COOKIE];
}

function isMobileClient(req: Request): boolean {
  return req.header("X-Client-Platform") === "mobile";
}

function readRefreshToken(req: Request): string | undefined {
  if (isMobileClient(req)) {
    const body = req.body as { refreshToken?: unknown } | undefined;
    if (body && typeof body.refreshToken === "string") {
      return body.refreshToken;
    }
    return undefined;
  }
  return readRefreshCookie(req);
}

export async function signup(req: Request, res: Response): Promise<void> {
  const input = signupSchema.parse(req.body);
  await authService.signup(input);
  res.status(201).json({
    message:
      "Account created. Please check your email to verify your address before signing in.",
  });
}

export async function signin(req: Request, res: Response): Promise<void> {
  const input = signinSchema.parse(req.body);
  const { accessToken, refreshToken, user } = await authService.signin(input);
  if (isMobileClient(req)) {
    res.status(200).json({ accessToken, refreshToken, user });
    return;
  }
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ accessToken, user });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = readRefreshToken(req);
  if (!token) {
    throw new ApiError(401, "Missing refresh token");
  }
  const { accessToken, refreshToken } = await authService.refresh(token);
  if (isMobileClient(req)) {
    res.status(200).json({ accessToken, refreshToken });
    return;
  }
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ accessToken });
}

export async function signout(req: Request, res: Response): Promise<void> {
  const token = readRefreshToken(req);
  if (token) {
    await authService.signout(token);
  }
  if (!isMobileClient(req)) {
    res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
  }
  res.status(204).send();
}

export async function me(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  if (!req.userId) {
    throw new ApiError(401, "Unauthorized");
  }
  const user = await authService.me(req.userId);
  res.status(200).json({ user });
}

export async function requestPasswordReset(
  req: Request,
  res: Response,
): Promise<void> {
  const input = requestPasswordResetSchema.parse(req.body);
  await authService.requestPasswordReset(input);
  res.status(200).json({
    message: "If an account exists, a password reset link has been sent.",
  });
}

export async function resetPassword(
  req: Request,
  res: Response,
): Promise<void> {
  const input = resetPasswordSchema.parse(req.body);
  await authService.resetPassword(input);
  res.status(200).json({ message: "Password updated. Please sign in." });
}

export async function resendVerification(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  if (!req.userId) {
    throw new ApiError(401, "Unauthorized");
  }
  await authService.resendVerification(req.userId);
  res.status(200).json({ message: "Verification email sent." });
}

export async function resendVerificationEmail(
  req: Request,
  res: Response,
): Promise<void> {
  const input = resendVerificationEmailSchema.parse(req.body);
  await authService.resendVerificationByEmail(input.email);
  res.status(200).json({
    message: "If an unverified account exists, a verification email has been sent.",
  });
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  const token = req.query.token;
  if (typeof token !== "string" || token.length === 0) {
    throw new ApiError(400, "Missing verification token");
  }
  await authService.verifyEmail(token);
  res.status(200).json({ message: "Email verified." });
}