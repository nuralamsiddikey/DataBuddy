import { Router } from "express";
import { chatHandler } from "./analytics.controller.js";

export const analyticsRouter = Router();

analyticsRouter.post("/chat", chatHandler);
