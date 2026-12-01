import { z } from "zod";
import { generateText } from "../../lib/gemini.js";
import { ProductModel, type Product } from "./product.model.js";

/** The model is asked for a bare JSON array of product ids. Its reply is untrusted, so check it. */
function parseIds(text: string | undefined): number[] {
  const match = text?.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Model did not return a JSON array");

  const ids = z.array(z.number().int()).safeParse(JSON.parse(match[0]));
  if (!ids.success) throw new Error("Model did not return a list of product ids");
  return ids.data;
}

function buildSearchPrompt(catalog: Product[], query: string): string {
  return [
    "You are a product search engine. Here is the full product catalog as JSON:",
    JSON.stringify(catalog),
    "",
    "Answer the search query below by choosing products from the catalog.",
    "Reply with ONLY a JSON array of matching product ids, most relevant first, and nothing else.",
    "If the query asks for a single product (cheapest, most expensive, best rated, ...), return only that one id.",
    "If nothing matches, reply with [].",
    "",
    `Search query: ${query}`,
  ].join("\n");
}

export async function searchProducts(query: string): Promise<Product[]> {
  const catalog = await ProductModel.find({}, { _id: 0 }).sort({ id: 1 }).lean<Product[]>();

  const ids = parseIds(await generateText(buildSearchPrompt(catalog, query)));

  // The model can name an id that doesn't exist, so look each one up instead of trusting it.
  const byId = new Map(catalog.map((p) => [p.id, p]));
  return ids.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}
