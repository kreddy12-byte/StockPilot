import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 40,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    supplierName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: 999999.99,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer.",
      },
    },
    reorderLevel: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
      validate: {
        validator: Number.isInteger,
        message: "Reorder level must be an integer.",
      },
    },
  },
  { timestamps: true },
);

productSchema.pre("validate", function normalizeSku() {
  if (typeof this.sku === "string") {
    this.sku = this.sku.trim().toLocaleUpperCase("en-US");
  }
});

productSchema.index({ user: 1, sku: 1 }, { unique: true });
productSchema.index({ user: 1, category: 1 });
productSchema.index({ user: 1, updatedAt: -1 });

export function toPublicProduct(product) {
  let category = null;
  if (product.category && typeof product.category === "object" && product.category.name) {
    category = {
      id: product.category.id || String(product.category._id),
      name: product.category.name,
    };
  } else if (product.category) {
    category = { id: String(product.category), name: "" };
  }

  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    category,
    supplierName: product.supplierName || "",
    price: product.price,
    quantity: product.quantity,
    reorderLevel: product.reorderLevel,
    updatedAt: product.updatedAt,
  };
}

export const Product = mongoose.model("Product", productSchema);
