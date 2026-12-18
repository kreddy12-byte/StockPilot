import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { User } from "../src/models/User.js";

const TEST_DATABASE = "stockpilot_test";
const TEST_URI = "mongodb://127.0.0.1:27017/stockpilot_test?replicaSet=rs0";
const PASSWORD = "ValidPass1";
const EMAIL = "ada@stockpilot.test";

const originalLog = console.log;
const originalError = console.error;
const originalInfo = console.info;
const capturedLogs = [];

function databaseNameFromUri(uri) {
  if (typeof uri !== "string") return "";
  const withoutQuery = uri.split("?")[0];
  const match = withoutQuery.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/]*)$/);
  if (!match) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
}

function assertTestDatabase(uri) {
  const name = databaseNameFromUri(uri);
  if (name !== TEST_DATABASE) {
    throw new Error(
      `Refusing to run tests against database "${name || "unknown"}". The database name must be exactly ${TEST_DATABASE}.`,
    );
  }
  return name;
}

function capture(level, args) {
  capturedLogs.push(args.map((item) => (typeof item === "string" ? item : JSON.stringify(item))).join(" "));
  if (level === "error") originalError.apply(console, args);
}

test("refuses any database other than stockpilot_test", () => {
  assert.throws(() => assertTestDatabase("mongodb://127.0.0.1:27017/stockpilot?replicaSet=rs0"), /stockpilot_test/);
  assert.throws(() => assertTestDatabase("mongodb://127.0.0.1:27017/stockpilot_testing"), /stockpilot_test/);
  assert.throws(() => assertTestDatabase("mongodb://127.0.0.1:27017/"), /stockpilot_test/);
  assert.throws(() => assertTestDatabase("mongodb://127.0.0.1:27017"), /stockpilot_test/);
  assert.equal(assertTestDatabase(TEST_URI), TEST_DATABASE);
});

assertTestDatabase(TEST_URI);
process.env.MONGO_URI = TEST_URI;
process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
process.env.CLIENT_ORIGIN = "http://localhost:5173";

describe("authentication", { concurrency: false }, () => {
  let server;
  let base;
  let token = "";

  before(async () => {
    assertTestDatabase(process.env.MONGO_URI);
    console.log = (...args) => capture("log", args);
    console.error = (...args) => capture("error", args);
    console.info = (...args) => capture("info", args);

    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 4000 });
    if (mongoose.connection.name !== TEST_DATABASE) {
      const name = mongoose.connection.name;
      await mongoose.disconnect();
      throw new Error(
        `Refusing to run tests against database "${name}". The database name must be exactly ${TEST_DATABASE}.`,
      );
    }

    await User.init();
    await User.deleteMany({});

    const app = createApp();
    server = createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    console.log = originalLog;
    console.error = originalError;
    console.info = originalInfo;

    if (mongoose.connection.readyState === 1 && mongoose.connection.name === TEST_DATABASE) {
      await User.deleteMany({});
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  async function request(path, { method = "GET", body, auth } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) headers.Authorization = `Bearer ${auth}`;
    const response = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data = {};
    if (text) data = JSON.parse(text);
    return { status: response.status, data, text };
  }

  test("registers a user without returning the password", async () => {
    const { status, data } = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ada Lovelace", email: "Ada@stockpilot.test", password: PASSWORD },
    });

    assert.equal(status, 201);
    assert.deepEqual(Object.keys(data).sort(), ["token", "user"]);
    assert.deepEqual(Object.keys(data.user).sort(), ["email", "id", "name"]);
    assert.equal(data.user.email, EMAIL);
    assert.equal(data.user.name, "Ada Lovelace");
    assert.equal(data.user.password, undefined);
    assert.equal(JSON.stringify(data).includes("$2"), false);

    const payload = JSON.parse(Buffer.from(data.token.split(".")[1], "base64url").toString());
    assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "sub"]);
    assert.equal(payload.sub, data.user.id);
    token = data.token;
  });

  test("rejects a duplicate email", async () => {
    const { status, data } = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ada Lovelace", email: EMAIL, password: PASSWORD },
    });
    assert.equal(status, 409);
    assert.equal(data.message, "An account with this email already exists.");
    assert.equal(data.token, undefined);
  });

  test("rejects invalid registration input", async () => {
    const badEmail = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ada Lovelace", email: "not-an-email", password: PASSWORD },
    });
    assert.equal(badEmail.status, 400);
    assert.equal(badEmail.data.message, "A valid email is required.");

    const shortPassword = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ada Lovelace", email: "short@stockpilot.test", password: "short1" },
    });
    assert.equal(shortPassword.status, 400);
    assert.equal(
      shortPassword.data.message,
      "Password must be 8 to 72 characters and include a letter and a number.",
    );

    const markupName = await request("/api/auth/register", {
      method: "POST",
      body: { name: "<script>alert(1)</script>", email: "markup@stockpilot.test", password: PASSWORD },
    });
    assert.equal(markupName.status, 400);
    assert.equal(markupName.data.message, "Name cannot include < or >.");
    assert.equal(await User.countDocuments({ email: "markup@stockpilot.test" }), 0);
  });

  test("logs in with normalized email and rejects bad credentials", async () => {
    const success = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ADA@stockpilot.test", password: PASSWORD },
    });
    assert.equal(success.status, 200);
    assert.equal(success.data.user.email, EMAIL);
    assert.equal(success.data.user.password, undefined);
    assert.equal(typeof success.data.token, "string");

    const wrong = await request("/api/auth/login", {
      method: "POST",
      body: { email: EMAIL, password: "WrongPass1" },
    });
    const unknown = await request("/api/auth/login", {
      method: "POST",
      body: { email: "missing@stockpilot.test", password: PASSWORD },
    });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.data.message, "Invalid email or password.");
    assert.equal(unknown.data.message, wrong.data.message);

    const missing = await request("/api/auth/login", {
      method: "POST",
      body: { email: EMAIL },
    });
    assert.equal(missing.status, 400);
    assert.equal(missing.data.message, "Email and password are required.");
  });

  test("protects the current-user route", async () => {
    const missing = await request("/api/auth/me");
    assert.equal(missing.status, 401);
    assert.equal(missing.data.message, "Invalid or expired token.");

    const bad = await request("/api/auth/me", { auth: "not-a-token" });
    assert.equal(bad.status, 401);
    assert.equal(bad.data.message, "Invalid or expired token.");

    const ok = await request("/api/auth/me", { auth: token });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.user.email, EMAIL);
    assert.equal(ok.data.user.password, undefined);
    assert.deepEqual(Object.keys(ok.data.user).sort(), ["email", "id", "name"]);
  });

  test("logout requires a token and does not revoke it", async () => {
    const missing = await request("/api/auth/logout", { method: "POST" });
    assert.equal(missing.status, 401);

    const ok = await request("/api/auth/logout", { method: "POST", auth: token });
    assert.equal(ok.status, 204);
    assert.equal(ok.text, "");

    const stillValid = await request("/api/auth/me", { auth: token });
    assert.equal(stillValid.status, 200);
  });

  test("keeps the health endpoint public and unchanged", async () => {
    const response = await fetch(`${base}/api/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.service, "stockpilot-api");
    assert.equal(body.database, "connected");
    assert.equal(typeof body.timestamp, "string");
    assert.deepEqual(Object.keys(body).sort(), ["database", "ok", "service", "timestamp"]);
  });

  test("does not log passwords, hashes, or tokens", () => {
    const text = capturedLogs.join("\n");
    assert.equal(text.includes(PASSWORD), false);
    assert.equal(text.includes("WrongPass1"), false);
    assert.equal(text.includes("$2"), false);
    assert.equal(token.length > 20, true);
    assert.equal(text.includes(token), false);
  });
});
