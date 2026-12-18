import mongoose from "mongoose";

const movementSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productSku: {
      type: String,
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["in", "out"],
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer.",
      },
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0,
    },
    updatedStock: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

movementSchema.index({ user: 1, createdAt: -1 });
movementSchema.index({ user: 1, product: 1, createdAt: -1 });

export function toPublicMovement(movement) {
  return {
    id: movement.id,
    productId: String(movement.product),
    productSku: movement.productSku,
    productName: movement.productName,
    type: movement.type,
    quantity: movement.quantity,
    previousStock: movement.previousStock,
    updatedStock: movement.updatedStock,
    note: movement.note || "",
    createdAt: movement.createdAt,
  };
}

export const Movement = mongoose.model("Movement", movementSchema);
