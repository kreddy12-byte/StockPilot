import { Product, toPublicProduct } from "../models/Product.js";
import { HttpError } from "../lib/httpError.js";
import {
  escapeRegex,
  parseObjectId,
  requireOwnedCategory,
  validateProductCreate,
  validateProductPatch,
  validateProductQuery,
  validateStockInput,
} from "../lib/inventoryValidation.js";
import { applyStockChange, createProductWithOpeningStock } from "../lib/stock.js";
import { toPublicMovement } from "../models/Movement.js";

function duplicateSku(error) {
  if (error?.code === 11000) {
    throw new HttpError(409, "A product with this SKU already exists.");
  }
  throw error;
}

function withCategory(query) {
  return query.populate({ path: "category", select: "name", match: { user: query.getQuery().user } });
}

async function loadOwnProduct(userId, rawId) {
  const id = parseObjectId(rawId, "Product");
  const product = await withCategory(Product.findOne({ _id: id, user: userId }));
  if (!product) throw new HttpError(404, "Product not found.");
  return product;
}

function stockFilter(stock) {
  if (stock === "out") return { quantity: 0 };
  if (stock === "low") {
    return { $expr: { $and: [{ $gt: ["$quantity", 0] }, { $lte: ["$quantity", "$reorderLevel"] }] } };
  }
  if (stock === "in") return { $expr: { $gt: ["$quantity", "$reorderLevel"] } };
  return {};
}

export async function listProducts(req, res) {
  const query = validateProductQuery(req.query);
  const filter = { user: req.user.id, ...stockFilter(query.stock) };
  if (query.categoryId) filter.category = query.categoryId;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ name: pattern }, { sku: pattern }];
  }

  const skip = (query.page - 1) * query.limit;
  const [products, total] = await Promise.all([
    withCategory(Product.find(filter).sort(query.sort).skip(skip).limit(query.limit)),
    Product.countDocuments(filter),
  ]);

  res.json({
    products: products.map(toPublicProduct),
    page: query.page,
    limit: query.limit,
    total,
  });
}

export async function getProduct(req, res) {
  const product = await loadOwnProduct(req.user.id, req.params.id);
  res.json({ product: toPublicProduct(product) });
}

export async function createProduct(req, res) {
  const input = validateProductCreate(req.body);
  await requireOwnedCategory(req.user.id, input.categoryId);
  try {
    const created = await createProductWithOpeningStock({
      userId: req.user.id,
      quantity: input.quantity,
      fields: {
        sku: input.sku,
        name: input.name,
        category: input.categoryId,
        supplierName: input.supplierName,
        price: input.price,
        reorderLevel: input.reorderLevel,
      },
    });
    const product = await loadOwnProduct(req.user.id, created.id);
    res.status(201).json({ product: toPublicProduct(product) });
  } catch (error) {
    duplicateSku(error);
  }
}

export async function updateProduct(req, res) {
  const changes = validateProductPatch(req.body);
  const product = await Product.findOne({
    _id: parseObjectId(req.params.id, "Product"),
    user: req.user.id,
  });
  if (!product) throw new HttpError(404, "Product not found.");

  if (changes.categoryId) {
    await requireOwnedCategory(req.user.id, changes.categoryId);
    product.category = changes.categoryId;
  }
  if (changes.sku !== undefined) product.sku = changes.sku;
  if (changes.name !== undefined) product.name = changes.name;
  if (changes.supplierName !== undefined) product.supplierName = changes.supplierName;
  if (changes.price !== undefined) product.price = changes.price;
  if (changes.reorderLevel !== undefined) product.reorderLevel = changes.reorderLevel;

  try {
    await product.save();
  } catch (error) {
    duplicateSku(error);
  }

  const updated = await loadOwnProduct(req.user.id, product.id);
  res.json({ product: toPublicProduct(updated) });
}

export async function deleteProduct(req, res) {
  const result = await Product.deleteOne({
    _id: parseObjectId(req.params.id, "Product"),
    user: req.user.id,
  });
  if (result.deletedCount === 0) throw new HttpError(404, "Product not found.");
  res.status(204).end();
}

async function changeStock(req, res, type) {
  const input = validateStockInput(req.body);
  const result = await applyStockChange({
    userId: req.user.id,
    productId: parseObjectId(req.params.id, "Product"),
    type,
    quantity: input.quantity,
    note: input.note,
  });
  const product = await loadOwnProduct(req.user.id, result.product.id);
  res.json({
    product: toPublicProduct(product),
    movement: toPublicMovement(result.movement),
  });
}

export function stockIn(req, res) {
  return changeStock(req, res, "in");
}

export function stockOut(req, res) {
  return changeStock(req, res, "out");
}
