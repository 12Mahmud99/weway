import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";
import { prisma } from "./lib/prisma.js";

const stamp = Date.now();
const password = "password123";

interface Actor {
  id: string;
  email: string;
  username: string;
  token: string;
}

const actors: Actor[] = [];

async function createActor(name: string): Promise<Actor> {
  const email = `fr_${stamp}_${name}@example.com`.toLowerCase();
  const username = `fr_${stamp}_${name}`.toLowerCase();
  await request(app)
    .post("/api/auth/signup")
    .send({ name, username, email, password });
  await prisma.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });
  const signin = await request(app)
    .post("/api/auth/signin")
    .send({ identifier: username, password });
  const actor: Actor = {
    id: signin.body.user.id,
    email,
    username,
    token: signin.body.accessToken,
  };
  actors.push(actor);
  return actor;
}

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { in: actors.map((a) => a.email) } },
  });
  await prisma.$disconnect();
});

describe("friends flow (integration)", () => {
  it("requests, accepts, lists, and unfriends", async () => {
    const a = await createActor("AA");
    const b = await createActor("BB");

    const send = await request(app)
      .post("/api/friends/request")
      .set("Authorization", `Bearer ${a.token}`)
      .send({ username: b.username });
    expect(send.status).toBe(200);

    const incoming = await request(app)
      .get("/api/friends/requests")
      .set("Authorization", `Bearer ${b.token}`);
    expect(incoming.status).toBe(200);
    expect(incoming.body.requests).toHaveLength(1);
    const requestId = incoming.body.requests[0].id as string;

    const accept = await request(app)
      .post("/api/friends/respond")
      .set("Authorization", `Bearer ${b.token}`)
      .send({ requestId, action: "accept" });
    expect(accept.status).toBe(200);

    const aFriends = await request(app)
      .get("/api/friends")
      .set("Authorization", `Bearer ${a.token}`);
    expect(aFriends.body.friends).toHaveLength(1);
    expect(aFriends.body.friends[0].id).toBe(b.id);

    const unfriend = await request(app)
      .delete(`/api/friends/${b.id}`)
      .set("Authorization", `Bearer ${a.token}`);
    expect(unfriend.status).toBe(204);

    const after = await request(app)
      .get("/api/friends")
      .set("Authorization", `Bearer ${a.token}`);
    expect(after.body.friends).toHaveLength(0);
  });

  it("blocks prevent requests and friendship", async () => {
    const a = await createActor("CC");
    const b = await createActor("DD");

    const block = await request(app)
      .post("/api/friends/block")
      .set("Authorization", `Bearer ${a.token}`)
      .send({ username: b.username });
    expect(block.status).toBe(204);

    const send = await request(app)
      .post("/api/friends/request")
      .set("Authorization", `Bearer ${b.token}`)
      .send({ username: a.username });
    expect(send.status).toBe(403);
  });

  it("searches by exact username", async () => {
    const a = await createActor("EE");
    const b = await createActor("FF");

    const search = await request(app)
      .get(`/api/users/search?q=${b.username}`)
      .set("Authorization", `Bearer ${a.token}`);
    expect(search.status).toBe(200);
    expect(search.body.users.some((u: { id: string }) => u.id === b.id)).toBe(true);
  });
});