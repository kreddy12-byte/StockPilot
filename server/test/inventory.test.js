import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { Category } from "../src/models/Category.js";
import { Movement } from "../src/models/Movement.js";
import { Product } from "../src/models/Product.js";
import { User } from "../src/models/User.js";

const TEST_DATABASE = "stockpilot_test";
const TEST_URI = "mongodb://127.0.0.1:27017/stockpilot_test?replicaSet=rs0";
const PASSWORD = "ValidPass1";

function databaseNameFromUri(uri) {
  if (typeof uri !== "string") return "";
  const match = uri.split("?")[0].match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/]*)$/);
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
}

assertTestDatabase(TEST_URI);
process.env.MONGO_URI = TEST_URI;
process.env.JWT_SECRET = "inventory-test-secret-with-32-characters";
process.env.CLIENT_ORIGIN = "http://localhost:5173";

describe("inventory", { concurrency: false }, () => {
  let server;
  let base;
  const userIds = [];
  let owner;
  let intruder;
  let categoryId;
  let productId;

  before(async () => {
    assertTestDatabase(process.env.MONGO_URI);
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 4000 });
    if (mongoose.connection.name !== TEST_DATABASE) {
      const name = mongoose.connection.name;
      await mongoose.disconnect();
      throw new Error(`Refusing to run tests against database "${name}". The database name must be exactly ${TEST_DATABASE}.`);
    }
    await Promise.all([User.init(), Category.init(), Product.init(), Movement.init()]);

    const app = createApp();
    server = createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    owner = await register("owner.inventory@stockpilot.test", "Owner");
    intruder = await register("intruder.inventory@stockpilot.test", "Intruder");
    userIds.push(owner.user.id, intruder.user.id);
  });

  after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === TEST_DATABASE && userIds.length > 0) {
      await Movement.deleteMany({ user: { $in: userIds } });
      await Product.deleteMany({ user: { $in: userIds } });
      await Category.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  async function register(email, name) {
    const response = await fetch(`${base}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password: PASSWORD }),
    });
    const data = await response.json();
    assert.equal(response.status, 201);
    return data;
  }

  async function request(path, { method = "GET", body, token } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, data: text ? JSON.parse(text) : {}, text };
  }

  test("inventory routes require authentication and health stays public", async () => {
    for (const path of ["/api/categories", "/api/products", "/api/movements", "/api/dashboard"]) {
      const response = await request(path);
      assert.equal(response.status, 401, path);
      assert.equal(response.data.message, "Invalid or expired token.");
    }
    const health = await request("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.data.service, "stockpilot-api");
    assert.deepEqual(Object.keys(health.data).sort(), ["database", "ok", "service", "timestamp"]);
  });

  test("category names are unique per user without changing display capitalization", async () => {
    const created = await request("/api/categories", {
      method: "POST",
      token: owner.token,
      body: { name: "Tools", description: "Hand tools" },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.category.name, "Tools");
    assert.equal(created.data.category.nameKey, undefined);
    categoryId = created.data.category.id;

    const duplicate = await request("/api/categories", {
      method: "POST",
      token: owner.token,
      body: { name: "tools" },
    });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.data.message, "A category with this name already exists.");

    const otherUser = await request("/api/categories", {
      method: "POST",
      token: intruder.token,
      body: { name: "tools" },
    });
    assert.equal(otherUser.status, 201);
    assert.equal(otherUser.data.category.name, "tools");

    const listed = await request("/api/categories", { token: owner.token });
    assert.equal(listed.data.categories.length, 1);
    assert.equal(listed.data.categories[0].name, "Tools");
  });

  test("creates products with normalized SKU and rejects bad input", async () => {
    const badPrice = await request("/api/products", {
      method: "POST",
      token: owner.token,
      body: { sku: "AB-12", name: "Cable", categoryId, price: 8.555, quantity: 1, reorderLevel: 1 },
    });
    assert.equal(badPrice.status, 400);

    const foreignCategory = await request("/api/products", {
      method: "POST",
      token: owner.token,
      body: {
        sku: "AB-12",
        name: "Cable",
        categoryId: (await request("/api/categories", { token: intruder.token })).data.categories[0].id,
        price: 10.25,
        quantity: 1,
        reorderLevel: 1,
      },
    });
    assert.equal(foreignCategory.status, 400);
    assert.equal(foreignCategory.data.message, "Category not found.");

    const created = await request("/api/products", {
      method: "POST",
      token: owner.token,
      body: {
        sku: "ab-12",
        name: "USB-C Cable",
        categoryId,
        supplierName: "Northwind Components",
        price: 10.25,
        quantity: 10,
        reorderLevel: 40,
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.product.sku, "AB-12");
    assert.equal(created.data.product.price, 10.25);
    assert.equal(created.data.product.quantity, 10);
    assert.equal(created.data.product.category.name, "Tools");
    productId = created.data.product.id;

    const sameSku = await request("/api/products", {
      method: "POST",
      token: owner.token,
      body: { sku: "AB-12", name: "Other", categoryId, price: 1, quantity: 0, reorderLevel: 0 },
    });
    assert.equal(sameSku.status, 409);

    const intruderSameSku = await request("/api/products", {
      method: "POST",
      token: intruder.token,
      body: {
        sku: "ab-12",
        name: "Other",
        categoryId: (await request("/api/categories", { token: intruder.token })).data.categories[0].id,
        price: 1,
        quantity: 0,
        reorderLevel: 0,
      },
    });
    assert.equal(intruderSameSku.status, 201);
    assert.equal(intruderSameSku.data.product.sku, "AB-12");
  });

  test("blocks quantity edits, cross-user access, and invalid queries", async () => {
    const editQuantity = await request(`/api/products/${productId}`, {
      method: "PATCH",
      token: owner.token,
      body: { quantity: 4 },
    });
    assert.equal(editQuantity.status, 400);
    assert.equal(editQuantity.data.message, "Quantity cannot be changed here.");

    for (const method of ["GET", "PATCH", "DELETE"]) {
      const response = await request(`/api/products/${productId}`, {
        method,
        token: intruder.token,
        body: method === "PATCH" ? { name: "Stolen" } : undefined,
      });
      assert.equal(response.status, 404, method);
    }

    const stock = await request(`/api/products/${productId}/stock-in`, {
      method: "POST",
      token: intruder.token,
      body: { quantity: 1 },
    });
    assert.equal(stock.status, 404);

    const categoryDelete = await request(`/api/categories/${categoryId}`, {
      method: "DELETE",
      token: intruder.token,
    });
    assert.equal(categoryDelete.status, 404);

    assert.equal((await request("/api/products?limit=101", { token: owner.token })).status, 400);
    assert.equal((await request("/api/products?page=0", { token: owner.token })).status, 400);
    assert.equal((await request("/api/products?sort=drop", { token: owner.token })).status, 400);
    assert.equal((await request("/api/products?stock=nope", { token: owner.token })).status, 400);
    assert.equal((await request(`/api/products?q=${"x".repeat(81)}`, { token: owner.token })).status, 400);
    assert.equal((await request("/api/movements?type=adjust", { token: owner.token })).status, 400);

    const search = await request("/api/products?q=.*", { token: owner.token });
    assert.equal(search.status, 200);
    assert.equal(search.data.total, 0);

    const found = await request("/api/products?q=usb&stock=low&sort=name", { token: owner.token });
    assert.equal(found.status, 200);
    assert.equal(found.data.total, 1);
    assert.equal(found.data.products[0].sku, "AB-12");
  });

  test("applies concurrent stock changes atomically", async () => {
    const before = await request(`/api/products/${productId}`, { token: owner.token });
    assert.equal(before.data.product.quantity, 10);

    const increases = await Promise.all([
      request(`/api/products/${productId}/stock-in`, { method: "POST", token: owner.token, body: { quantity: 5, note: "A" } }),
      request(`/api/products/${productId}/stock-in`, { method: "POST", token: owner.token, body: { quantity: 5, note: "B" } }),
    ]);
    assert.deepEqual(increases.map((item) => item.status).sort(), [200, 200]);

    const afterIn = await request(`/api/products/${productId}`, { token: owner.token });
    assert.equal(afterIn.data.product.quantity, 20);

    const tooMuch = await request(`/api/products/${productId}/stock-out`, {
      method: "POST",
      token: owner.token,
      body: { quantity: 1000 },
    });
    assert.equal(tooMuch.status, 409);
    assert.equal(tooMuch.data.message, "Not enough stock.");
    const unchanged = await request(`/api/products/${productId}`, { token: owner.token });
    assert.equal(unchanged.data.product.quantity, 20);

    for (const value of [0, -1, 1.5]) {
      const bad = await request(`/api/products/${productId}/stock-out`, {
        method: "POST",
        token: owner.token,
        body: { quantity: value },
      });
      assert.equal(bad.status, 400);
    }

    const limited = await request("/api/products", {
      method: "POST",
      token: owner.token,
      body: { sku: "LAST-1", name: "Last units", categoryId, price: 2, quantity: 5, reorderLevel: 1 },
    });
    assert.equal(limited.status, 201);
    const limitedId = limited.data.product.id;
    const races = await Promise.all([
      request(`/api/products/${limitedId}/stock-out`, { method: "POST", token: owner.token, body: { quantity: 5 } }),
      request(`/api/products/${limitedId}/stock-out`, { method: "POST", token: owner.token, body: { quantity: 5 } }),
    ]);
    assert.deepEqual(races.map((item) => item.status).sort(), [200, 409]);
    const remaining = await request(`/api/products/${limitedId}`, { token: owner.token });
    assert.equal(remaining.data.product.quantity, 0);
  });

  test("keeps movement snapshots after product deletion and scopes the dashboard", async () => {
    const history = await request("/api/movements", { token: owner.token });
    assert.ok(history.data.movements.length >= 1);
    const opening = history.data.movements.find((row) => row.productSku === "AB-12" && row.note === "Opening stock");
    assert.ok(opening);
    assert.equal(opening.previousStock, 0);
    assert.equal(opening.updatedStock, 10);
    assert.equal(opening.productName, "USB-C Cable");

    const removed = await request(`/api/products/${productId}`, { method: "DELETE", token: owner.token });
    assert.equal(removed.status, 204);
    const afterDelete = await request("/api/movements?type=in", { token: owner.token });
    const stillThere = afterDelete.data.movements.find((row) => row.id === opening.id);
    assert.ok(stillThere);
    assert.equal(stillThere.productSku, "AB-12");
    assert.equal(stillThere.productName, "USB-C Cable");
    assert.equal(stillThere.productId, productId);

    const blocked = await request(`/api/categories/${categoryId}`, { method: "DELETE", token: owner.token });
    assert.equal(blocked.status, 409);

    const dashboard = await request("/api/dashboard", { token: owner.token });
    assert.equal(dashboard.status, 200);
    assert.ok(dashboard.data.totals.products >= 1);
    assert.equal(typeof dashboard.data.totals.inventoryValue, "number");
    assert.ok(dashboard.data.categories.some((row) => row.name === "Tools"));
    assert.ok(dashboard.data.recentMovements.some((row) => row.productSku === "AB-12"));

    const otherDashboard = await request("/api/dashboard", { token: intruder.token });
    assert.equal(otherDashboard.data.totals.products, 1);
    assert.equal(otherDashboard.data.recentMovements.some((row) => row.productSku === "AB-12"), false);
    assert.equal(otherDashboard.data.categories.some((row) => row.name === "Tools"), false);
  });
});
