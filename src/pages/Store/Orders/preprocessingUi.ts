import { digitsPhone } from "./orderUi";

export const PREPROCESS_QUEUES = [
  { key: "duplicate", label: "Duplicate Orders", hint: "Waiting for a duplicate review" },
  { key: "correction", label: "Needs Correction", hint: "City or address to fix" },
  { key: "payment", label: "Payment Verification", hint: "Prepaid amount to check" },
  { key: "review", label: "Payments TO Review", hint: "Receipts, COD, refunds" },
  { key: "confirmation", label: "Order Confirmation", hint: "Waiting for the customer to confirm" },
  { key: "hold", label: "Hold Orders", hint: "Parked for follow-up" },
] as const;

export type PreprocessQueue = (typeof PREPROCESS_QUEUES)[number]["key"];

export const HOLD_AGE_FILTERS = [
  { key: "all", label: "All holds" },
  { key: "today", label: "Held today" },
  { key: "1to3", label: "Held 1–3 days" },
  { key: "over3", label: "Held over 3 days" },
  { key: "unknown", label: "Hold time not recorded" },
] as const;

export type HoldAgeFilter = (typeof HOLD_AGE_FILTERS)[number]["key"];

export type CorrectionIssue = "Phone" | "Address" | "City" | "Product" | "Other";

export type DuplicateGroup = {
  id: string;
  likelihood: "Very likely" | "Likely" | "Possible";
  why: string;
  orders: any[];
};

export type PaymentsReview = {
  receipts: any[];
  deliveredCod: any[];
  refunds: any[];
  linked: any[];
};

function text(value: unknown) {
  return String(value || "").trim();
}

function lower(value: unknown) {
  return text(value).toLowerCase();
}

export function isPlaceholder(value: unknown) {
  const s = lower(value);
  if (!s) return true;
  return /^(string|null|undefined|n\/a|na|none|test|testing|qwerty|abc|asdf|xxx+|-+|address|city|phone|name|customer)$/.test(
    s
  );
}

export function last10Phone(phone?: string) {
  const digits = digitsPhone(phone).replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isShippablePhone(phone?: string) {
  const digits = digitsPhone(phone).replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("03")) return true;
  if (digits.length === 12 && digits.startsWith("923")) return true;
  if (digits.length === 10 && digits.startsWith("3")) return true;
  return false;
}

export function orderEmail(order: any) {
  return lower(order?.contactEmail || order?.customer?.email);
}

export function orderPhone(order: any) {
  return last10Phone(order?.shippingAddress?.phone || order?.customer?.phone);
}

export function itemsKey(items: any[] = []) {
  return items
    .map((item) => `${lower(item?.name)}|${Math.max(1, Number(item?.quantity) || 1)}`)
    .sort()
    .join(";");
}

export function isHeld(order: any) {
  return Boolean(text(order?.holdReason));
}

export function isOpenOrder(order: any) {
  const status = lower(order?.status || "placed");
  return status !== "cancelled" && status !== "delivered" && status !== "shipped";
}

export function isCod(order: any) {
  return lower(order?.paymentMethod || "cod") === "cod";
}

export function correctionIssues(order: any): CorrectionIssue[] {
  const addr = order?.shippingAddress || {};
  const issues: CorrectionIssue[] = [];
  if (isPlaceholder(addr.fullName || order?.customer?.name)) issues.push("Other");
  if (!isShippablePhone(addr.phone || order?.customer?.phone)) issues.push("Phone");
  if (isPlaceholder(addr.line1) || text(addr.line1).length < 5) issues.push("Address");
  if (isPlaceholder(addr.city) || text(addr.city).length < 3) issues.push("City");
  const items = Array.isArray(order?.items) ? order.items : [];
  if (!items.length || items.some((item: any) => isPlaceholder(item?.name))) {
    issues.push("Product");
  }
  return issues;
}

function sameCustomer(a: any, b: any) {
  const phoneA = orderPhone(a);
  const phoneB = orderPhone(b);
  const emailA = orderEmail(a);
  const emailB = orderEmail(b);
  const phone = Boolean(phoneA && phoneA === phoneB);
  const email = Boolean(emailA && emailA === emailB);
  return { phone, email, match: phone || email };
}

export function duplicateGroups(orders: any[] = []): DuplicateGroup[] {
  const open = orders.filter((order) => lower(order?.status) !== "cancelled");
  const used = new Set<string>();
  const groups: DuplicateGroup[] = [];

  for (let i = 0; i < open.length; i += 1) {
    const seed = open[i];
    const seedId = String(seed?._id || seed?.orderNumber || i);
    if (used.has(seedId)) continue;
    const matches = [seed];
    let phoneHits = 0;
    let emailHits = 0;
    for (let j = i + 1; j < open.length; j += 1) {
      const other = open[j];
      const otherId = String(other?._id || other?.orderNumber || j);
      if (used.has(otherId)) continue;
      const customer = sameCustomer(seed, other);
      if (!customer.match) continue;
      if (itemsKey(seed.items) !== itemsKey(other.items)) continue;
      if (Number(seed.total) !== Number(other.total)) continue;
      matches.push(other);
      if (customer.phone) phoneHits += 1;
      if (customer.email) emailHits += 1;
    }
    if (matches.length < 2) continue;
    matches.forEach((order) => used.add(String(order?._id || order?.orderNumber)));
    const likelihood =
      phoneHits && emailHits ? "Very likely" : phoneHits || emailHits ? "Likely" : "Possible";
    const why = [
      phoneHits ? "Same phone" : "",
      emailHits ? "Same email" : "",
      "Same item and quantity",
      "Same order total",
    ]
      .filter(Boolean)
      .join(" · ");
    groups.push({
      id: matches.map((order) => order.orderNumber || order._id).join("|"),
      likelihood,
      why,
      orders: matches,
    });
  }
  return groups;
}

export function needsCorrection(orders: any[] = []) {
  return orders.filter((order) => isOpenOrder(order) && correctionIssues(order).length > 0);
}

export function paymentVerification(orders: any[] = [], tab = "pending") {
  const prepaid = orders.filter(
    (order) => !isCod(order) && lower(order?.status) !== "cancelled"
  );
  if (tab === "approved") {
    return prepaid.filter((order) => lower(order?.paymentStatus) === "paid");
  }
  if (tab === "rejected") {
    return prepaid.filter((order) => lower(order?.paymentStatus) === "failed");
  }
  return prepaid.filter((order) =>
    ["unpaid", "pending", ""].includes(lower(order?.paymentStatus))
  );
}

export function confirmationOrders(orders: any[] = []) {
  return orders.filter((order) => {
    const status = lower(order?.status || "placed");
    if (!["placed", "pending", "awaiting_payment"].includes(status)) return false;
    if (isHeld(order) || !isCod(order)) return false;
    return true;
  });
}

export function holdOrders(orders: any[] = [], age: HoldAgeFilter = "all", now = Date.now()) {
  return orders.filter((order) => {
    if (!isHeld(order) || lower(order?.status) === "cancelled") return false;
    if (age === "all") return true;
    const heldAt = order?.heldAt ? new Date(order.heldAt).getTime() : NaN;
    if (age === "unknown") return Number.isNaN(heldAt);
    if (Number.isNaN(heldAt)) return false;
    const days = (now - heldAt) / 86400000;
    if (age === "today") return days < 1;
    if (age === "1to3") return days >= 1 && days <= 3;
    return days > 3;
  });
}

export function paymentsToReview(orders: any[] = [], payments: any[] = []): PaymentsReview {
  const receipts = payments.filter((payment) => {
    const status = lower(payment?.status);
    const linked = text(payment?.orderId || payment?.orderNumber);
    return !linked && (status === "pending" || status === "paid" || status === "failed");
  });
  const deliveredCod = orders.filter(
    (order) =>
      lower(order?.status) === "delivered" &&
      isCod(order) &&
      lower(order?.paymentStatus) === "paid"
  );
  const refunds = orders.filter(
    (order) =>
      lower(order?.status) === "cancelled" && lower(order?.paymentStatus) === "paid"
  );
  const linked = payments.filter(
    (payment) =>
      lower(payment?.status) === "paid" && text(payment?.orderId || payment?.orderNumber)
  );
  return { receipts, deliveredCod, refunds, linked };
}

export function queueCounts(orders: any[] = [], payments: any[] = []) {
  const review = paymentsToReview(orders, payments);
  return {
    duplicate: duplicateGroups(orders).length,
    correction: needsCorrection(orders).length,
    payment: paymentVerification(orders, "pending").length,
    review:
      review.receipts.length +
      review.deliveredCod.length +
      review.refunds.length +
      review.linked.length,
    confirmation: confirmationOrders(orders).length,
    hold: holdOrders(orders).length,
  };
}

export function isPreprocessQueue(value: string | null): value is PreprocessQueue {
  return PREPROCESS_QUEUES.some((queue) => queue.key === value);
}
