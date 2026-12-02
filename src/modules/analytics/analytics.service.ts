import { z } from "zod";
import {
  generateTurn,
  type FunctionTool,
  type ModelTurn,
  type ToolCall,
  type ToolResult,
} from "../../lib/gemini.js";
import { AnalyticsQueryError, describeNow } from "./analytics.periods.js";
import { runSalesQuery } from "./analytics.query.js";
import { QuerySpecSchema, type ChatResponse } from "./analytics.schema.js";
import { systemInstruction } from "../../utils/system-instructions.js";
import { MAX_TOOL_ROUNDS, TOOL_NAME, TOOLS } from "../../utils/tools.js";

/** Runs one tool call and records the query in `queries`. Problems with the call go back to the model so it can retry. */
async function runToolCall(
  call: ToolCall,
  now: Date,
  queries: ChatResponse["queries"],
): Promise<ToolResult> {
  const base = { callId: call.id, name: call.name };
  if (call.name !== TOOL_NAME)
    return {
      ...base,
      output: { error: `Unknown tool "${call.name}"` },
      isError: true,
    };

  // The model's arguments are untrusted input.
  const spec = QuerySpecSchema.safeParse(call.args);
  if (!spec.success) {
    return {
      ...base,
      output: {
        error: "Invalid arguments",
        issues: z.flattenError(spec.error),
      },
      isError: true,
    };
  }

  try {
    const result = await runSalesQuery(spec.data, now);
    queries.push({ spec: spec.data, result });
    return { ...base, output: result };
  } catch (err) {
    // A question that can't be answered as asked (e.g. `from` after `to`) goes back to the model; anything else is a real failure.
    if (err instanceof AnalyticsQueryError)
      return { ...base, output: { error: err.message }, isError: true };
    throw err;
  }
}

export async function chat(
  message: string,
  conversationId?: string,
): Promise<ChatResponse> {
  const now = new Date();
  const queries: ChatResponse["queries"] = [];
  const instruction = systemInstruction(now);
  let turn: ModelTurn;


  try {
    turn = await generateTurn({
      systemInstruction: instruction,
      tools: TOOLS,
      input: message,
      previousInteractionId: conversationId,
    });
  

  for (let round = 1; turn.toolCalls.length > 0; round++) {
    if (round > MAX_TOOL_ROUNDS)
      throw new Error(
        `Model still requesting tools after ${MAX_TOOL_ROUNDS} rounds`,
      );

    const results = await Promise.all(
      turn.toolCalls.map((call) => runToolCall(call, now, queries)),
    );
    turn = await generateTurn({
      systemInstruction: instruction,
      tools: TOOLS,
      input: results,
      previousInteractionId: turn.interactionId,
    });
  }

  if (!turn.text) throw new Error("Model returned an empty answer");
  return { answer: turn.text, conversationId: turn.interactionId, queries };
}
