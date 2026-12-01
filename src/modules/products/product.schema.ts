import { z } from "zod";

export const SearchBodySchema = z.object({
  query: z.string().trim().min(1, "`query` must not be empty").max(500),
});
