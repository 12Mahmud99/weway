import { describe, expect, it } from "vitest";
import {
  requestPasswordResetSchema,
  resendVerificationEmailSchema,
  resetPasswordSchema,
  signinSchema,
  signupSchema,
} from "./auth.js";

describe("signupSchema", () => {
  it("normalizes and trims the email and username", () => {
    const result = signupSchema.parse({
      name: "Ada",
      username: "  Ada_92 ",
      email: "  ADA@Example.COM ",
      password: "password123",
    });
    expect(result.email).toBe("ada@example.com");
    expect(result.username).toBe("ada_92");
  });

  it("rejects a short password", () => {
    expect(() =>
      signupSchema.parse({
        name: "Ada",
        username: "ada",
        email: "ada@example.com",
        password: "short",
      }),
    ).toThrow();
  });

  it("rejects a short name", () => {
    expect(() =>
      signupSchema.parse({
        name: "A",
        username: "ada",
        email: "ada@example.com",
        password: "password123",
      }),
    ).toThrow();
  });

  it("rejects an invalid username", () => {
    expect(() =>
      signupSchema.parse({
        name: "Ada",
        username: "bad name!",
        email: "ada@example.com",
        password: "password123",
      }),
    ).toThrow();
  });
});

describe("signinSchema", () => {
  it("requires a password", () => {
    expect(() =>
      signinSchema.parse({ identifier: "ada@example.com", password: "" }),
    ).toThrow();
  });

  it("accepts a username identifier", () => {
    const result = signinSchema.parse({ identifier: "ada_92", password: "x" });
    expect(result.identifier).toBe("ada_92");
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