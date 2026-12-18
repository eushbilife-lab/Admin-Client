export const FULFILLMENT_STATUSES = [
  "placed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export const ORDER_TABS = [
  { key: "all", label: "All orders" },
  { key: "placed", label: "Placed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export const PAYMENT_FILTERS = [
  { key: "all", label: "All payments" },
  { key: "unpaid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
  { key: "refunded", label: "Refunded" },
] as const;

export const PAYMENTS = ["unpaid", "paid", "refunded"] as const;

export const NEXT_STATUS: Record<string, string | null> = {
  placed: "processing",
  processing: "shipped",
  shipped: "delivered",
  delivered: null,
  cancelled: null,
};

export function money(amount: number, currency = "PKR") {
  return `${currency} ${Number(amount || 0).toLocaleString()}`;
}

/** Novus-style money cell (Rs 2,990.00). */
export function moneyRs(amount: unknown) {
  const n = Number(amount) || 0;
  return `Rs ${n.toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function orderNumberLabel(orderNumber?: string) {
  const raw = String(orderNumber || "").trim();
  if (!raw) return "—";
  return raw.startsWith("#") ? raw : `#${raw}`;
}

/** Same shape Novus shows as Source Order ID. */
export function sourceOrderId(order: any) {
  const id = String(order?._id || order?.id || "").trim();
  return id ? `web:${id}` : "—";
}

export function methodLabel(paymentMethod?: string) {
  const m = String(paymentMethod || "cod").toLowerCase();
  return m === "cod" ? "COD" : m.toUpperCase();
}

/** Channel / payment snapshot (Novus "Channel Status"). */
export function channelStatusLabel(order: any) {
  const pay = String(order?.paymentStatus || "unpaid").toLowerCase();
  if (pay === "paid") return "Paid";
  if (pay === "refunded") return "Refunded";
  return "Pending";
}

/** Prefer Novus mirror; fall back to local fulfillment. */
export function courierStatusLabel(orderOrStatus?: any) {
  if (orderOrStatus && typeof orderOrStatus === "object") {
    const fromNovus = String(orderOrStatus.novusCourierStatus || "").trim();
    if (fromNovus) return fromNovus;
    const track = String(orderOrStatus.novusTrackingNumber || "").trim();
    if (track) return `Shipped (${track})`;
    return courierStatusLabel(orderOrStatus.status);
  }
  const s = String(orderOrStatus || "").toLowerCase();
  if (s === "shipped") return "Shipped";
  if (s === "delivered") return "Delivered";
  if (s === "cancelled") return "—";
  return "No courier";
}

export function erpStatusLabel(order?: any) {
  const fromNovus = String(order?.novusErpStatus || "").trim();
  if (fromNovus) return fromNovus;
  return "—";
}

export function statusLabel(status?: string) {
  const s = String(status || "placed").toLowerCase();
  if (s === "placed" || s === "processing") return "Pending";
  if (s === "shipped") return "Shipped";
  if (s === "delivered") return "Delivered";
  if (s === "cancelled") return "Cancelled";
  return s || "Pending";
}

export function lineQty(items: any[] = []) {
  return items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
}

export function primaryLine(items: any[] = []) {
  return items[0] || null;
}

export function statusTone(status: string) {
  if (status === "cancelled") return "danger" as const;
  if (status === "delivered") return "ok" as const;
  if (status === "shipped") return "info" as const;
  if (status === "processing") return "warn" as const;
  return "info" as const;
}

export function paymentTone(paymentStatus: string) {
  if (paymentStatus === "paid") return "ok" as const;
  if (paymentStatus === "refunded") return "danger" as const;
  return "warn" as const;
}

export function itemsSummary(items: any[] = []) {
  if (!items.length) return "—";
  const first = items[0];
  const more = items.length - 1;
  const base = `${first.quantity}× ${first.name}`;
  return more > 0 ? `${base} +${more}` : base;
}

export function formatWhen(value?: string | Date | null, withWeekday = false) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString(undefined, {
      ...(withWeekday ? { weekday: "short" as const } : {}),
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export function formatRelative(value?: string | Date | null) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  return formatWhen(value);
}

export function digitsPhone(phone?: string) {
  return String(phone || "").replace(/[^\d+]/g, "");
}

export function whatsappUrl(phone?: string, text?: string) {
  const digits = digitsPhone(phone).replace(/^\+/, "");
  if (!digits) return null;
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${q}`;
}

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function buildAddressBlock(address: any = {}, fallbackName = "") {
  return [
    address.fullName || fallbackName,
    address.line1,
    address.line2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(", "),
    address.country || "PK",
    address.phone,
  ]
    .filter(Boolean)
    .join("\n");
}

export function fulfillmentStepIndex(status: string) {
  const flow = ["placed", "processing", "shipped", "delivered"];
  if (status === "cancelled") return -1;
  const idx = flow.indexOf(status);
  return idx < 0 ? 0 : idx;
}
