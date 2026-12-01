import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  // A controller rejected the request body. (Code that checks untrusted *model* output uses safeParse, never parse.)
  if (err instanceof ZodError) {
    const issues = err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
    res.status(400).json({ error: "Invalid request body", issues });
    return;
  }

  // express.json() rejects malformed or oversized bodies with a 4xx error flagged `expose`.
  // Checking `expose`, not just `status`, keeps upstream failures that also carry a `status` (a Gemini 401) out of here.
  if (err?.expose === true && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: "Invalid request body" });
    return;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
};
