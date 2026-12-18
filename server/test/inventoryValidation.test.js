import assert from "node:assert/strict";
import { describe, test } from "node:test";
import mongoose from "mongoose";
import { Category } from "../src/models/Category.js";
import { Product } from "../src/models/Product.js";
import {
  assertPrice,
  normalizeSku,
  validateCategoryInput,
  validateMovementQuery,
  validateProductCreate,
  validateProductPatch,
  validateProductQuery,
  validateStockInput,
} from "../src/lib/inventoryValidation.js";

describe("inventory validation", { concurrency: false }, () => {
  test("keeps category display text and builds a lowercase key", () => {
    const result = validateCategoryInput({ name: "  Tools ", description: "Hand tools" });
    assert.equal(result.name, "Tools");
    assert.equal(result.nameKey, "tools");
    assert.equal(result.description, "Hand tools");
  });

  test("normalizes SKU to uppercase and rejects bad prices", () => {
    assert.equal(normalizeSku(" ab-12 "), "AB-12");
    assert.equal(assertPrice(10.25), 10.25);
    assert.equal(assertPrice(8.5), 8.5);
    assert.throws(() => assertPrice(8.555), /two decimal places/);
    assert.throws(() => normalizeSku("a"), /SKU/);
  });

  test("rejects quantity changes on edit and non-integer stock operations", () => {
    assert.throws(() => validateProductPatch({ quantity: 4, name: "Cable" }), /Quantity cannot be changed/);
    const patch = validateProductPatch({ name: "USB-C Cable 1m", price: 8.5 });
    assert.equal(patch.quantity, undefined);
    assert.equal(patch.price, 8.5);

    assert.throws(() => validateStockInput({ quantity: 0 }), /1 to 1000000/);
    assert.throws(() => validateStockInput({ quantity: -1 }), /1 to 1000000/);
    assert.throws(() => validateStockInput({ quantity: 1.5 }), /1 to 1000000/);
    assert.equal(validateStockInput({ quantity: 5, note: "Received" }).quantity, 5);
  });

  test("rejects unsupported search, paging, sort, and filters", () => {
    assert.throws(() => validateProductQuery({ q: "x".repeat(81) }), /80 characters/);
    assert.throws(() => validateProductQuery({ limit: "101" }), /1 to 100/);
    assert.throws(() => validateProductQuery({ page: "0" }), /Page/);
    assert.throws(() => validateProductQuery({ sort: "drop" }), /Sort/);
    assert.throws(() => validateProductQuery({ stock: "nope" }), /Stock filter/);
    assert.throws(() => validateMovementQuery({ type: "adjust" }), /Movement type/);

    const query = validateProductQuery({});
    assert.equal(query.page, 1);
    assert.equal(query.limit, 20);
    assert.equal(query.stock, "all");
    assert.deepEqual(query.sort, { updatedAt: -1 });
  });

  test("requires an owned-category id shape on create", () => {
    assert.throws(() => validateProductCreate({
      sku: "AB-1",
      name: "Cable",
      categoryId: "not-an-id",
      price: 1,
      quantity: 0,
      reorderLevel: 0,
    }), /Category is not valid/);
  });

  test("model hooks preserve category case and uppercase SKU", async () => {
    const userId = new mongoose.Types.ObjectId();
    const category = new Category({ user: userId, name: "  Electronics " });
    await category.validate();
    assert.equal(category.name, "Electronics");
    assert.equal(category.nameKey, "electronics");

    const product = new Product({
      user: userId,
      sku: "el-usb-1",
      name: "USB Cable",
      category: new mongoose.Types.ObjectId(),
      price: 8.5,
      quantity: 0,
      reorderLevel: 1,
    });
    await product.validate();
    assert.equal(product.sku, "EL-USB-1");
  });
});
