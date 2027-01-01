import { lineQty, methodLabel, orderNumberLabel, statusLabel } from "./orderUi";

const HEADERS = [
  "Order",
  "Placed",
  "Customer",
  "Phone",
  "Email",
  "City",
  "Items",
  "Qty",
  "Gross",
  "Discount",
  "Shipping",
  "Total",
  "Payment",
  "Payment status",
  "Status",
  "Promo",
] as const;

export function csvCell(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function moneyCell(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}

function itemsCell(items: any[] = []) {
  return items
    .map((item) => `${Number(item.quantity) || 0}× ${item.name || "Item"}`)
    .join("; ");
}

export function ordersToCsv(orders: any[] = []) {
  const rows = orders.map((order) => {
    const addr = order.shippingAddress || {};
    const customer = order.customer || {};
    return [
      orderNumberLabel(order.orderNumber),
      order.createdAt ? new Date(order.createdAt).toISOString() : "",
      addr.fullName || customer.name || "",
      addr.phone || customer.phone || "",
      order.contactEmail || customer.email || "",
      [addr.city, addr.state].filter(Boolean).join(", "),
      itemsCell(order.items),
      lineQty(order.items),
      moneyCell(order.subtotal),
      moneyCell(order.discount),
      moneyCell(order.shipping),
      moneyCell(order.total),
      methodLabel(order.paymentMethod),
      order.paymentStatus || "unpaid",
      statusLabel(order.status),
      order.promoCode || "",
    ]
      .map(csvCell)
      .join(",");
  });
  return [HEADERS.join(","), ...rows].join("\n");
}

export function downloadOrdersCsv(orders: any[], filename: string) {
  const blob = new Blob([`\uFEFF${ordersToCsv(orders)}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
