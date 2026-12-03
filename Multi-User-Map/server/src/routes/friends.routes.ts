import { Router } from "express";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";
import * as controller from "../controllers/social.controller.js";

export const friendsRouter = Router();

friendsRouter.get("/", requireAuth, asyncHandler(controller.listFriends));
friendsRouter.get("/requests", requireAuth, asyncHandler(controller.listRequests));
friendsRouter.post("/request", requireAuth, asyncHandler(controller.sendRequest));
friendsRouter.post("/respond", requireAuth, asyncHandler(controller.respondRequest));
friendsRouter.post("/block", requireAuth, asyncHandler(controller.block));
friendsRouter.delete("/block/:id", requireAuth, asyncHandler(controller.unblock));
friendsRouter.delete("/:id", requireAuth, asyncHandler(controller.unfriend));