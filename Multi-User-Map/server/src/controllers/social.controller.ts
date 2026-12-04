import type { Request, Response } from "express";
import { ApiError } from "../middleware/error.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import {
  blockSchema,
  pushTokenSchema,
  respondRequestSchema,
  sendRequestSchema,
  shareLocationSchema,
} from "../validators/social.js";
import * as social from "../services/social.service.js";

function requireUserId(req: AuthenticatedRequest): string {
  if (!req.userId) {
    throw new ApiError(401, "Unauthorized");
  }
  return req.userId;
}

export async function search(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const users = await social.searchUsers(userId, q);
  res.status(200).json({ users });
}

export async function listFriends(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const friends = await social.listFriends(userId);
  res.status(200).json({ friends });
}

export async function listRequests(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const requests = await social.listIncomingRequests(userId);
  res.status(200).json({ requests });
}

export async function sendRequest(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const input = sendRequestSchema.parse(req.body);
  await social.sendFriendRequest(userId, input);
  res.status(200).json({ message: "Friend request sent" });
}

export async function respondRequest(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const input = respondRequestSchema.parse(req.body);
  await social.respondToRequest(userId, input.requestId, input.action);
  res.status(200).json({ message: "Request updated" });
}

export async function unfriend(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const targetId = String(req.params.id);
  if (!targetId) {
    throw new ApiError(400, "Missing user id");
  }
  await social.unfriend(userId, targetId);
  res.status(204).send();
}

export async function block(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const input = blockSchema.parse(req.body);
  await social.blockUser(userId, input);
  res.status(204).send();
}

export async function unblock(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const targetId = String(req.params.id);
  if (!targetId) {
    throw new ApiError(400, "Missing user id");
  }
  await social.unblock(userId, targetId);
  res.status(204).send();
}

export async function setShareLocation(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const input = shareLocationSchema.parse(req.body);
  await social.setShareLocation(userId, input.shareLocation);
  res.status(204).send();
}

export async function registerPushToken(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req as AuthenticatedRequest);
  const input = pushTokenSchema.parse(req.body);
  await social.registerPushToken(userId, input.token);
  res.status(204).send();
}