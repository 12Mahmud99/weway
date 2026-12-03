import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";
import { env } from "../env.js";
import * as controller from "../controllers/auth.controller.js";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, please try again later" },
});

export const authRouter = Router();

authRouter.post("/signup", authLimiter, asyncHandler(controller.signup));
authRouter.post("/signin", authLimiter, asyncHandler(controller.signin));
authRouter.post("/refresh", asyncHandler(controller.refresh));
authRouter.post("/signout", asyncHandler(controller.signout));
authRouter.get("/me", requireAuth, asyncHandler(controller.me));
authRouter.post(
  "/request-password-reset",
  authLimiter,
  asyncHandler(controller.requestPasswordReset),
);
authRouter.post(
  "/reset-password",
  authLimiter,
  asyncHandler(controller.resetPassword),
);
authRouter.post(
  "/resend-verification",
  requireAuth,
  asyncHandler(controller.resendVerification),
);
authRouter.post(
  "/resend-verification-email",
  authLimiter,
  asyncHandler(controller.resendVerificationEmail),
);
authRouter.get("/verify-email", asyncHandler(controller.verifyEmail));