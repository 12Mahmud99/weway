import { Router } from "express";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";
import * as controller from "../controllers/calls.controller.js";

export const callsRouter = Router();

callsRouter.post("/token", requireAuth, asyncHandler(controller.createCallToken));