import type { Request, Response } from "express";
import { ChatBodySchema } from "./analytics.schema.js";
import { chat } from "./analytics.service.js";

export async function chatHandler(req: Request, res: Response): Promise<void> {
  const { message, conversationId } = ChatBodySchema.parse(req.body);

  try {
    res.json(await chat(message, conversationId));
  } catch (err) {
    console.log(err);
  }
}
 