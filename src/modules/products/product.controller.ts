import type { Request, Response } from "express";
import { SearchBodySchema } from "./product.schema.js";
import { searchProducts } from "./product.service.js";

export async function searchProductsHandler(req: Request, res: Response): Promise<void> {
  const { query } = SearchBodySchema.parse(req.body);
  res.json({ query, products: await searchProducts(query) });
}
