import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";
import { prisma } from "./lib/prisma.js";

const email = `integration_${Date.now()}@example.com`;
const username = `integration_${Date.now()}`;
const password = "password123";

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe("auth flow (integration)", () => {
  it("signs up, blocks unverified signin, verifies, then signs in", async () => {
    const signup = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Integration", username, email, password });
    expect(signup.status).toBe(201);

    const blocked = await request(app)
      .post("/api/auth/signin")
      .send({ identifier: email, password });
    expect(blocked.status).toBe(403);

    await prisma.user.update({
      where: { email },
      data: { emailVerified: new Date() },
    });

    const signin = await request(app)
      .post("/api/auth/signin")
      .send({ identifier: email, password });
    expect(signin.status).toBe(200);
    expect(typeof signin.body.accessToken).toBe("string");

    const cookie = signin.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("refreshToken=");

    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${signin.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(email);
    expect(me.body.user.username).toBe(username);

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

  it("returns the refresh token in the body for mobile clients", async () => {
    const mobileEmail = `mobile_${Date.now()}@example.com`;
    const mobileUsername = `mobile_${Date.now()}`;
    await request(app)
      .post("/api/auth/signup")
      .send({ name: "Mobile", username: mobileUsername, email: mobileEmail, password });
    await prisma.user.update({
      where: { email: mobileEmail },
      data: { emailVerified: new Date() },
    });

    const signin = await request(app)
      .post("/api/auth/signin")
      .set("X-Client-Platform", "mobile")
      .send({ identifier: mobileUsername, password });
    expect(signin.status).toBe(200);
    expect(typeof signin.body.refreshToken).toBe("string");

    const refresh = await request(app)
      .post("/api/auth/refresh")
      .set("X-Client-Platform", "mobile")
      .send({ refreshToken: signin.body.refreshToken });
    expect(refresh.status).toBe(200);
    expect(typeof refresh.body.accessToken).toBe("string");

    await prisma.user.deleteMany({ where: { email: mobileEmail } });
  });

  it("rejects a duplicate signup", async () => {
    const dupEmail = `duplicate_${Date.now()}@example.com`;
    const dupUsername = `duplicate_${Date.now()}`;
    const first = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Duplicate", username: dupUsername, email: dupEmail, password });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Duplicate", username: dupUsername, email: dupEmail, password });
    expect(second.status).toBe(409);

    await prisma.user.deleteMany({ where: { email: dupEmail } });
  });
});