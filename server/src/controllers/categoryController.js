import { Category, toPublicCategory } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { HttpError } from "../lib/httpError.js";
import { parseObjectId, validateCategoryInput } from "../lib/inventoryValidation.js";

function duplicateName(error) {
  if (error?.code === 11000) {
    throw new HttpError(409, "A category with this name already exists.");
  }
  throw error;
}

async function findOwnCategory(userId, rawId) {
  const id = parseObjectId(rawId, "Category");
  const category = await Category.findOne({ _id: id, user: userId });
  if (!category) throw new HttpError(404, "Category not found.");
  return category;
}

export async function listCategories(req, res) {
  const categories = await Category.find({ user: req.user.id }).sort({ name: 1 });
  res.json({ categories: categories.map(toPublicCategory) });
}

export async function createCategory(req, res) {
  const input = validateCategoryInput(req.body);
  try {
    const category = await Category.create({
      user: req.user.id,
      name: input.name,
      nameKey: input.nameKey,
      description: input.description,
    });
    res.status(201).json({ category: toPublicCategory(category) });
  } catch (error) {
    duplicateName(error);
  }
}

export async function updateCategory(req, res) {
  const category = await findOwnCategory(req.user.id, req.params.id);
  const input = validateCategoryInput(req.body);
  category.name = input.name;
  category.description = input.description;
  try {
    await category.save();
  } catch (error) {
    duplicateName(error);
  }
  res.json({ category: toPublicCategory(category) });
}

export async function deleteCategory(req, res) {
  const category = await findOwnCategory(req.user.id, req.params.id);
  const inUse = await Product.countDocuments({ user: req.user.id, category: category._id });
  if (inUse > 0) {
    throw new HttpError(409, "Category is still used by products.");
  }
  await category.deleteOne();
  res.status(204).end();
}
