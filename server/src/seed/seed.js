import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { User } from "../models/User.js";
import { createProductWithOpeningStock } from "../lib/stock.js";
import { categories, demoUser, products } from "./demoData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function databaseName(uri) {
  if (typeof uri !== "string") return "";
  const match = uri.split("?")[0].match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/]*)$/);
  return match ? decodeURIComponent(match[1]) : "";
}

const uri = process.env.MONGO_URI;
const name = databaseName(uri);
if (!uri || name === "stockpilot_test" || !name) {
  console.error("Refusing to seed. MONGO_URI must point at the app database, not stockpilot_test.");
  process.exit(1);
}

const password = process.env.SEED_DEMO_PASSWORD;
if (!password || password === "replace-with-a-demo-password") {
  console.error("Set SEED_DEMO_PASSWORD in server/.env before seeding.");
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });

let user = await User.findOne({ email: demoUser.email });
if (!user) {
  user = await User.create({
    name: demoUser.name,
    email: demoUser.email,
    password: await bcrypt.hash(password, 12),
  });
  console.log("Created the demo user.");
}

const existingProducts = await Product.countDocuments({ user: user._id });
if (existingProducts > 0) {
  console.log("Demo user already has products. No changes made.");
  await mongoose.disconnect();
  process.exit(0);
}

const categoryIds = new Map();
for (const category of categories) {
  const nameKey = category.name.toLocaleLowerCase("en-US");
  let record = await Category.findOne({ user: user._id, nameKey }).select("+nameKey");
  if (!record) {
    record = await Category.create({
      user: user._id,
      name: category.name,
      nameKey,
      description: category.description,
    });
  }
  categoryIds.set(category.name, record._id);
}

for (const product of products) {
  await createProductWithOpeningStock({
    userId: user.id,
    quantity: product.quantity,
    fields: {
      sku: product.sku,
      name: product.name,
      category: categoryIds.get(product.category),
      supplierName: product.supplier,
      price: product.price,
      reorderLevel: product.reorderLevel,
    },
  });
}

console.log(`Seeded ${products.length} products for ${demoUser.email}.`);
await mongoose.disconnect();
