import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  stockIn,
  stockOut,
  updateProduct,
} from "../controllers/productController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", asyncHandler(listProducts));
router.post("/", asyncHandler(createProduct));
router.get("/:id", asyncHandler(getProduct));
router.patch("/:id", asyncHandler(updateProduct));
router.delete("/:id", asyncHandler(deleteProduct));
router.post("/:id/stock-in", asyncHandler(stockIn));
router.post("/:id/stock-out", asyncHandler(stockOut));

export default router;
