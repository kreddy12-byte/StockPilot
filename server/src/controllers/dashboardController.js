import mongoose from "mongoose";
import { Movement, toPublicMovement } from "../models/Movement.js";
import { Product } from "../models/Product.js";

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export async function getDashboard(req, res) {
  const userId = new mongoose.Types.ObjectId(req.user.id);

  const [totals] = await Product.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: null,
        products: { $sum: 1 },
        inventoryValue: { $sum: { $multiply: ["$price", "$quantity"] } },
        lowStock: {
          $sum: {
            $cond: [{ $and: [{ $gt: ["$quantity", 0] }, { $lte: ["$quantity", "$reorderLevel"] }] }, 1, 0],
          },
        },
        outOfStock: {
          $sum: { $cond: [{ $eq: ["$quantity", 0] }, 1, 0] },
        },
      },
    },
  ]);

  const categories = await Product.aggregate([
    { $match: { user: userId } },
    { $group: { _id: "$category", products: { $sum: 1 }, units: { $sum: "$quantity" } } },
    { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
    { $unwind: "$category" },
    { $match: { "category.user": userId } },
    {
      $project: {
        _id: 0,
        categoryId: "$_id",
        name: "$category.name",
        products: 1,
        units: 1,
      },
    },
    { $sort: { name: 1 } },
  ]);

  const recentMovements = await Movement.find({ user: userId }).sort({ createdAt: -1 }).limit(8);

  res.json({
    totals: {
      products: totals?.products || 0,
      inventoryValue: roundMoney(totals?.inventoryValue || 0),
      lowStock: totals?.lowStock || 0,
      outOfStock: totals?.outOfStock || 0,
    },
    categories: categories.map((row) => ({
      categoryId: String(row.categoryId),
      name: row.name,
      products: row.products,
      units: row.units,
    })),
    recentMovements: recentMovements.map(toPublicMovement),
  });
}
