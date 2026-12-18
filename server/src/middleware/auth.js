import { User, toPublicUser } from "../models/User.js";
import { HttpError } from "../lib/httpError.js";
import { verifyAccessToken } from "../lib/tokens.js";
import { asyncHandler } from "./asyncHandler.js";

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) {
    throw new HttpError(401, "Invalid or expired token.");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new HttpError(401, "Invalid or expired token.");
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new HttpError(401, "Invalid or expired token.");
  }

  if (!payload || typeof payload.sub !== "string") {
    throw new HttpError(401, "Invalid or expired token.");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new HttpError(401, "Invalid or expired token.");
  }

  req.user = toPublicUser(user);
  next();
});
