import { z } from "zod";
import { ORDER_STATUSES, type OrderStatus } from "../orders/order.model.js";

const PERIODS = [
  "today",
  "yesterday",
  "this_week",
  "last_week",
  "this_month",
  "last_month",
  "this_year",
  "last_year",
  "last_7_days",
  "last_30_days",
  "last_90_days",
  "all_time",
] as const;

export const GROUP_BY = [
  "product",
  "category",
  "customer",
  "status",
  "hour",
  "day",
  "week",
  "month",
  "weekday",
] as const;
export type GroupBy = (typeof GROUP_BY)[number];
export const TIME_GROUPS: readonly GroupBy[] = [
  "hour",
  "day",
  "week",
  "month",
  "weekday",
];

const SORT_BY = [
  "revenue",
  "orders",
  "unitsSold",
  "averageOrderValue",
] as const;

export const DEFAULT_STATUSES: readonly OrderStatus[] = [
  "paid",
  "shipped",
  "delivered",
];

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

export const QuerySpecSchema = z.object({
  period: z.enum(PERIODS).optional(),
  from: dateString.optional(),
  to: dateString.optional(),
  groupBy: z.enum(GROUP_BY).optional(),
  sortBy: z.enum(SORT_BY).optional(),
  sortOrder: z.enum(["desc", "asc"]).optional(),
  limit: z.number().int().min(1).max(366).optional(),
  statuses: z.array(z.enum(ORDER_STATUSES)).min(1).optional(),
  category: z.string().min(1).optional(),
  productName: z.string().min(1).optional(),
  customerEmail: z
    .email()
    .optional()
    .describe("Only orders placed by this customer."),
});
export type QuerySpec = z.infer<typeof QuerySpecSchema>;

export interface Measures {
  revenue: number;
  orders: number;
  unitsSold: number;
  averageOrderValue: number;
}

export interface GroupRow extends Measures {
  group: string;
  productId?: number;
  email?: string;
}

export interface SalesResult {
  range: {
    label: string;
    timezone: string;
    from: string | null; // inclusive local date, null = unbounded
    to: string | null;
  };
  statusesIncluded: readonly OrderStatus[];
  filters: { category?: string; productName?: string; customerEmail?: string };
  totals: Measures;
  groupBy?: GroupBy;
  groupCount?: number; // number of groups before `limit` was applied
  rows?: GroupRow[];
}

// ---- HTTP: POST /analytics/chat ---------------------------------------------

export const ChatBodySchema = z.object({
  message: z.string().trim().min(1, "`message` must not be empty").max(1000),
  conversationId: z.string().min(1).max(500).optional(),
});

export interface ChatResponse {
  answer: string;
  conversationId: string;
  queries: { spec: QuerySpec; result: SalesResult }[];
}
