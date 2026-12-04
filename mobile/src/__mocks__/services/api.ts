import { vi } from "vitest";

export const api = {
  signup: vi.fn(),
  signin: vi.fn(),
  me: vi.fn(),
  refresh: vi.fn(),
  signout: vi.fn(),
  searchUsers: vi.fn(),
  listFriends: vi.fn(),
  listRequests: vi.fn(),
  sendRequest: vi.fn(),
  respondRequest: vi.fn(),
  unfriend: vi.fn(),
  block: vi.fn(),
  setShareLocation: vi.fn(),
  createCallToken: vi.fn(),
  registerPushToken: vi.fn(),
};
