import { Router } from "express";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";
import * as controller from "../controllers/social.controller.js";

export const usersRouter = Router();

usersRouter.get("/search", requireAuth, asyncHandler(controller.search));
usersRouter.patch(
  "/me/location-sharing",
  requireAuth,
  asyncHandler(controller.setShareLocation),
);
usersRouter.post(
  "/me/push-token",
  requireAuth,
  asyncHandler(controller.registerPushToken),
);