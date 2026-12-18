import { HttpError } from "./httpError.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asObject(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {};
  }
  return body;
}

function isValidPassword(password) {
  return password.length >= 8 && password.length <= 72 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
}

export function validateRegistration(body) {
  const source = asObject(body);
  const name = typeof source.name === "string" ? source.name.trim() : "";
  const email = typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  const password = typeof source.password === "string" ? source.password : "";

  if (name.length < 2 || name.length > 80) {
    throw new HttpError(400, "Name must be 2 to 80 characters.");
  }
  if (name.includes("<") || name.includes(">")) {
    throw new HttpError(400, "Name cannot include < or >.");
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    throw new HttpError(400, "A valid email is required.");
  }
  if (!isValidPassword(password)) {
    throw new HttpError(400, "Password must be 8 to 72 characters and include a letter and a number.");
  }

  return { name, email, password };
}

export function validateLogin(body) {
  const source = asObject(body);
  const email = typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  const password = typeof source.password === "string" ? source.password : "";

  if (!email || !password) {
    throw new HttpError(400, "Email and password are required.");
  }
  if (email.length > 254 || password.length > 72) {
    throw new HttpError(401, "Invalid email or password.");
  }

  return { email, password };
}
