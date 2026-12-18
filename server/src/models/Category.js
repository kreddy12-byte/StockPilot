import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    nameKey: {
      type: String,
      required: true,
      select: false,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
  },
  { timestamps: true },
);

categorySchema.pre("validate", function setNameKey() {
  if (typeof this.name === "string") {
    this.name = this.name.trim();
    this.nameKey = this.name.toLocaleLowerCase("en-US");
  }
});

categorySchema.index({ user: 1, nameKey: 1 }, { unique: true });

categorySchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.nameKey;
    return ret;
  },
});

export function toPublicCategory(category) {
  return {
    id: category.id,
    name: category.name,
    description: category.description || "",
  };
}

export const Category = mongoose.model("Category", categorySchema);
