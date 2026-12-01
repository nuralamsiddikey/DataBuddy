import { Router } from "express";
import { searchProductsHandler } from "./product.controller.js";

export const productRouter = Router();

productRouter.post("/search", searchProductsHandler);
