import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";
import { prisma } from "./lib/prisma.js";

const email = `integration_${Date.now()}@example.com`;
const password = "password123";

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe("auth flow (integration)", () => {
  it("signs up, blocks unverified signin, verifies, then signs in", async () => {
    const signup = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Integration", email, password });
    expect(signup.status).toBe(201);

    const blocked = await request(app)
      .post("/api/auth/signin")
      .send({ email, password });
    expect(blocked.status).toBe(403);

    await prisma.user.update({
      where: { email },
      data: { emailVerified: new Date() },
    });

    const signin = await request(app)
      .post("/api/auth/signin")
      .send({ email, password });
    expect(signin.status).toBe(200);
    expect(typeof signin.body.accessToken).toBe("string");

    const cookie = signin.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("refreshToken=");

    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${signin.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(email);

    const refresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookie);
    expect(refresh.status).toBe(200);
    expect(typeof refresh.body.accessToken).toBe("string");

    const signout = await request(app)
      .post("/api/auth/signout")
      .set("Cookie", cookie);
    expect(signout.status).toBe(204);
  });

  it("rejects a duplicate signup", async () => {
    const dupEmail = `duplicate_${Date.now()}@example.com`;
    const first = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Duplicate", email: dupEmail, password });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Duplicate", email: dupEmail, password });
    expect(second.status).toBe(409);

    await prisma.user.deleteMany({ where: { email: dupEmail } });
  });
});