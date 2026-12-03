import type { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../middleware/error.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import * as calls from "../services/calls.service.js";

const createCallTokenSchema = z.object({
  roomName: z.string().min(1).max(128),
  participants: z.array(z.string().min(1)).min(1).max(10),
});

export async function createCallToken(
  req: Request,
  res: Response,
): Promise<void> {
  const userId = (req as AuthenticatedRequest).userId;
  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }
  const input = createCallTokenSchema.parse(req.body);
  const result = await calls.createCallToken(userId, input);
  res.status(200).json(result);
}