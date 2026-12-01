import { Schema, model } from "mongoose";

export const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// A line item snapshots the product's name and price at purchase time,
// so an order keeps its history even if the product is later edited or removed.
export interface OrderItem {
  productId: number; // references Product.id
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderCustomer {
  name: string;
  email: string;
}

export interface Order {
  id: number;
  customer: OrderCustomer;
  items: OrderItem[];
  totalAmount: number; // sum of unitPrice x quantity over all items
  status: OrderStatus;
  orderedAt: Date;
}

const orderItemSchema = new Schema<OrderItem>(
  {
    productId: { type: Number, required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const customerSchema = new Schema<OrderCustomer>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
  },
  { _id: false },
);

const orderSchema = new Schema<Order>(
  {
    id: { type: Number, required: true, unique: true },
    customer: { type: customerSchema, required: true },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: { validator: (items: OrderItem[]) => items.length > 0, message: "An order needs at least one item" },
    },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, required: true },
    orderedAt: { type: Date, required: true },
  },
  { versionKey: false },
);

// Mongoose pluralizes the model name, so this maps to the "orders" collection.
export const OrderModel = model<Order>("Order", orderSchema);
