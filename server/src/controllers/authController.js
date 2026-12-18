import { User, toPublicUser } from "../models/User.js";
import { HttpError } from "../lib/httpError.js";
import { validateLogin, validateRegistration } from "../lib/authValidation.js";
import { hashPassword, passwordMatches } from "../lib/passwords.js";
import { signAccessToken } from "../lib/tokens.js";

export async function register(req, res) {
  const { name, email, password } = validateRegistration(req.body);
  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await User.create({ name, email, password: passwordHash });
  } catch (error) {
    if (error?.code === 11000) {
      throw new HttpError(409, "An account with this email already exists.");
    }
    if (error?.name === "ValidationError") {
      throw new HttpError(400, "Name must be 2 to 80 characters.");
    }
    throw error;
  }

  res.status(201).json({
    user: toPublicUser(user),
    token: signAccessToken(user.id),
  });
}

export async function login(req, res) {
  const { email, password } = validateLogin(req.body);
  const user = await User.findOne({ email }).select("+password");
  const matches = await passwordMatches(password, user?.password);

  if (!user || !matches) {
    throw new HttpError(401, "Invalid email or password.");
  }

  res.json({
    user: toPublicUser(user),
    token: signAccessToken(user.id),
  });
}

export function me(req, res) {
  res.json({ user: req.user });
}

export function logout(req, res) {
  res.status(204).end();
}
