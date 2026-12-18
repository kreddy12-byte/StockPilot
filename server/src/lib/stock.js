import mongoose from "mongoose";
import { Movement } from "../models/Movement.js";
import { Product } from "../models/Product.js";
import { HttpError } from "./httpError.js";

async function runTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function createProductWithOpeningStock({ userId, fields, quantity }) {
  return runTransaction(async (session) => {
    const [product] = await Product.create(
      [{ ...fields, user: userId, quantity: 0 }],
      { session },
    );

    if (quantity === 0) return product;

    const updated = await Product.findOneAndUpdate(
      { _id: product._id, user: userId },
      { $inc: { quantity } },
      { returnDocument: "after", session },
    );
    if (!updated) {
      throw new HttpError(500, "Internal server error");
    }

    await Movement.create(
      [
        {
          user: userId,
          product: updated._id,
          productSku: updated.sku,
          productName: updated.name,
          type: "in",
          quantity,
          previousStock: updated.quantity - quantity,
          updatedStock: updated.quantity,
          note: "Opening stock",
        },
      ],
      { session },
    );

    return updated;
  });
}

export async function applyStockChange({ userId, productId, type, quantity, note }) {
  return runTransaction(async (session) => {
    const filter = { _id: productId, user: userId };
    if (type === "out") filter.quantity = { $gte: quantity };

    const updated = await Product.findOneAndUpdate(
      filter,
      { $inc: { quantity: type === "in" ? quantity : -quantity } },
      { returnDocument: "after", session },
    );

    if (!updated) {
      const exists = await Product.exists({ _id: productId, user: userId }).session(session);
      if (!exists) throw new HttpError(404, "Product not found.");
      throw new HttpError(409, "Not enough stock.");
    }

    const updatedStock = updated.quantity;
    const previousStock = type === "in" ? updatedStock - quantity : updatedStock + quantity;
    const [movement] = await Movement.create(
      [
        {
          user: userId,
          product: updated._id,
          productSku: updated.sku,
          productName: updated.name,
          type,
          quantity,
          previousStock,
          updatedStock,
          note: note || "",
        },
      ],
      { session },
    );

    return { product: updated, movement };
  });
}
