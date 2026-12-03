import { describe, expect, it } from "vitest";
import {
  requestPasswordResetSchema,
  resendVerificationEmailSchema,
  resetPasswordSchema,
  signinSchema,
  signupSchema,
} from "./auth.js";

describe("signupSchema", () => {
  it("normalizes and trims the email", () => {
    const result = signupSchema.parse({
      name: "Ada",
      email: "  ADA@Example.COM ",
      password: "password123",
    });
    expect(result.email).toBe("ada@example.com");
  });

  it("rejects a short password", () => {
    expect(() =>
      signupSchema.parse({
        name: "Ada",
        email: "ada@example.com",
        password: "short",
      }),
    ).toThrow();
  });

  it("rejects a short name", () => {
    expect(() =>
      signupSchema.parse({
        name: "A",
        email: "ada@example.com",
        password: "password123",
      }),
    ).toThrow();
  });
});

describe("signinSchema", () => {
  it("requires a password", () => {
    expect(() =>
      signinSchema.parse({ email: "ada@example.com", password: "" }),
    ).toThrow();
  });
});

describe("resetPasswordSchema", () => {
  it("rejects a too-short token", () => {
    expect(() =>
      resetPasswordSchema.parse({ token: "short", password: "password123" }),
    ).toThrow();
  });
});

describe("email schemas", () => {
  it("lowercases the email for resend verification", () => {
    const result = resendVerificationEmailSchema.parse({
      email: "USER@Example.com",
    });
    expect(result.email).toBe("user@example.com");
  });

  it("rejects an invalid email for password reset", () => {
    expect(() =>
      requestPasswordResetSchema.parse({ email: "not-an-email" }),
    ).toThrow();
  });
});