import type { User } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../middleware/error.js";
import { isOnline, setPresenceShareLocation } from "../realtime/presenceStore.js";

export type FriendStatus = "none" | "friends" | "incoming" | "outgoing" | "blocked";

export interface FriendUser {
  id: string;
  name: string;
  username: string;
  color: string;
  icon: string;
  shareLocation: boolean;
  isOnline: boolean;
  status: FriendStatus;
}

function canonicalPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function areFriends(a: string, b: string): Promise<boolean> {
  const [userAId, userBId] = canonicalPair(a, b);
  const friendship = await prisma.friendship.findUnique({
    where: { userAId_userBId: { userAId, userBId } },
    select: { id: true },
  });
  return friendship !== null;
}

export async function isBlockedEitherDirection(
  a: string,
  b: string,
): Promise<boolean> {
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: a, blockedId: b },
        { blockerId: b, blockedId: a },
      ],
    },
    select: { id: true },
  });
  return block !== null;
}

export async function friendshipStatus(
  viewerId: string,
  targetId: string,
): Promise<FriendStatus> {
  if (viewerId === targetId) return "none";
  if (await isBlockedEitherDirection(viewerId, targetId)) return "blocked";

  const [userAId, userBId] = canonicalPair(viewerId, targetId);
  const friendship = await prisma.friendship.findUnique({
    where: { userAId_userBId: { userAId, userBId } },
    select: { id: true },
  });
  if (friendship) return "friends";

  const incoming = await prisma.friendRequest.findUnique({
    where: { fromId_toId: { fromId: targetId, toId: viewerId } },
    select: { status: true },
  });
  if (incoming && incoming.status === "pending") return "incoming";

  const outgoing = await prisma.friendRequest.findUnique({
    where: { fromId_toId: { fromId: viewerId, toId: targetId } },
    select: { status: true },
  });
  if (outgoing && outgoing.status === "pending") return "outgoing";

  return "none";
}

function toFriendUser(user: User, status: FriendStatus): FriendUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    color: user.color,
    icon: user.icon,
    shareLocation: user.shareLocation,
    isOnline: isOnline(user.id),
    status,
  };
}

export async function listFriends(viewerId: string): Promise<FriendUser[]> {
  const friendships = await prisma.friendship.findMany({
    where: { OR: [{ userAId: viewerId }, { userBId: viewerId }] },
    include: {
      userA: true,
      userB: true,
    },
  });

  const friends = friendships.map((f) => (f.userAId === viewerId ? f.userB : f.userA));
  return friends.map((u) => toFriendUser(u, "friends"));
}

export interface IncomingRequest {
  id: string;
  from: FriendUser;
  createdAt: Date;
}

export async function listIncomingRequests(
  viewerId: string,
): Promise<IncomingRequest[]> {
  const requests = await prisma.friendRequest.findMany({
    where: { toId: viewerId, status: "pending" },
    include: { from: true },
    orderBy: { createdAt: "desc" },
  });
  return requests.map((r) => ({
    id: r.id,
    from: toFriendUser(r.from, "incoming"),
    createdAt: r.createdAt,
  }));
}

export async function sendFriendRequest(
  fromId: string,
  input: { username?: string; email?: string },
): Promise<void> {
  const target = await prisma.user.findFirst({
    where: input.username
      ? { username: input.username.toLowerCase() }
      : { email: input.email?.toLowerCase() },
  });
  if (!target) {
    throw new ApiError(404, "User not found");
  }
  if (target.id === fromId) {
    throw new ApiError(400, "You cannot add yourself");
  }
  if (await isBlockedEitherDirection(fromId, target.id)) {
    throw new ApiError(403, "Cannot send request");
  }
  if (await areFriends(fromId, target.id)) {
    throw new ApiError(409, "Already friends");
  }

  const existing = await prisma.friendRequest.findFirst({
    where: {
      OR: [
        { fromId, toId: target.id },
        { fromId: target.id, toId: fromId },
      ],
    },
  });
  if (existing) {
    if (existing.status === "pending") {
      throw new ApiError(409, "Request already pending");
    }
    await prisma.friendRequest.update({
      where: { id: existing.id },
      data: { fromId, toId: target.id, status: "pending" },
    });
    return;
  }

  await prisma.friendRequest.create({
    data: { fromId, toId: target.id, status: "pending" },
  });
}

export async function respondToRequest(
  viewerId: string,
  requestId: string,
  action: "accept" | "decline",
): Promise<void> {
  const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.toId !== viewerId || request.status !== "pending") {
    throw new ApiError(404, "Request not found");
  }

  if (action === "decline") {
    await prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: "declined" },
    });
    return;
  }

  const [userAId, userBId] = canonicalPair(request.fromId, request.toId);
  await prisma.$transaction([
    prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: "accepted" },
    }),
    prisma.friendship.upsert({
      where: { userAId_userBId: { userAId, userBId } },
      update: {},
      create: { userAId, userBId },
    }),
  ]);
}

export async function unfriend(viewerId: string, targetId: string): Promise<void> {
  const [userAId, userBId] = canonicalPair(viewerId, targetId);
  await prisma.friendship.deleteMany({
    where: { userAId, userBId },
  });
}

export async function blockUser(
  blockerId: string,
  input: { username?: string; id?: string },
): Promise<void> {
  const target = await prisma.user.findFirst({
    where: input.id ? { id: input.id } : { username: input.username?.toLowerCase() },
  });
  if (!target) {
    throw new ApiError(404, "User not found");
  }
  if (target.id === blockerId) {
    throw new ApiError(400, "You cannot block yourself");
  }

  const [userAId, userBId] = canonicalPair(blockerId, target.id);
  await prisma.$transaction([
    prisma.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId: target.id } },
      update: {},
      create: { blockerId, blockedId: target.id },
    }),
    prisma.friendship.deleteMany({ where: { userAId, userBId } }),
    prisma.friendRequest.deleteMany({
      where: {
        OR: [
          { fromId: blockerId, toId: target.id },
          { fromId: target.id, toId: blockerId },
        ],
      },
    }),
  ]);
}

export async function unblock(
  blockerId: string,
  targetId: string,
): Promise<void> {
  await prisma.block.deleteMany({
    where: { blockerId, blockedId: targetId },
  });
}

export async function searchUsers(
  viewerId: string,
  query: string,
): Promise<FriendUser[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const candidates = await prisma.user.findMany({
    where: {
      id: { not: viewerId },
      OR: [
        { username: { startsWith: q } },
        { email: { startsWith: q } },
      ],
    },
    take: 20,
  });

  const results: FriendUser[] = [];
  for (const user of candidates) {
    if (await isBlockedEitherDirection(viewerId, user.id)) continue;
    const status = await friendshipStatus(viewerId, user.id);
    results.push(toFriendUser(user, status));
  }

  // Exact username/email matches first.
  results.sort((a, b) => {
    const aExact = a.username === q || a.username === q.replace(/^@/, "");
    const bExact = b.username === q || b.username === q.replace(/^@/, "");
    return Number(bExact) - Number(aExact);
  });
  return results;
}

export async function setShareLocation(
  userId: string,
  shareLocation: boolean,
): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { shareLocation },
  });
  setPresenceShareLocation(userId, shareLocation);
}

export async function registerPushToken(
  userId: string,
  token: string,
): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { pushToken: token },
  });
}