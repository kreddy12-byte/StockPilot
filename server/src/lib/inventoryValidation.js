import { Category } from "../models/Category.js";
import { HttpError } from "./httpError.js";

const SORT_FIELDS = new Set(["name", "sku", "quantity", "price", "updatedAt"]);
const STOCK_FILTERS = new Set(["all", "in", "low", "out"]);
const MOVEMENT_TYPES = new Set(["in", "out"]);
const SKU_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,39}$/;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

function asObject(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  return body;
}

function assertNoMarkup(value, label) {
  if (value.includes("<") || value.includes(">")) {
    throw new HttpError(400, `${label} cannot include < or >.`);
  }
}

export function parseObjectId(value, label) {
  if (typeof value !== "string" || !OBJECT_ID_PATTERN.test(value)) {
    throw new HttpError(400, `${label} is not valid.`);
  }
  return value;
}

export function normalizeSku(sku) {
  if (typeof sku !== "string") {
    throw new HttpError(400, "SKU must be 2 to 40 letters, numbers, or hyphens.");
  }
  const normalized = sku.trim().toLocaleUpperCase("en-US");
  if (!SKU_PATTERN.test(normalized)) {
    throw new HttpError(400, "SKU must be 2 to 40 letters, numbers, or hyphens.");
  }
  return normalized;
}

export function assertPrice(price) {
  const text = typeof price === "number" && Number.isFinite(price) ? String(price) : "";
  if (!PRICE_PATTERN.test(text) || price < 0 || price > 999999.99) {
    throw new HttpError(400, "Price must be a number from 0 to 999999.99 with at most two decimal places.");
  }
  return price;
}

export function assertInteger(value, minimum, maximum, message) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new HttpError(400, message);
  }
  return value;
}

export function validateCategoryInput(body) {
  const source = asObject(body);
  const name = typeof source.name === "string" ? source.name.trim() : "";
  if (name.length < 2 || name.length > 60) {
    throw new HttpError(400, "Name must be 2 to 60 characters.");
  }
  assertNoMarkup(name, "Name");

  let description = "";
  if (source.description !== undefined && source.description !== null && source.description !== "") {
    if (typeof source.description !== "string") {
      throw new HttpError(400, "Description must be 200 characters or fewer.");
    }
    description = source.description.trim();
    if (description.length > 200) {
      throw new HttpError(400, "Description must be 200 characters or fewer.");
    }
    assertNoMarkup(description, "Description");
  }

  return {
    name,
    nameKey: name.toLocaleLowerCase("en-US"),
    description,
  };
}

function readSupplier(source, { required }) {
  if (source.supplierName === undefined || source.supplierName === null || source.supplierName === "") {
    if (required) return "";
    return undefined;
  }
  if (typeof source.supplierName !== "string") {
    throw new HttpError(400, "Supplier name must be 120 characters or fewer.");
  }
  const supplierName = source.supplierName.trim();
  if (supplierName.length > 120) {
    throw new HttpError(400, "Supplier name must be 120 characters or fewer.");
  }
  assertNoMarkup(supplierName, "Supplier name");
  return supplierName;
}

function readProductName(source, { required }) {
  if (source.name === undefined) {
    if (required) throw new HttpError(400, "Name must be 2 to 120 characters.");
    return undefined;
  }
  if (typeof source.name !== "string") {
    throw new HttpError(400, "Name must be 2 to 120 characters.");
  }
  const name = source.name.trim();
  if (name.length < 2 || name.length > 120) {
    throw new HttpError(400, "Name must be 2 to 120 characters.");
  }
  assertNoMarkup(name, "Name");
  return name;
}

export function validateProductCreate(body) {
  const source = asObject(body);
  if (Object.hasOwn(source, "quantity") && (typeof source.quantity !== "number" || !Number.isInteger(source.quantity))) {
    throw new HttpError(400, "Quantity must be an integer from 0 to 1000000.");
  }
  return {
    sku: normalizeSku(source.sku),
    name: readProductName(source, { required: true }),
    categoryId: parseObjectId(source.categoryId, "Category"),
    supplierName: readSupplier(source, { required: true }) || "",
    price: assertPrice(source.price),
    quantity: assertInteger(source.quantity ?? 0, 0, 1000000, "Quantity must be an integer from 0 to 1000000."),
    reorderLevel: assertInteger(
      source.reorderLevel ?? 0,
      0,
      1000000,
      "Reorder level must be an integer from 0 to 1000000.",
    ),
  };
}

export function validateProductPatch(body) {
  const source = asObject(body);
  if (Object.hasOwn(source, "quantity")) {
    throw new HttpError(400, "Quantity cannot be changed here.");
  }

  const changes = {};
  if (source.sku !== undefined) changes.sku = normalizeSku(source.sku);
  if (source.name !== undefined) changes.name = readProductName(source, { required: true });
  if (source.categoryId !== undefined) changes.categoryId = parseObjectId(source.categoryId, "Category");
  if (source.supplierName !== undefined) changes.supplierName = readSupplier(source, { required: true }) || "";
  if (source.price !== undefined) changes.price = assertPrice(source.price);
  if (source.reorderLevel !== undefined) {
    changes.reorderLevel = assertInteger(
      source.reorderLevel,
      0,
      1000000,
      "Reorder level must be an integer from 0 to 1000000.",
    );
  }

  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, "No changes were provided.");
  }
  return changes;
}

export function validateStockInput(body) {
  const source = asObject(body);
  const quantity = assertInteger(source.quantity, 1, 1000000, "Quantity must be an integer from 1 to 1000000.");
  let note = "";
  if (source.note !== undefined && source.note !== null && source.note !== "") {
    if (typeof source.note !== "string") {
      throw new HttpError(400, "Note must be 500 characters or fewer.");
    }
    note = source.note.trim();
    if (note.length > 500) {
      throw new HttpError(400, "Note must be 500 characters or fewer.");
    }
    if (note) assertNoMarkup(note, "Note");
  }
  return { quantity, note };
}

function parsePaging(query) {
  let page = 1;
  if (query.page !== undefined) {
    if (typeof query.page !== "string" || !/^[1-9]\d*$/.test(query.page)) {
      throw new HttpError(400, "Page must be an integer of 1 or greater.");
    }
    page = Number(query.page);
    if (page > 10000) {
      throw new HttpError(400, "Page must be an integer from 1 to 10000.");
    }
  }

  let limit = 20;
  if (query.limit !== undefined) {
    if (typeof query.limit !== "string" || !/^[1-9]\d*$/.test(query.limit)) {
      throw new HttpError(400, "Limit must be an integer from 1 to 100.");
    }
    limit = Number(query.limit);
    if (limit > 100) {
      throw new HttpError(400, "Limit must be an integer from 1 to 100.");
    }
  }

  return { page, limit };
}

function parseSort(value) {
  const raw = value === undefined ? "-updatedAt" : value;
  if (typeof raw !== "string" || raw.length > 20) {
    throw new HttpError(400, "Sort field is not supported.");
  }
  const descending = raw.startsWith("-");
  const field = descending ? raw.slice(1) : raw;
  if (!SORT_FIELDS.has(field)) {
    throw new HttpError(400, "Sort field is not supported.");
  }
  return { [field]: descending ? -1 : 1 };
}

function parseSearch(query) {
  if (query.q === undefined || query.q === "") return "";
  if (typeof query.q !== "string" || query.q.trim().length > 80) {
    throw new HttpError(400, "Search must be 80 characters or fewer.");
  }
  return query.q.trim();
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function validateProductQuery(query) {
  const source = asObject(query);
  const paging = parsePaging(source);
  const q = parseSearch(source);
  const stock = source.stock === undefined || source.stock === "" ? "all" : source.stock;
  if (typeof stock !== "string" || !STOCK_FILTERS.has(stock)) {
    throw new HttpError(400, "Stock filter is not supported.");
  }
  let categoryId;
  if (source.categoryId !== undefined && source.categoryId !== "") {
    categoryId = parseObjectId(source.categoryId, "Category");
  }
  return {
    ...paging,
    q,
    stock,
    categoryId,
    sort: parseSort(source.sort),
  };
}

export function validateMovementQuery(query) {
  const source = asObject(query);
  const paging = parsePaging(source);
  let type;
  if (source.type !== undefined && source.type !== "") {
    if (typeof source.type !== "string" || !MOVEMENT_TYPES.has(source.type)) {
      throw new HttpError(400, "Movement type is not supported.");
    }
    type = source.type;
  }
  let productId;
  if (source.productId !== undefined && source.productId !== "") {
    productId = parseObjectId(source.productId, "Product");
  }
  return { ...paging, type, productId };
}

export async function requireOwnedCategory(userId, categoryId) {
  const id = parseObjectId(categoryId, "Category");
  const category = await Category.findOne({ _id: id, user: userId });
  if (!category) {
    throw new HttpError(400, "Category not found.");
  }
  return category;
}
