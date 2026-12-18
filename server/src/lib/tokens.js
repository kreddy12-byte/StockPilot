import jwt from "jsonwebtoken";
import { HttpError } from "./httpError.js";

const EXPIRES_IN = "8h";

function signingSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new HttpError(500, "Internal server error");
  }
  return secret;
}

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId }, signingSecret(), {
    algorithm: "HS256",
    expiresIn: EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, signingSecret(), { algorithms: ["HS256"] });
}
