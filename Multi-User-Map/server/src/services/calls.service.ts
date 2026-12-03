import { AccessToken } from "livekit-server-sdk";
import { env } from "../env.js";
import { ApiError } from "../middleware/error.js";
import * as social from "./social.service.js";

export interface CallTokenResult {
  url: string;
  token: string;
}

export async function createCallToken(
  callerId: string,
  input: { roomName: string; participants: string[] },
): Promise<CallTokenResult> {
  const roomName = input.roomName.trim();
  if (roomName.length === 0 || roomName.length > 128) {
    throw new ApiError(400, "Invalid room name");
  }

  const participantIds = Array.from(new Set(input.participants)).filter(
    (id) => id !== callerId,
  );
  if (participantIds.length === 0) {
    throw new ApiError(400, "At least one participant is required");
  }
  if (participantIds.length > 10) {
    throw new ApiError(400, "Too many participants");
  }

  for (const id of participantIds) {
    if (await social.isBlockedEitherDirection(callerId, id)) {
      throw new ApiError(403, "Cannot call this user");
    }
    if (!(await social.areFriends(callerId, id))) {
      throw new ApiError(403, "You can only call friends");
    }
  }

  const accessToken = new AccessToken(
    env.LIVEKIT_API_KEY,
    env.LIVEKIT_API_SECRET,
    { identity: callerId, ttl: "10m" },
  );
  accessToken.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return { url: env.LIVEKIT_URL, token: await accessToken.toJwt() };
}