import { Movement, toPublicMovement } from "../models/Movement.js";
import { validateMovementQuery } from "../lib/inventoryValidation.js";

export async function listMovements(req, res) {
  const query = validateMovementQuery(req.query);
  const filter = { user: req.user.id };
  if (query.productId) filter.product = query.productId;
  if (query.type) filter.type = query.type;

  const skip = (query.page - 1) * query.limit;
  const [movements, total] = await Promise.all([
    Movement.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Movement.countDocuments(filter),
  ]);

  res.json({
    movements: movements.map(toPublicMovement),
    page: query.page,
    limit: query.limit,
    total,
  });
}
