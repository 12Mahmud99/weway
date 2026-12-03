import type { User } from "@prisma/client";
import { env } from "../env.js";
import { prisma } from "../lib/prisma.js";
import { signAccessToken } from "../lib/jwt.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { generateRefreshToken, hashRefreshToken } from "../lib/tokens.js";
import { ApiError } from "../middleware/error.js";
import { sendMail } from "../lib/mailer.js";
import type {
  RequestPasswordResetInput,
  ResetPasswordInput,
  SigninInput,
  SignupInput,
} from "../validators/auth.js";

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  email: string;
  color: string;
  icon: string;
  shareLocation: boolean;
  emailVerified: Date | null;
  createdAt: Date;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

const COLOR_PALETTE = [
  "#6366f1",
  "#f472b6",
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#fb7185",
  "#a78bfa",
  "#2dd4bf",
  "#fb923c",
  "#a3e635",
] as const;

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    color: user.color,
    icon: user.icon,
    shareLocation: user.shareLocation,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

async function assignColor(): Promise<string> {
  const existing = await prisma.user.findMany({ select: { color: true } });
  const used = new Set(existing.map((user) => user.color));
  const available = COLOR_PALETTE.find((color) => !used.has(color));
  if (available) {
    return available;
  }
  return COLOR_PALETTE[existing.length % COLOR_PALETTE.length];
}

function refreshExpiry(): Date {
  return new Date(
    Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  );
}

async function issueRefreshToken(userId: string): Promise<string> {
  const refreshToken = generateRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: refreshExpiry(),
    },
  });
  return refreshToken;
}

export async function signup(input: SignupInput): Promise<void> {
  const [byEmail, byUsername] = await Promise.all([
    prisma.user.findUnique({ where: { email: input.email } }),
    prisma.user.findUnique({ where: { username: input.username } }),
  ]);
  if (byEmail) {
    throw new ApiError(409, "Email is already registered");
  }
  if (byUsername) {
    throw new ApiError(409, "Username is already taken");
  }

  const passwordHash = await hashPassword(input.password);
  const color = await assignColor();
  const user = await prisma.user.create({
    data: {
      name: input.name,
      username: input.username,
      email: input.email,
      color,
      passwordHash,
    },
  });

  await resendVerification(user.id);
}

export async function signin(input: SigninInput): Promise<AuthResult> {
  const identifier = input.identifier.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: identifier.includes("@")
      ? { email: identifier }
      : { username: identifier },
  });
  if (!user) {
    throw new ApiError(401, "Invalid credentials");
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) {
    throw new ApiError(401, "Invalid credentials");
  }

  if (!user.emailVerified) {
    throw new ApiError(403, "Please verify your email before signing in.");
  }

  const refreshToken = await issueRefreshToken(user.id);
  return {
    accessToken: signAccessToken(user.id),
    refreshToken,
    user: toPublicUser(user),
  };
}

export async function refresh(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  const tokenHash = hashRefreshToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  const now = new Date();

  if (!stored) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  if (stored.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: now },
    });
    throw new ApiError(
      401,
      "Refresh token reuse detected. Please sign in again.",
    );
  }

  if (stored.expiresAt < now) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: now },
  });
  const newRefreshToken = await issueRefreshToken(stored.userId);

  return {
    accessToken: signAccessToken(stored.userId),
    refreshToken: newRefreshToken,
  };
}

export async function signout(refreshToken: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function me(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return toPublicUser(user);
}

const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export async function requestPasswordReset(
  input: RequestPasswordResetInput,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    return;
  }

  const token = generateRefreshToken();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetHash: hashRefreshToken(token),
      passwordResetExpires: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    },
  });

  const link = `${env.APP_URL}/reset-password?token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Reset your password",
    html: `<p>We received a request to reset your password.</p><p><a href="${link}">${link}</a></p><p>This link expires in 1 hour.</p>`,
  });
}

export async function resetPassword(
  input: ResetPasswordInput,
): Promise<void> {
  const user = await prisma.user.findFirst({
    where: { passwordResetHash: hashRefreshToken(input.token) },
  });

  if (
    !user ||
    !user.passwordResetExpires ||
    user.passwordResetExpires < new Date()
  ) {
    throw new ApiError(400, "Invalid or expired reset token");
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetHash: null,
        passwordResetExpires: null,
      },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}

export async function resendVerification(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.emailVerified) {
    return;
  }

  const token = generateRefreshToken();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      verifyHash: hashRefreshToken(token),
      verifyExpires: new Date(Date.now() + VERIFY_TTL_MS),
    },
  });

  const link = `${env.APP_URL}/verify-email?token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Verify your email",
    html: `<p>Confirm your email address:</p><p><a href="${link}">${link}</a></p><p>This link expires in 24 hours.</p>`,
  });
}

export async function resendVerificationByEmail(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.emailVerified) {
    return;
  }
  await resendVerification(user.id);
}

export async function verifyEmail(token: string): Promise<void> {
  const user = await prisma.user.findFirst({
    where: { verifyHash: hashRefreshToken(token) },
  });

  if (!user || !user.verifyExpires || user.verifyExpires < new Date()) {
    throw new ApiError(400, "Invalid or expired verification token");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: new Date(), verifyHash: null, verifyExpires: null },
  });
}