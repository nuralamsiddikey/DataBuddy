# DataBuddy

AI-powered sales analytics and product search API.

- **Analytics chat** — ask about your sales in plain language ("what is the total sale today?", "which product sold the most this month?", "compare revenue this month vs last month") and get a written answer backed by real numbers from MongoDB.
- **Product search** — a query like "cheapest laptop in stock" is sent to Gemini together with the product catalog, and the matching products are returned.

**Stack:** Node.js (>= 20.12), TypeScript, Express 5, Mongoose, Zod, Google Gemini.

## Getting started

```bash
cp .env.example .env        # then set GEMINI_API_KEY
docker compose up -d        # MongoDB on localhost:27017
npm install
npm run dev                 # http://localhost:3000
```

Then load sample data (the server does not seed on start): `npm run seed` for the products, then `npm run seed:orders` for the orders the analytics chat reads.

### Scripts

| Script              | Description                                  |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Start with file watching (tsx)               |
| `npm run build`     | Compile TypeScript to `dist/`                |
| `npm start`         | Run the compiled build                       |
| `npm run typecheck` | Type-check without emitting                  |
| `npm run seed`      | Upsert the 1000-product catalog (`-- --reset` clears products first) |
| `npm run seed:orders` | Upsert 1000 orders built from the products in the DB (`-- --reset` clears orders first) |

### Configuration

Environment variables are validated at startup (`src/config/env.ts`); the app exits with a clear message if one is invalid.

| Variable         | Required | Default                     |
| ---------------- | -------- | --------------------------- |
| `GEMINI_API_KEY` | yes      |                             |
| `PORT`           | no       | `3000`                      |
| `MONGODB_URI`    | no       | `mongodb://localhost:27017` |
| `MONGO_DB_NAME`  | no       | `databuddy`                 |
| `TIMEZONE`       | no       | server's time zone          |

`TIMEZONE` (an IANA name such as `Asia/Dhaka`) decides where "today", "this week" and "this month" begin and end in analytics answers.

## API

### `POST /analytics/chat`

```bash
curl -X POST localhost:3000/analytics/chat \
  -H 'content-type: application/json' \
  -d '{"message": "which product sold the most today?"}'
```

```json
{
  "answer": "Today (2026-11-27) the best seller was **Zenith Plus 5G Phone 903** with 3 units ($761.97).",
  "conversationId": "v1_Chc...",
  "queries": [ { "spec": { "period": "today", "groupBy": "product", "sortBy": "unitsSold" }, "result": { "...": "..." } } ]
}
```

- Send the returned `conversationId` back with the next message to ask follow-ups ("and last month?"). An unknown or expired id returns `400`; omit it to start over.
- `queries` lists every query that was run, with its raw result, so each number in the answer can be checked.
- **Sales rules:** only `paid`, `shipped` and `delivered` orders count as sales; `pending` and `cancelled` are excluded unless the question asks about them. Revenue is the sum of line items (`unitPrice × quantity`).

**How it works.** Gemini never writes database queries. It calls one tool, `query_sales`, with a validated spec (period, group-by, filters, ranking). The server resolves dates in `TIMEZONE`, compiles the spec into a MongoDB aggregation, runs it, and hands the result back to Gemini to phrase the answer. This keeps numbers exact and the model unable to run anything but read-only sales queries. Conversation history is kept by Gemini (`previous_interaction_id`), not by this server.

1. `analytics.service.ts` sends the question to Gemini together with the `query_sales` tool and a system prompt.
2. Gemini answers with tool arguments. They are checked against `QuerySpecSchema` (`analytics.schema.ts`); a bad call goes back to Gemini as an error so it can retry.
3. `analytics.periods.ts` turns "this month" into dates in `TIMEZONE`, and `analytics.query.ts` compiles the spec into a MongoDB aggregation and runs it.
4. The result goes back to Gemini, which either asks for another query (at most 5 rounds) or writes the final answer.

### `POST /products/search`

```bash
curl -X POST localhost:3000/products/search \
  -H 'content-type: application/json' \
  -d '{"query": "cheapest laptop in stock"}'
```

```json
{ "query": "cheapest laptop in stock", "products": [ { "id": 2, "name": "BudgetBook 15", "...": "..." } ] }
```

Errors are JSON: `400` for an invalid body (with per-field `issues`), `404` for unknown routes, `500` for any other failure (details are logged, never sent to the client).

## Project structure

```
src/
├── server.ts            Entrypoint: connect to MongoDB, listen, shut down cleanly
├── app.ts               Express app: JSON parsing, one router per module, error handlers
├── config/
│   └── env.ts           Reads and validates environment variables
├── db/
│   └── connection.ts    MongoDB connect / disconnect
├── lib/
│   └── gemini.ts        Gemini client wrapper (plain text and tool calling)
├── middleware/
│   └── error-handler.ts 404, plus the one place that turns errors into JSON responses
├── modules/             One folder per feature
│   ├── products/
│   │   ├── product.routes.ts      URL -> controller
│   │   ├── product.controller.ts  Validates the body, calls the service, sends the response
│   │   ├── product.service.ts     Business logic (asks Gemini to pick products)
│   │   ├── product.schema.ts      Zod schema for the request body
│   │   └── product.model.ts       Product type + Mongoose model
│   ├── orders/
│   │   └── order.model.ts         Order types + Mongoose model
│   └── analytics/
│       ├── analytics.routes.ts
│       ├── analytics.controller.ts
│       ├── analytics.service.ts   Gemini tool-calling loop and system prompt
│       ├── analytics.query.ts     Query spec -> MongoDB aggregation
│       ├── analytics.periods.ts   "today" / "this month" -> date ranges in TIMEZONE
│       └── analytics.schema.ts    What the model can ask for, what a query returns, request/response shapes
└── scripts/
    ├── seed-products.ts   `npm run seed`: insert / refresh the 1000-product catalog
    ├── seed-orders.ts     `npm run seed:orders`: insert / refresh 1000 orders (dated up to now)
    └── data/              Deterministic generators the seed scripts use
```

### How a request flows

```
HTTP request
  → app.ts                       picks the module by URL prefix (/products, /analytics)
  → <module>.routes.ts           matches method + path to a controller function
  → <module>.controller.ts       validates the body with zod, calls the service, sends the JSON
  → <module>.service.ts          does the work (MongoDB, Gemini)
  → middleware/error-handler.ts  anything thrown on the way ends up here: bad body → 400, otherwise 500
```

New features go in their own folder under `src/modules/` and get mounted in `src/app.ts`.
