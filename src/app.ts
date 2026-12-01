import express, { type Express } from "express";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { analyticsRouter } from "./modules/analytics/analytics.routes.js";
import { productRouter } from "./modules/products/product.routes.js";

/** Builds the Express app. No DB connection and no listen() here, so it can be used on its own in tests. */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // One router per feature module (src/modules/*).
  app.use("/products", productRouter);
  app.use("/analytics", analyticsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
