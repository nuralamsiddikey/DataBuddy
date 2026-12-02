import { type FunctionTool } from "../lib/gemini.js";
import { QuerySpecSchema } from "../modules/analytics/analytics.schema.js";
import z from "zod";


const { $schema: _ignored, ...parameters } = z.toJSONSchema(QuerySpecSchema, {
  target: "draft-7",
}) as Record<string, unknown>;



export const TOOL_NAME = "query_sales";
export const MAX_TOOL_ROUNDS = 5;



export const TOOLS: FunctionTool[] = [
  {
    name: TOOL_NAME,
    description:
      "Run a sales analytics query over the store's customer orders. Returns totals (revenue, order count, " +
      "units sold, average order value) for the chosen period and filters, optionally broken down by a dimension " +
      "(product, category, customer, status, hour, day, week, month, weekday). Call it for EVERY question about " +
      "sales, revenue, orders, products sold or customers. For comparisons call it once per period.",
    parameters,
  },
];
